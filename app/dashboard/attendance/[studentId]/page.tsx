import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  formatSchoolDate,
  getSchoolDate,
  getSchoolWeek,
} from "../../../lib/attendance";
import { getCurrentSession } from "../../../lib/auth/session";
import { getPrisma } from "../../../lib/prisma";
import { demoStudents } from "../../demo-students";
import styles from "../../dashboard.module.css";

type AttendanceHistoryRecord = {
  id: string;
  schoolDate: string;
  registerStatus: string;
  status: "PRESENT" | "ABSENT" | undefined;
};

function getRecentSchoolWeeks(
  currentWeekStart: string,
  schoolDate: string,
) {
  const dateFormatter = new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

  return Array.from({ length: 5 }, (_, index) => {
    const startDate = new Date(`${currentWeekStart}T12:00:00.000Z`);
    startDate.setUTCDate(startDate.getUTCDate() - (4 - index) * 7);
    const endDate = new Date(startDate);
    endDate.setUTCDate(endDate.getUTCDate() + 7);
    const lastDate = new Date(endDate);
    lastDate.setUTCDate(lastDate.getUTCDate() - 1);
    const start = startDate.toISOString().slice(0, 10);
    const isCurrentWeek = index === 4;
    const rangeEndDate = isCurrentWeek
      ? new Date(`${schoolDate}T12:00:00.000Z`)
      : lastDate;

    return {
      start,
      end: endDate.toISOString().slice(0, 10),
      label: `${dateFormatter.format(startDate)}–${dateFormatter.format(rangeEndDate)}${isCurrentWeek ? " (to date)" : ""}`,
      shortLabel: isCurrentWeek ? "This week" : dateFormatter.format(startDate),
    };
  });
}

function getSampleAttendanceRecords(
  studentId: string,
  currentStatus: (typeof demoStudents)[number]["status"],
  schoolDate: string,
  weeks: ReturnType<typeof getRecentSchoolWeeks>,
): AttendanceHistoryRecord[] {
  const seed = Number(studentId.slice(-3)) || 0;
  const records: AttendanceHistoryRecord[] = [];

  weeks.forEach((week, weekIndex) => {
    const monday = new Date(`${week.start}T12:00:00.000Z`);

    for (let weekday = 0; weekday < 5; weekday += 1) {
      const date = new Date(monday);
      date.setUTCDate(date.getUTCDate() + weekday);
      const dateString = date.toISOString().slice(0, 10);

      if (dateString > schoolDate) {
        continue;
      }

      if (dateString === schoolDate && currentStatus === "WAITING") {
        continue;
      }

      const status =
        dateString === schoolDate
          ? currentStatus === "PRESENT"
            ? "PRESENT"
            : "ABSENT"
          : (weekday - ((seed + weekIndex * 2) % 5) + 5) % 5 <
            1 + ((seed - 1) % 4)
            ? "ABSENT"
            : "PRESENT";

      records.push({
        id: `${studentId}-${dateString}`,
        schoolDate: dateString,
        registerStatus: "Sample",
        status,
      });
    }
  });

  return records.sort((first, second) =>
    second.schoolDate.localeCompare(first.schoolDate),
  );
}

