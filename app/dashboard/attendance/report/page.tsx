import Link from "next/link";
import { redirect } from "next/navigation";
import { getSchoolDate, getSchoolWeek } from "../../../lib/attendance";
import { getCurrentSession } from "../../../lib/auth/session";
import { getPrisma } from "../../../lib/prisma";
import { demoStudents } from "../../demo-students";
import styles from "../../dashboard.module.css";

type WeekAttendance = {
  present: number;
  missed: number;
  daysRecorded: number;
};

function getReportWeeks(currentWeekStart: string, schoolDate: string) {
  const dateFormatter = new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const previousWeekStartDate = new Date(`${currentWeekStart}T12:00:00.000Z`);
  previousWeekStartDate.setUTCDate(previousWeekStartDate.getUTCDate() - 7);
  const previousWeekEndDate = new Date(`${currentWeekStart}T12:00:00.000Z`);
  previousWeekEndDate.setUTCDate(previousWeekEndDate.getUTCDate() - 1);
  const currentWeekStartDate = new Date(`${currentWeekStart}T12:00:00.000Z`);
  const currentWeekEndDate = new Date(currentWeekStartDate);
  currentWeekEndDate.setUTCDate(currentWeekEndDate.getUTCDate() + 7);
  const currentWeekDate = new Date(`${schoolDate}T12:00:00.000Z`);

  return [
    {
      start: previousWeekStartDate.toISOString().slice(0, 10),
      end: currentWeekStart,
      label: "Previous week",
      dateRange: `${dateFormatter.format(previousWeekStartDate)}–${dateFormatter.format(previousWeekEndDate)}`,
    },
    {
      start: currentWeekStart,
      end: currentWeekEndDate.toISOString().slice(0, 10),
      label: "Current week",
      dateRange: `${dateFormatter.format(currentWeekStartDate)}–${dateFormatter.format(currentWeekDate)}`,
    },
  ];
}

function formatCount(count: number | null) {
  return count === null ? "—" : count;
}

