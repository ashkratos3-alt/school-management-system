"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentSession } from "../lib/auth/session";
import { getSchoolDate } from "../lib/attendance";
import { getPrisma } from "../lib/prisma";

function dashboardNotice(
  notice: string,
  path = "/dashboard",
  fragment = "",
  query = "",
): never {
  redirect(`${path}?notice=${encodeURIComponent(notice)}${query}${fragment}`);
}

function revalidateAttendancePages() {
  revalidatePath("/dashboard/attendance");
  revalidatePath("/dashboard/attendance/report");
}

function selectedStudentsQuery(formData: FormData) {
  const params = new URLSearchParams();

  for (const studentId of formData.getAll("selectedStudentIds")) {
    if (typeof studentId === "string") {
      params.append("selectedStudentIds", studentId);
    }
  }

  const query = params.toString();
  return query ? `&${query}` : "";
}

function attendanceReturnTarget(formData: FormData) {
  return formData.get("returnTo") === "attendance"
    ? { path: "/dashboard/attendance", fragment: "#daily-register" }
    : { path: "/dashboard", fragment: "#attendance" };
}

async function requireSession() {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/login");
  }

  return session;
}

export async function addStudent(formData: FormData) {
  const session = await requireSession();
  const returnTo = formData.get("returnTo");
  const returnToStudentDialog = returnTo === "students-dialog";
  const returnToStudents =
    returnTo === "students" || returnToStudentDialog;
  const noticePath = returnToStudents ? "/dashboard/students" : "/dashboard";
  const notify = (notice: string): never => {
    const dialogResult = returnToStudentDialog
      ? `&dialogResult=${randomUUID()}`
      : "";
    return dashboardNotice(
      notice,
      noticePath,
      returnToStudents && notice !== "student-added" ? "#add-student" : "",
      dialogResult,
    );
  };
  const name = formData.get("name");
  const studentNumber = formData.get("studentNumber");
  const grade = formData.get("grade");

  if (
    typeof name !== "string" ||
    typeof studentNumber !== "string" ||
    typeof grade !== "string"
  ) {
    return notify("invalid-student");
  }

  const cleanName = name.trim();
  const cleanStudentNumber = studentNumber.trim();
  const cleanGrade = grade.trim();

  if (
    cleanName.length < 2 ||
    cleanName.length > 100 ||
    cleanStudentNumber.length < 1 ||
    cleanStudentNumber.length > 40 ||
    !/^Grade (9|10|11|12)$/.test(cleanGrade)
  ) {
    return notify("invalid-student");
  }

  const prisma = getPrisma();
  const existingStudent = await prisma.student.findUnique({
    where: {
      userId_studentNumber: {
        userId: session.userId,
        studentNumber: cleanStudentNumber,
      },
    },
    select: { id: true },
  });

  if (existingStudent) {
    return notify("duplicate-student");
  }

  await prisma.student.create({
    data: {
      id: randomUUID(),
      userId: session.userId,
      name: cleanName,
      studentNumber: cleanStudentNumber,
      grade: cleanGrade,
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/students");
  revalidateAttendancePages();
  return notify("student-added");
}

export async function startDailyAttendance(formData: FormData) {
  const session = await requireSession();
  const returnTarget = attendanceReturnTarget(formData);
  const query = selectedStudentsQuery(formData);
  const schoolDate = getSchoolDate(new Date());
  const prisma = getPrisma();
  const existingDay = await prisma.attendanceDay.findUnique({
    where: {
      userId_schoolDate: { userId: session.userId, schoolDate },
    },
    select: { status: true },
  });

  if (existingDay) {
    dashboardNotice(
      existingDay.status === "OPEN" ? "register-open" : "register-closed",
      returnTarget.path,
      returnTarget.fragment,
      query,
    );
  }

  await prisma.attendanceDay.create({
    data: {
      id: randomUUID(),
      userId: session.userId,
      schoolDate,
    },
  });

  revalidatePath("/dashboard");
  revalidateAttendancePages();
  dashboardNotice(
    "register-started",
    returnTarget.path,
    returnTarget.fragment,
    query,
  );
}

export async function saveDailyAttendance(formData: FormData) {
  const session = await requireSession();
  const returnTarget = attendanceReturnTarget(formData);
  const schoolDate = getSchoolDate(new Date());
  const rawStudentIds = formData.getAll("presentStudentIds");

  if (rawStudentIds.some((id) => typeof id !== "string")) {
    dashboardNotice(
      "invalid-attendance",
      returnTarget.path,
      returnTarget.fragment,
    );
  }

  const presentStudentIds = new Set<string>();
  for (const id of rawStudentIds) {
    if (typeof id === "string") {
      presentStudentIds.add(id);
    }
  }
  const prisma = getPrisma();
  const result = await prisma.$transaction(async (tx) => {
    const day = await tx.attendanceDay.findUnique({
      where: {
        userId_schoolDate: { userId: session.userId, schoolDate },
      },
      select: { id: true, status: true },
    });

    if (!day || day.status !== "OPEN") {
      return "register-closed" as const;
    }

    const students = await tx.student.findMany({
      where: { userId: session.userId },
      select: { id: true },
    });
    const studentIds = new Set(students.map((student) => student.id));

    if ([...presentStudentIds].some((id) => !studentIds.has(id))) {
      return "invalid-attendance" as const;
    }

    const now = new Date();
    const updatedDay = await tx.attendanceDay.updateMany({
      where: { id: day.id, userId: session.userId, status: "OPEN" },
      data: { markedAt: now },
    });

    if (updatedDay.count === 0) {
      return "register-closed" as const;
    }

    await tx.attendanceRecord.deleteMany({
      where: { attendanceDayId: day.id },
    });

    if (students.length > 0) {
      await tx.attendanceRecord.createMany({
        data: students.map((student) => ({
          id: randomUUID(),
          attendanceDayId: day.id,
          studentId: student.id,
          status: presentStudentIds.has(student.id) ? "PRESENT" : "ABSENT",
        })),
      });
    }

    return "attendance-saved" as const;
  });

  revalidatePath("/dashboard");
  revalidateAttendancePages();
  dashboardNotice(result, returnTarget.path, returnTarget.fragment);
}

export async function closeDailyAttendance() {
  const session = await requireSession();
  const schoolDate = getSchoolDate(new Date());
  const prisma = getPrisma();
  const result = await prisma.$transaction(async (tx) => {
    const day = await tx.attendanceDay.findUnique({
      where: {
        userId_schoolDate: { userId: session.userId, schoolDate },
      },
      select: { id: true, status: true, markedAt: true },
    });

    if (!day || day.status !== "OPEN") {
      return "register-closed" as const;
    }

    const students = await tx.student.findMany({
      where: { userId: session.userId },
      select: { id: true },
    });

    if (students.length > 0 && !day.markedAt) {
      return "save-before-close" as const;
    }

    const closedAt = new Date();
    const closedDay = await tx.attendanceDay.updateMany({
      where: { id: day.id, userId: session.userId, status: "OPEN" },
      data: { status: "CLOSED", closedAt },
    });

    if (closedDay.count === 0) {
      return "register-closed" as const;
    }

    const records = await tx.attendanceRecord.findMany({
      where: { attendanceDayId: day.id },
      select: { studentId: true },
    });
    const recordedStudentIds = new Set(records.map((record) => record.studentId));
    const missingStudents = students.filter(
      (student) => !recordedStudentIds.has(student.id),
    );

    if (missingStudents.length > 0) {
      await tx.attendanceRecord.createMany({
        data: missingStudents.map((student) => ({
          id: randomUUID(),
          attendanceDayId: day.id,
          studentId: student.id,
          status: "ABSENT",
        })),
        skipDuplicates: true,
      });
    }

    return "register-closed-successfully" as const;
  });

  revalidatePath("/dashboard");
  revalidateAttendancePages();
  dashboardNotice(result);
}
