import { redirect } from "next/navigation";
import { getSchoolDate, getSchoolWeek } from "../../lib/attendance";
import { getCurrentSession } from "../../lib/auth/session";
import { getPrisma } from "../../lib/prisma";
import AttendanceRoster from "./attendance-roster";
import { demoStudents } from "../demo-students";
import { mergeStudentRoster } from "../student-roster";
import styles from "../dashboard.module.css";

const attendanceNotices: Record<string, string> = {
  "register-started": "Today's register is open. Mark students present, then save.",
  "register-open": "Today's register is already open.",
  "register-closed": "Today's register is closed and cannot be changed.",
  "attendance-saved": "Attendance saved. Unchecked students are marked absent.",
  "invalid-attendance": "Attendance could not be saved. Please try again.",
};

function previousAttendanceWeeks(currentWeekStart: string) {
  return Array.from({ length: 4 }, (_, index) => {
    const startDate = new Date(`${currentWeekStart}T12:00:00.000Z`);
    startDate.setUTCDate(startDate.getUTCDate() - (4 - index) * 7);
    const start = startDate.toISOString().slice(0, 10);
    const endDate = new Date(startDate);
    endDate.setUTCDate(endDate.getUTCDate() + 7);

    return {
      start,
      end: endDate.toISOString().slice(0, 10),
      label: `Week of ${new Intl.DateTimeFormat("en", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }).format(startDate)}`,
    };
  });
}

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/login");
  }

  const prisma = getPrisma();
  const schoolDate = getSchoolDate(new Date());
  const currentWeekStart = getSchoolWeek(schoolDate).start;
  const previousWeeks = previousAttendanceWeeks(currentWeekStart);
  const [savedStudents, today, params] = await Promise.all([
    prisma.student.findMany({
      where: { userId: session.userId },
      select: {
        id: true,
        name: true,
        studentNumber: true,
        grade: true,
      },
    }),
    prisma.attendanceDay.findUnique({
      where: {
        userId_schoolDate: { userId: session.userId, schoolDate },
      },
      select: {
        status: true,
        records: {
          select: { studentId: true, status: true },
        },
      },
    }),
    searchParams,
  ]);
  const notice =
    typeof params.notice === "string"
      ? attendanceNotices[params.notice]
      : undefined;
  const attendanceDays =
    savedStudents.length > 0
      ? await prisma.attendanceDay.findMany({
          where: {
            userId: session.userId,
            schoolDate: {
              gte: previousWeeks[0].start,
              lt: currentWeekStart,
            },
            markedAt: { not: null },
          },
          select: {
            schoolDate: true,
            records: {
              where: { status: "PRESENT" },
              select: { studentId: true },
            },
          },
        })
      : [];
  const students = mergeStudentRoster(savedStudents, demoStudents);
  const demoStudentCount = students.filter((student) => student.isDemo).length;
  students.sort(
    (first, second) =>
      first.grade.localeCompare(second.grade, "en", { numeric: true }) ||
      first.name.localeCompare(second.name, "en"),
  );
  const presentByStudent = new Map(
    savedStudents.map((student) => [student.id, Array<number>(4).fill(0)]),
  );
  const recordedDaysByWeek = Array<number>(4).fill(0);

  for (const day of attendanceDays) {
    const weekIndex = previousWeeks.findIndex(
      (week) => day.schoolDate >= week.start && day.schoolDate < week.end,
    );

    if (weekIndex < 0) {
      continue;
    }

    recordedDaysByWeek[weekIndex] += 1;

    for (const record of day.records) {
      const weeklyCounts = presentByStudent.get(record.studentId);
      if (weeklyCounts) {
        weeklyCounts[weekIndex] += 1;
      }
    }
  }
  const attendanceStudents = students.map((student) => ({
    id: student.id,
    name: student.name,
    studentNumber: student.studentNumber,
    grade: student.grade,
    isDemo: student.isDemo,
    previousAttendance: previousWeeks.map((_, weekIndex) =>
      student.isDemo || recordedDaysByWeek[weekIndex] === 0
        ? null
        : (presentByStudent.get(student.id)?.[weekIndex] ?? 0),
    ),
  }));

  return (
    <>
      <div className={styles.pageHeading}>
        <div>
          <div className={styles.breadcrumb}>Campus <span>/</span> Attendance</div>
          <h1>Attendance</h1>
          <p>Open any student to see daily and weekly attendance records and graphs.</p>
        </div>
      </div>

      <AttendanceRoster
        students={attendanceStudents}
        weeks={previousWeeks.map(({ label }) => ({ label }))}
        savedStudentCount={savedStudents.length}
        demoStudentCount={demoStudentCount}
        registerStatus={today?.status ?? null}
        presentStudentIds={
          today?.records
            .filter((record) => record.status === "PRESENT")
            .map((record) => record.studentId) ?? []
        }
        notice={notice}
      />
    </>
  );
}