export default async function AttendanceReportPage() {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/login");
  }

  const prisma = getPrisma();
  const savedStudents = await prisma.student.findMany({
    where: { userId: session.userId },
    select: {
      id: true,
      name: true,
      studentNumber: true,
      grade: true,
    },
  });
  const isDemo = savedStudents.length === 0;
  const students = [...(isDemo ? demoStudents : savedStudents)];
  students.sort(
    (first, second) =>
      first.grade.localeCompare(second.grade, "en", { numeric: true }) ||
      first.name.localeCompare(second.name, "en"),
  );
  const schoolDate = getSchoolDate(new Date());
  const currentWeekStart = getSchoolWeek(schoolDate).start;
  const weeks = getReportWeeks(currentWeekStart, schoolDate);
  const attendanceDays =
    savedStudents.length > 0
      ? await prisma.attendanceDay.findMany({
          where: {
            userId: session.userId,
            schoolDate: {
              gte: weeks[0].start,
              lte: schoolDate,
            },
            markedAt: { not: null },
          },
          select: {
            schoolDate: true,
            records: {
              select: {
                studentId: true,
                status: true,
              },
            },
          },
        })
      : [];
  const attendanceByStudent = new Map<string, WeekAttendance[]>();

  for (const student of savedStudents) {
    attendanceByStudent.set(
      student.id,
      weeks.map(() => ({ present: 0, missed: 0, daysRecorded: 0 })),
    );
  }

  for (const day of attendanceDays) {
    const weekIndex = weeks.findIndex(
      (week) => day.schoolDate >= week.start && day.schoolDate < week.end,
    );

    if (weekIndex < 0) {
      continue;
    }

    for (const record of day.records) {
      const weeklyAttendance = attendanceByStudent.get(record.studentId)?.[weekIndex];
      if (!weeklyAttendance) {
        continue;
      }

      weeklyAttendance.daysRecorded += 1;
      if (record.status === "PRESENT") {
        weeklyAttendance.present += 1;
      } else {
        weeklyAttendance.missed += 1;
      }
    }
  }

  const rows = students.map((student) => {
    const recordedWeeks = weeks.map((_, weekIndex) => {
      const attendance = attendanceByStudent.get(student.id)?.[weekIndex];
      return attendance && attendance.daysRecorded > 0 ? attendance : null;
    });
    const presentTotal = recordedWeeks.reduce(
      (total, attendance) => total + (attendance?.present ?? 0),
      0,
    );
    const missedTotal = recordedWeeks.reduce(
      (total, attendance) => total + (attendance?.missed ?? 0),
      0,
    );
    const daysRecorded = presentTotal + missedTotal;

    return {
      ...student,
      weeks: recordedWeeks,
      presentTotal: daysRecorded > 0 ? presentTotal : null,
      missedTotal: daysRecorded > 0 ? missedTotal : null,
      attendanceRate:
        daysRecorded > 0
          ? Math.round((presentTotal / daysRecorded) * 100)
          : null,
    };
  });
  const weekTotals = weeks.map((_, weekIndex) => {
    let present = 0;
    let missed = 0;

    for (const student of savedStudents) {
      const attendance = attendanceByStudent.get(student.id)?.[weekIndex];
      present += attendance?.present ?? 0;
      missed += attendance?.missed ?? 0;
    }

    return {
      present: present + missed > 0 ? present : null,
      missed: present + missed > 0 ? missed : null,
    };
  });
  const totalPresent = rows.reduce(
    (total, student) => total + (student.presentTotal ?? 0),
    0,
  );
  const totalMissed = rows.reduce(
    (total, student) => total + (student.missedTotal ?? 0),
    0,
  );
  const totalDaysRecorded = totalPresent + totalMissed;
  const summary = [
    {
      label: "Days present",
      value: isDemo ? "—" : String(totalPresent),
      detail: "Student-days across both weeks",
    },
    {
      label: "Days missed",
      value: isDemo ? "—" : String(totalMissed),
      detail: "Student-days across both weeks",
    },
    {
      label: "Attendance rate",
      value:
        isDemo || totalDaysRecorded === 0
          ? "—"
          : `${Math.round((totalPresent / totalDaysRecorded) * 100)}%`,
      detail: "Present days ÷ recorded days",
    },
    {
      label: "Registers recorded",
      value: isDemo ? "—" : String(attendanceDays.length),
      detail: "Saved school days in this report",
    },
  ];

  return (
    <>
      <div className={styles.pageHeading}>
        <div>
          <div className={styles.breadcrumb}>
            Campus <span>/</span>{" "}
            <Link href="/dashboard/attendance">Attendance</Link>
            <span>/</span> Weekly report
          </div>
          <h1>Attendance report</h1>
          <p>Present and missed days for the previous week and the current week to date.</p>
        </div>
        <Link className={styles.exportButton} href="/dashboard/attendance">
          ← Attendance roster
        </Link>
      </div>

      {isDemo && (
        <p className={styles.demoNotice}>
          <span className={styles.demoDot} />
          Sample roster only — saved attendance data will appear here.
        </p>
      )}

      <section className={styles.metricsGrid} aria-label="Two-week attendance summary">
        {summary.map((metric) => (
          <article className={styles.metricCard} key={metric.label}>
            <div className={styles.metricTop}>
              <span>{metric.label}</span>
            </div>
            <strong className={styles.metricValue}>{metric.value}</strong>
            <span className={styles.metricDetail}>{metric.detail}</span>
          </article>
        ))}
      </section>

      <section className={styles.panel} aria-label="Student attendance totals">
        <div className={styles.panelHeader}>
          <div>
            <h2>All students</h2>
            <p>
              {students.length} students · Totals include only saved attendance registers
            </p>
          </div>
        </div>
        <div className={styles.tableScroll}>
          <table className={`${styles.studentTable} ${styles.attendanceReportTable}`}>
            <thead>
              <tr>
                <th scope="col" rowSpan={2}>STUDENT</th>
                <th scope="col" rowSpan={2}>STUDENT ID</th>
                <th scope="col" rowSpan={2}>CLASS</th>
                {weeks.map((week) => (
                  <th
                    className={styles.attendanceReportWeekHeading}
                    colSpan={2}
                    key={week.label}
                    scope="colgroup"
                  >
                    <span>{week.label}</span>
                    <small>{week.dateRange}</small>
                  </th>
                ))}
                <th
                  className={styles.attendanceReportWeekHeading}
                  colSpan={3}
                  scope="colgroup"
                >
                  <span>2-week total</span>
                </th>
              </tr>
              <tr>
                {weeks.map((week) => (
                  <AttendanceCountHeaders key={week.label} />
                ))}
                <th scope="col">PRESENT</th>
                <th scope="col">MISSED</th>
                <th scope="col">RATE</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((student) => (
                <tr key={student.id}>
                  <td>{student.name}</td>
                  <td className={styles.mutedCell}>{student.studentNumber}</td>
                  <td className={styles.mutedCell}>{student.grade}</td>
                  {student.weeks.map((attendance, index) => (
                    <AttendanceCountCells
                      key={`${student.id}-${weeks[index].label}`}
                      present={attendance?.present ?? null}
                      missed={attendance?.missed ?? null}
                    />
                  ))}
                  <td className={styles.attendanceReportPresent}>
                    {formatCount(student.presentTotal)}
                  </td>
                  <td className={styles.attendanceReportMissed}>
                    {formatCount(student.missedTotal)}
                  </td>
                  <td className={styles.attendanceReportRate}>
                    {student.attendanceRate === null
                      ? "—"
                      : `${student.attendanceRate}%`}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td
                    className={styles.emptyRoster}
                    colSpan={3 + weeks.length * 2 + 3}
                  >
                    No students are on the roster yet.
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr className={styles.attendanceReportTotals}>
                <th scope="row" colSpan={3}>All students</th>
                {weekTotals.map((week, index) => (
                  <AttendanceCountCells
                    key={`week-total-${weeks[index].label}`}
                    present={week.present}
                    missed={week.missed}
                  />
                ))}
                <td>{formatCount(isDemo ? null : totalPresent)}</td>
                <td>{formatCount(isDemo ? null : totalMissed)}</td>
                <td>
                  {isDemo || totalDaysRecorded === 0
                    ? "—"
                    : `${Math.round((totalPresent / totalDaysRecorded) * 100)}%`}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p className={styles.registerHelp}>
          Missed days count attendance records marked absent. “—” means no
          attendance was recorded for that student or week.
        </p>
      </section>
    </>
  );
}

function AttendanceCountHeaders() {
  return (
    <>
      <th scope="col">PRESENT</th>
      <th scope="col">MISSED</th>
    </>
  );
}

function AttendanceCountCells({
  present,
  missed,
}: {
  present: number | null;
  missed: number | null;
}) {
  return (
    <>
      <td className={styles.attendanceReportPresent}>{formatCount(present)}</td>
      <td className={styles.attendanceReportMissed}>{formatCount(missed)}</td>
    </>
  );
}