export default async function StudentAttendanceProfile({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/login");
  }

  const { studentId } = await params;
  const prisma = getPrisma();
  const savedStudent = await prisma.student.findFirst({
    where: { id: studentId, userId: session.userId },
    select: {
      id: true,
      name: true,
      studentNumber: true,
      grade: true,
      createdAt: true,
    },
  });
  const demoStudent = demoStudents.find((student) => student.id === studentId);
  const student = savedStudent ?? demoStudent;

  if (!student) {
    notFound();
  }

  const schoolDate = getSchoolDate(new Date());
  const attendanceDays = savedStudent
    ? await prisma.attendanceDay.findMany({
        where: {
          userId: session.userId,
          schoolDate: { lte: schoolDate },
          records: { some: { studentId: savedStudent.id } },
        },
        orderBy: { schoolDate: "desc" },
        include: {
          records: {
            where: { studentId: savedStudent.id },
            select: { status: true },
          },
        },
      })
    : [];
  const recentWeekRanges = getRecentSchoolWeeks(
    getSchoolWeek(schoolDate).start,
    schoolDate,
  );
  const attendanceRecords: AttendanceHistoryRecord[] = savedStudent
    ? attendanceDays.map((day) => ({
        id: day.id,
        schoolDate: day.schoolDate,
        registerStatus: day.status,
        status: day.records[0]?.status,
      }))
    : demoStudent
      ? getSampleAttendanceRecords(
          demoStudent.id,
          demoStudent.status,
          schoolDate,
          recentWeekRanges,
        )
      : [];
  const today = attendanceRecords.find((day) => day.schoolDate === schoolDate);
  const todayStatus = savedStudent
    ? today?.status === "PRESENT"
      ? "Present"
      : today?.status === "ABSENT"
        ? "Absent"
        : "Not marked"
    : demoStudent?.status === "PRESENT"
      ? "Present · sample"
      : demoStudent?.status === "ABSENT"
        ? "Absent · sample"
        : "Waiting · sample";
  const daysPresent = attendanceDays.filter(
    (day) => day.records[0]?.status === "PRESENT",
  ).length;
  const daysAbsent = attendanceDays.filter(
    (day) => day.records[0]?.status === "ABSENT",
  ).length;
  const sampleDaysPresent = attendanceRecords.filter(
    (day) => day.status === "PRESENT",
  ).length;
  const sampleDaysAbsent = attendanceRecords.filter(
    (day) => day.status === "ABSENT",
  ).length;
  const summaryDaysPresent = savedStudent ? daysPresent : sampleDaysPresent;
  const summaryDaysAbsent = savedStudent ? daysAbsent : sampleDaysAbsent;
  const totalRecordedDays = summaryDaysPresent + summaryDaysAbsent;
  const attendanceRate =
    totalRecordedDays > 0
      ? Math.round((summaryDaysPresent / totalRecordedDays) * 100)
      : null;
  const recentWeeks = recentWeekRanges.map((week) => {
    const records = attendanceRecords.filter(
      (day) => day.schoolDate >= week.start && day.schoolDate < week.end,
    );
    const present = records.filter(
      (day) => day.status === "PRESENT",
    ).length;
    const absent = records.filter(
      (day) => day.status === "ABSENT",
    ).length;

    return { ...week, present, absent };
  });
  const maxWeeklyValue = Math.max(
    1,
    ...recentWeeks.flatMap((week) => [week.present, week.absent]),
  );
  const weeklyChartPoints = recentWeeks.map((week, index) => ({
    x: 55 + index * 100,
    presentY: 130 - (week.present / maxWeeklyValue) * 100,
    absentY: 130 - (week.absent / maxWeeklyValue) * 100,
  }));
  const presentLinePoints = weeklyChartPoints
    .map((point) => `${point.x},${point.presentY}`)
    .join(" ");
  const absentLinePoints = weeklyChartPoints
    .map((point) => `${point.x},${point.absentY}`)
    .join(" ");
  const recentDailyRecords = attendanceRecords.slice(0, 14).reverse();

  return (
    <>
      <div className={styles.pageHeading}>
        <div>
          <div className={styles.breadcrumb}>
            Campus <span>/</span>{" "}
            <Link href="/dashboard/attendance">Attendance</Link>
            <span>/</span> Student profile
          </div>
          <h1>Attendance details</h1>
          <p>Daily records and weekly attendance trends for this student.</p>
        </div>
        <Link className={styles.exportButton} href="/dashboard/attendance">
          ← All students
        </Link>
      </div>

      <section
        className={`${styles.panel} ${styles.attendanceProfile}`}
        aria-label={`${student.name} profile`}
      >
        <div className={styles.profileHeading}>
          <Image
            className={styles.profileAvatar}
            src="/student-avatar.jpg"
            alt={`${student.name} profile picture`}
            width={68}
            height={68}
            sizes="68px"
          />
          <div>
            <span className={styles.sampleLabel}>
              {savedStudent ? "STUDENT PROFILE" : "SAMPLE PROFILE · NOT SAVED"}
            </span>
            <h2>{student.name}</h2>
            <p>{student.grade}</p>
          </div>
        </div>

        <dl className={styles.studentDetailsGrid}>
          <div className={styles.studentDetail}>
            <dt>Student ID</dt>
            <dd>{student.studentNumber}</dd>
          </div>
          <div className={styles.studentDetail}>
            <dt>Class</dt>
            <dd>{student.grade}</dd>
          </div>
          <div className={styles.studentDetail}>
            <dt>Attendance today</dt>
            <dd>{todayStatus}</dd>
          </div>
          {savedStudent && (
            <div className={styles.studentDetail}>
              <dt>On roster since</dt>
              <dd>
                {formatSchoolDate(
                  savedStudent.createdAt.toISOString().slice(0, 10),
                )}
              </dd>
            </div>
          )}
          {savedStudent && (
            <div className={styles.studentDetail}>
              <dt>Attendance days</dt>
              <dd>{daysPresent} present · {daysAbsent} absent</dd>
            </div>
          )}
        </dl>
      </section>

      <section className={styles.metricsGrid} aria-label="Attendance totals">
        {[
          {
            label: "Days present",
            value: String(summaryDaysPresent),
            detail: savedStudent ? "Recorded attendance days" : "Sample days · not saved",
          },
          {
            label: "Days absent",
            value: String(summaryDaysAbsent),
            detail: savedStudent ? "Recorded attendance days" : "Sample days · not saved",
          },
          {
            label: "Attendance rate",
            value: attendanceRate === null ? "—" : `${attendanceRate}%`,
            detail: savedStudent
              ? "Present days ÷ recorded days"
              : "Illustrative sample rate",
          },
          {
            label: "Daily records",
            value: String(attendanceRecords.length),
            detail: savedStudent ? "All recorded school days" : "Illustrative sample days",
          },
        ].map((metric) => (
          <article className={styles.metricCard} key={metric.label}>
            <div className={styles.metricTop}>
              <span>{metric.label}</span>
            </div>
            <strong className={styles.metricValue}>{metric.value}</strong>
            <span className={styles.metricDetail}>{metric.detail}</span>
          </article>
        ))}
      </section>

      <div className={styles.insightsGrid}>
        <section className={styles.panel} aria-label="Weekly attendance graph">
          <div className={styles.panelHeader}>
            <div>
              <h2>Weekly attendance</h2>
              <p>Present and absent records · latest five school weeks</p>
            </div>
            {!savedStudent && (
              <span className={styles.sampleLabel}>SAMPLE PROFILE</span>
            )}
          </div>
          {attendanceRecords.length > 0 ? (
            <>
              <div className={styles.studentAttendanceChart}>
                <svg
                  className={styles.studentAttendanceLineGraph}
                  viewBox="0 0 500 184"
                  role="img"
                  aria-label={`Weekly attendance line graph for ${student.name}`}
                >
                  <title>
                    Weekly present and absent days for {student.name}
                  </title>
                  <line
                    className={styles.studentAttendanceGridLine}
                    x1="40"
                    y1="30"
                    x2="470"
                    y2="30"
                  />
                  <line
                    className={styles.studentAttendanceGridLine}
                    x1="40"
                    y1="130"
                    x2="470"
                    y2="130"
                  />
                  <text
                    className={styles.studentAttendanceAxisLabel}
                    x="32"
                    y="33"
                    textAnchor="end"
                  >
                    {maxWeeklyValue}
                  </text>
                  <text
                    className={styles.studentAttendanceAxisLabel}
                    x="32"
                    y="133"
                    textAnchor="end"
                  >
                    0
                  </text>
                  <polyline
                    className={styles.studentAttendancePresentLine}
                    points={presentLinePoints}
                  />
                  <polyline
                    className={styles.studentAttendanceAbsentLine}
                    points={absentLinePoints}
                  />
                  {weeklyChartPoints.map((point, index) => (
                    <g key={recentWeeks[index].start}>
                      <circle
                        className={styles.studentAttendancePresentPoint}
                        cx={point.x}
                        cy={point.presentY}
                        r="4"
                      />
                      <circle
                        className={styles.studentAttendanceAbsentPoint}
                        cx={point.x}
                        cy={point.absentY}
                        r="4"
                      />
                      <text
                        className={styles.studentAttendanceWeekLabel}
                        x={point.x}
                        y="153"
                        textAnchor="middle"
                      >
                        {recentWeeks[index].shortLabel}
                      </text>
                      <text
                        className={styles.studentAttendanceValueLabel}
                        x={point.x}
                        y="171"
                        textAnchor="middle"
                      >
                        {recentWeeks[index].present}P · {recentWeeks[index].absent}A
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
              <div className={styles.studentAttendanceLegend}>
                <span><i className={styles.studentAttendancePresentKey} />Present</span>
                <span><i className={styles.studentAttendanceAbsentKey} />Absent</span>
              </div>
            </>
          ) : (
            <p className={styles.registerHelp}>
              {savedStudent
                ? "No attendance has been recorded for this student yet."
                : "No sample weekly attendance records are available."}
            </p>
          )}
        </section>

        <section className={styles.panel} aria-label="Daily attendance graph">
          <div className={styles.panelHeader}>
            <div>
              <h2>Daily records</h2>
              <p>Most recent 14 school days</p>
            </div>
            {!savedStudent && (
              <span className={styles.sampleLabel}>SAMPLE DATA</span>
            )}
          </div>
          {recentDailyRecords.length > 0 ? (
            <div className={styles.studentDailyChart}>
              {recentDailyRecords.map((day) => {
                const status = day.status;
                const label =
                  status === "PRESENT"
                    ? "Present"
                    : status === "ABSENT"
                      ? "Absent"
                      : "Not marked";
                const weekday = new Intl.DateTimeFormat("en", {
                  weekday: "short",
                  timeZone: "UTC",
                }).format(new Date(`${day.schoolDate}T12:00:00.000Z`));

                return (
                  <div
                    className={styles.studentDailyRecord}
                    key={day.id}
                    aria-label={`${formatSchoolDate(day.schoolDate)}: ${label}`}
                    role="img"
                    title={`${formatSchoolDate(day.schoolDate)}: ${label}`}
                  >
                    <span
                      className={`${styles.studentDailyBar} ${
                        status === "PRESENT"
                          ? styles.studentDailyPresent
                          : styles.studentDailyAbsent
                      }`}
                    />
                    <small>{weekday}</small>
                    <small>{day.schoolDate.slice(5)}</small>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className={styles.registerHelp}>
              {savedStudent
                ? "There are no daily attendance records to graph yet."
                : "No sample daily attendance records are available."}
            </p>
          )}
        </section>
      </div>

      <section className={styles.panel} aria-label="Student attendance history">
        <div className={styles.panelHeader}>
          <div>
            <h2>Attendance records</h2>
            <p>
              {savedStudent
                ? `Recorded attendance days for ${student.name}.`
                : `Illustrative attendance for ${student.name}; not saved.`}
            </p>
          </div>
          {!savedStudent && (
            <span className={styles.sampleLabel}>SAMPLE DATA</span>
          )}
        </div>
        {!savedStudent && (
          <p className={styles.registerHelp}>
            Sample records are illustrative only and are not saved to the database.
          </p>
        )}
        <div className={styles.tableScroll}>
          <table className={styles.studentTable}>
            <thead>
              <tr>
                <th>DATE</th>
                <th>REGISTER</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {attendanceRecords.map((record) => {
                const label =
                  record.status === "PRESENT"
                    ? "Present"
                    : record.status === "ABSENT"
                      ? "Absent"
                      : "Not marked";

                return (
                  <tr key={record.id}>
                    <td>{formatSchoolDate(record.schoolDate)}</td>
                    <td className={styles.mutedCell}>{record.registerStatus}</td>
                    <td>
                      <span
                        className={`${styles.status} ${
                          record.status === "PRESENT"
                            ? styles.statusPresent
                            : record.status === "ABSENT"
                              ? styles.statusAbsent
                              : styles.statusNotMarked
                        }`}
                      >
                        <span />
                        {label}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {attendanceRecords.length === 0 && (
                <tr>
                  <td className={styles.emptyRoster} colSpan={3}>
                    No attendance days have been recorded for this student yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
