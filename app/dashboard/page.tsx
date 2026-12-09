import Link from "next/link";
import { redirect } from "next/navigation";
import {
  addStudent,
  closeDailyAttendance,
  saveDailyAttendance,
  startDailyAttendance,
} from "../actions/attendance";
import { logout } from "../actions/auth";
import {
  formatSchoolDate,
  formatSchoolTime,
  getSchoolDate,
  getSchoolWeek,
} from "../lib/attendance";
import { getCurrentSession } from "../lib/auth/session";
import { getPrisma } from "../lib/prisma";
import DemoLiveAttendance from "./demo-live-attendance";
import { demoStudents } from "./demo-students";
import LiveAttendanceFeed from "./live-attendance-feed";
import styles from "./dashboard.module.css";

type IconName =
  | "overview"
  | "attendance"
  | "students"
  | "reports"
  | "search"
  | "bell"
  | "arrow"
  | "download"
  | "clock"
  | "check"
  | "menu";

function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, React.ReactNode> = {
    overview: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
    attendance: (
      <>
        <rect x="3.5" y="5" width="17" height="16" rx="2.5" />
        <path d="M7.5 3.5v3M16.5 3.5v3M3.5 9.5h17M8 14l2.2 2.2 5-5" />
      </>
    ),
    students: (
      <>
        <path d="M16 20v-1.6a3.4 3.4 0 0 0-3.4-3.4H7.4A3.4 3.4 0 0 0 4 18.4V20" />
        <circle cx="10" cy="7.5" r="3.5" />
        <path d="M16 4.2a3.5 3.5 0 0 1 0 6.7M20 20v-1.6a3.4 3.4 0 0 0-2.6-3.3" />
      </>
    ),
    reports: (
      <>
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
      </>
    ),
    search: (
      <>
        <circle cx="10.8" cy="10.8" r="6.3" />
        <path d="m15.5 15.5 4 4" />
      </>
    ),
    bell: (
      <>
        <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
      </>
    ),
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
    download: (
      <>
        <path d="M12 3v12M7 10l5 5 5-5M4 20h16" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  };

  return (
    <svg
      aria-hidden="true"
      className={styles.icon}
      width={19}
      height={19}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

const notices: Record<string, string> = {
  "invalid-student": "Enter a valid student name, student ID, and grade.",
  "duplicate-student": "That student ID is already in this roster.",
  "student-added": "Student added to the roster.",
  "register-started": "Today’s attendance register is now open.",
  "register-open": "Today’s attendance register is already open.",
  "register-closed": "Today’s attendance register is offline.",
  "attendance-saved": "Today’s attendance has been saved.",
  "invalid-attendance": "The attendance submission was invalid. Please try again.",
  "save-before-close": "Save today’s attendance before closing the register.",
  "register-closed-successfully": "Today’s register is closed and absences are finalized.",
};

const grades = ["Grade 9", "Grade 10", "Grade 11", "Grade 12"];

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{
    notice?: string;
    selectedStudentIds?: string | string[];
  }>;
}) {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }

  const schoolDate = getSchoolDate(new Date());
  const nextSchoolDate = (() => {
    const date = new Date(`${schoolDate}T12:00:00.000Z`);
    do {
      date.setUTCDate(date.getUTCDate() + 1);
    } while (date.getUTCDay() === 0 || date.getUTCDay() === 6);
    return date.toISOString().slice(0, 10);
  })();
  const week = getSchoolWeek(schoolDate);
  const schoolWeekEnd = formatSchoolDate(week.dates[4]);
  const prisma = getPrisma();
  const [students, attendanceDays, params] = await Promise.all([
    prisma.student.findMany({
      where: { userId: session.userId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, studentNumber: true, grade: true },
    }),
    prisma.attendanceDay.findMany({
      where: {
        userId: session.userId,
        schoolDate: { gte: week.start, lte: week.end },
      },
      include: {
        records: { select: { studentId: true, status: true } },
      },
    }),
    searchParams,
  ]);
  const requestedSelectedStudentIds = Array.isArray(params.selectedStudentIds)
    ? params.selectedStudentIds
    : params.selectedStudentIds
      ? [params.selectedStudentIds]
      : [];
  const demoStudentIds = new Set(demoStudents.map((student) => student.id));
  const requestedDemoStudentIds = requestedSelectedStudentIds.filter(
    (studentId) => demoStudentIds.has(studentId),
  );
  const isDemo =
    students.length === 0 &&
    (attendanceDays.length === 0 || requestedDemoStudentIds.length > 0);
  const displayStudents = students.map((student) => ({
    ...student,
    sampleStatus: undefined as "PRESENT" | "ABSENT" | undefined,
  }));
  const today = attendanceDays.find((day) => day.schoolDate === schoolDate);
  const rosterStudentIds = new Set(students.map((student) => student.id));
  const selectedStudentIds = new Set(
    requestedSelectedStudentIds.filter((studentId) =>
      rosterStudentIds.has(studentId),
    ),
  );
  const selectedDemoStudentIds = isDemo
    ? requestedDemoStudentIds
    : [];
  const selectedStudentsCanBeMarked = today?.status !== "CLOSED";
  const selectedPresentStudentIds = selectedStudentsCanBeMarked
    ? selectedStudentIds
    : new Set<string>();
  const todayRecords = new Map(
    (today?.records ?? []).map((record) => [record.studentId, record.status]),
  );
  const todayPresent = today?.records.filter((record) => record.status === "PRESENT").length ?? 0;
  const todayAbsent = today?.records.filter((record) => record.status === "ABSENT").length ?? 0;
  const weekPresent = attendanceDays.reduce(
    (total, day) => total + day.records.filter((record) => record.status === "PRESENT").length,
    0,
  );
  const weekAbsent = attendanceDays.reduce(
    (total, day) => total + day.records.filter((record) => record.status === "ABSENT").length,
    0,
  );
  const recordedDays = attendanceDays.filter((day) => day.markedAt).length;
  const weekdays = week.dates.map((date) => {
    const day = attendanceDays.find((entry) => entry.schoolDate === date);
    const present = day?.records.filter((record) => record.status === "PRESENT").length ?? 0;
    const absent = day?.records.filter((record) => record.status === "ABSENT").length ?? 0;
    const total = present + absent;

    return {
      day: new Intl.DateTimeFormat("en", {
        weekday: "short",
        timeZone: "UTC",
      })
        .format(new Date(`${date}T12:00:00.000Z`))
        .toUpperCase(),
      present,
      absent,
      value: total === 0 ? 0 : Math.round((present / total) * 100),
      label: total === 0 ? "No records" : `${present} present · ${absent} absent`,
      date,
    };
  });
  const metrics = [
    {
      label: "Present today",
      value: today?.markedAt ? String(todayPresent) : "—",
      detail: `${students.length} students on roster`,
      tone: "green",
      icon: "check" as const,
    },
    {
      label: "Absent today",
      value: today?.markedAt ? String(todayAbsent) : "—",
      detail: today?.status === "CLOSED" ? "Register closed" : "Not finalized",
      tone: "rose",
      icon: "students" as const,
    },
    {
      label: "Present this week",
      value: String(weekPresent),
      detail: `Across ${recordedDays} recorded days`,
      tone: "blue",
      icon: "reports" as const,
    },
    {
      label: "Absent this week",
      value: String(weekAbsent),
      detail: "Student-day absences",
      tone: "amber",
      icon: "clock" as const,
    },
  ];
  const notice = params.notice ? notices[params.notice] : undefined;

  return (
    <div className={styles.frame}>
      <aside className={styles.sidebar}>
        <Link className={styles.brand} href="/" aria-label="Cedar Grove Academy home">
          <span className={styles.brandMark} aria-hidden="true">
            <svg width={25} height={25} viewBox="0 0 32 32" fill="none">
              <path d="M5 14.2 16 6l11 8.2v12.3H5V14.2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M12 26.5v-8h8v8M10 14h.01M16 14h.01M22 14h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className={styles.brandText}>
            <strong>Cedar Grove</strong>
            <small>ACADEMY</small>
          </span>
        </Link>

        <div className={styles.schoolSelector}>
          <span className={styles.schoolAvatar}>CG</span>
          <span className={styles.schoolInfo}>
            <strong>Cedar Grove</strong>
            <small>School office</small>
          </span>
          <span className={styles.selectorChevron} aria-hidden="true">⌄</span>
        </div>

        <div className={styles.navCaption}>CAMPUS</div>
        <nav className={styles.sidebarNav} aria-label="Main navigation">
          <Link className={`${styles.navLink} ${styles.activeNav}`} href="#overview" aria-current="page" aria-label="Overview">
            <Icon name="overview" /><span>Overview</span>
          </Link>
          <Link className={styles.navLink} href="/dashboard/attendance" aria-label="Attendance">
            <Icon name="attendance" /><span>Attendance</span>
          </Link>
          <Link className={styles.navLink} href="/dashboard/students" aria-label="Students">
            <Icon name="students" /><span>Students</span>
          </Link>
          <Link className={styles.navLink} href="/dashboard/attendance/report" aria-label="Reports">
            <Icon name="reports" /><span>Reports</span>
          </Link>
        </nav>

        <div className={styles.sidebarBottom}>
          <div className={styles.helpCard}>
            <span className={styles.helpIcon}>?</span>
            <span><strong>Need a hand?</strong><small>Visit the help center</small></span>
            <Icon name="arrow" />
          </div>
          <div className={styles.sidebarUser}>
            <span className={styles.userAvatar}>DM</span>
            <span className={styles.userInfo}><strong>Dana Miller</strong><small>Administrator</small></span>
            <span className={styles.userMenu} aria-hidden="true">···</span>
          </div>
        </div>
      </aside>

      <div className={styles.workspace}>
        <header className={styles.topbar}>
          <div className={styles.topbarTitle}>
            <span className={styles.topbarEyebrow}>CEDAR GROVE ACADEMY</span>
            <strong>School dashboard</strong>
          </div>
          <label className={styles.searchBox}>
            <Icon name="search" />
            <input aria-label="Search students" placeholder="Search students..." />
            <kbd>⌘ K</kbd>
          </label>
          <div className={styles.topbarActions}>
            <span className={styles.todayLabel}>Today <span>·</span> Attendance</span>
            <button type="button" className={styles.notificationButton} aria-label="Notifications">
              <Icon name="bell" /><span className={styles.notificationDot} />
            </button>
            <span className={styles.topbarAvatar} aria-label="Dana Miller">DM</span>
            <form action={logout}>
              <button type="submit" className={styles.signOutButton}>Sign out</button>
            </form>
          </div>
        </header>

        <main className={styles.mainContent}>
          <div className={styles.pageHeading}>
            <div>
              <div className={styles.breadcrumb}>Campus <span>/</span> Overview</div>
              <h1>Good morning, Dana <span aria-hidden="true">✦</span></h1>
              <p>Here&apos;s what&apos;s happening across your campus today.</p>
            </div>
            <button type="button" className={styles.exportButton}>
              <Icon name="download" /> Export report
            </button>
          </div>

          <div className={styles.demoNotice}>
            <span className={styles.demoDot} />
            {isDemo
              ? "Sample attendance preview — these example students and totals are not saved."
              : `Real attendance starts with today’s register and builds through ${schoolWeekEnd}.`}
            <span className={styles.demoNoticeRight}>
              {isDemo
                ? "Add real students to begin recording."
                : "Staff opens the register at arrival and closes it at dismissal."}
            </span>
          </div>

          {isDemo ? (
            <DemoLiveAttendance
              key={selectedDemoStudentIds.join(",")}
              dateLabel={formatSchoolDate(schoolDate)}
              schoolDate={schoolDate}
              weekdays={weekdays.map(({ day, date }) => ({ day, date }))}
              selectedStudentIds={selectedDemoStudentIds}
            />
          ) : (
            <>
          <LiveAttendanceFeed
            dateLabel={formatSchoolDate(schoolDate)}
            registerStatus={
              today?.status === "OPEN"
                ? "OPEN"
                : today?.status === "CLOSED"
                  ? "CLOSED"
                  : "OFFLINE"
            }
          />
          <section className={styles.metricsGrid} aria-label="Attendance summary">
            {metrics.map((metric) => (
              <article className={styles.metricCard} key={metric.label}>
                <div className={styles.metricTop}>
                  <span>{metric.label}</span>
                  <span className={`${styles.metricIcon} ${styles[metric.tone]}`}>
                    <Icon name={metric.icon} />
                  </span>
                </div>
                <strong className={styles.metricValue}>{metric.value}</strong>
                <span className={styles.metricDetail}>{metric.detail}</span>
              </article>
            ))}
          </section>

          <section className={`${styles.panel} ${styles.tomorrowReport}`} aria-label="Tomorrow report">
            <div>
              <span className={styles.tomorrowLabel}>TOMORROW’S REPORT</span>
              <h2>{formatSchoolDate(nextSchoolDate)}</h2>
              <p>
                {students.length} students are ready for the next attendance register.
                Collection will begin when staff opens tomorrow’s register.
              </p>
            </div>
            <div className={styles.tomorrowStatus}>
              <span>Collection status</span>
              <strong>Prepared · not collecting</strong>
            </div>
          </section>

          <section className={styles.insightsGrid} id="overview" aria-label="Weekly attendance overview">
            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Weekly attendance</h2>
                  <p>Daily attendance rate this week</p>
                </div>
                <span className={styles.periodButton}>This week</span>
              </div>
              <div className={styles.chart}>
                <div className={styles.chartGrid}>
                  <span>100%</span><span>75%</span><span>50%</span><span>25%</span>
                </div>
                <div className={styles.chartBars}>
                  {weekdays.map((item) => (
                    <div className={styles.chartColumn} key={item.day}>
                      <span className={styles.barTooltip}>{item.label}</span>
                      <div className={styles.barTrack}>
                        <span className={styles.bar} style={{ height: `${item.value}%` }} />
                      </div>
                      <small>{item.day}</small>
                      <span className={styles.chartCount}>
                        {item.present + item.absent === 0
                          ? "—"
                          : `${item.present}P · ${item.absent}A`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </article>

            <article className={`${styles.panel} ${styles.gradePanel}`}>
              <div className={styles.panelHeader}>
                <div>
                <h2 id="weekly-assessment">Weekly assessment totals</h2>
                  <p>Recorded attendance to carry into this week&apos;s assessment</p>
                </div>
                <span className={styles.gradeTotal}>
                {recordedDays} <small>{isDemo ? "sample days" : "days recorded"}</small>
                </span>
              </div>
              <div className={styles.weeklyTotals}>
                <div className={styles.weeklyTotalPresent}>
                  <span>Present</span><strong>{weekPresent}</strong>
                </div>
                <div className={styles.weeklyTotalAbsent}>
                  <span>Absent</span><strong>{weekAbsent}</strong>
                </div>
              </div>
              <p className={styles.weeklyTotalNote}>
                {isDemo
                  ? "Example totals only; saved attendance replaces this preview."
                  : "Totals count student-days across the recorded registers."}
              </p>
            </article>
          </section>

          <section className={styles.panel} id="attendance">
            <div className={styles.panelHeader}>
              <div>
                <h2>Daily attendance register</h2>
                <p>{formatSchoolDate(schoolDate)}</p>
                {isDemo && <span className={styles.sampleLabel}>THIS WEEK</span>}
              </div>
              <div className={styles.attendanceControls}>
                <span className={`${styles.registerStatus} ${
                  isDemo
                    ? styles.registerDemo
                    : today?.status === "OPEN"
                      ? styles.registerOpen
                      : styles.registerOffline
                }`}>
                  <span />
                  {isDemo
                    ? "Sample preview"
                    : today?.status === "OPEN"
                      ? `Open · since ${formatSchoolTime(today.openedAt)}`
                      : "Offline"}
                </span>
                {!isDemo && !today ? (
                  <form action={startDailyAttendance}>
                    {[...selectedPresentStudentIds].map((studentId) => (
                      <input
                        key={studentId}
                        type="hidden"
                        name="selectedStudentIds"
                        value={studentId}
                      />
                    ))}
                    <button className={styles.primaryButton} type="submit">Start today&apos;s register</button>
                  </form>
                ) : !isDemo && today?.status === "OPEN" ? (
                  <form action={closeDailyAttendance}>
                    <button
                      className={styles.secondaryButton}
                      type="submit"
                      disabled={students.length > 0 && !today.markedAt}
                    >
                      Close register
                    </button>
                  </form>
                ) : null}
              </div>
            </div>
            {notice && <p className={styles.actionNotice} role="status">{notice}</p>}
            {!isDemo && selectedStudentIds.size > 0 && (
              <p className={styles.actionNotice} role="status">
                {selectedStudentsCanBeMarked
                  ? "Selected students are checked as present. Save attendance to record the changes."
                  : "Today’s register is closed, so selected students cannot be marked present."}
              </p>
            )}
            <p className={styles.registerHelp}>
              {isDemo
                ? "These example students show who is present and absent today. Add your real roster to record attendance."
                : today?.status === "OPEN"
                  ? "Check each student who is present. Save during the day; close the register at dismissal to finalize absences."
                  : today?.status === "CLOSED"
                    ? `Today's register is closed. Its saved records remain in this week's totals through ${schoolWeekEnd}.`
                    : `No register is open today. Start it at arrival; each saved school day adds to this week's totals through ${schoolWeekEnd}.`}
            </p>
            <form action={isDemo ? undefined : saveDailyAttendance}>
              <div className={styles.tableScroll} id="students">
                <table className={styles.studentTable}>
                  <thead>
                    <tr>
                      <th>STUDENT</th>
                      <th>STUDENT ID</th>
                      <th>GRADE</th>
                      <th>ATTENDANCE</th>
                      <th><span className={styles.visuallyHidden}>Present</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayStudents.map((student) => {
                      const selectedForToday =
                        selectedPresentStudentIds.has(student.id);
                      const status = isDemo
                        ? student.sampleStatus
                        : selectedForToday
                          ? "PRESENT"
                          : todayRecords.get(student.id);
                      const statusName =
                        isDemo || today?.markedAt || selectedForToday
                        ? status === "PRESENT" ? "Present" : status === "ABSENT" ? "Absent" : "Not marked"
                        : "Not marked";

                      return (
                        <tr key={student.id}>
                          <td>
                            <div className={styles.studentCell}>
                              <span className={styles.studentAvatar}>
                                {student.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase()}
                              </span>
                              <strong>{student.name}</strong>
                            </div>
                          </td>
                          <td className={styles.mutedCell}>{student.studentNumber}</td>
                          <td className={styles.mutedCell}>{student.grade}</td>
                          <td>
                            <span className={`${styles.status} ${
                              statusName === "Present"
                                ? styles.statusPresent
                                : statusName === "Absent"
                                  ? styles.statusAbsent
                                  : styles.statusNotMarked
                            }`}>
                              <span />{statusName}
                            </span>
                          </td>
                          <td>
                            <label className={styles.attendanceCheckbox}>
                              <input
                                type="checkbox"
                                name="presentStudentIds"
                                value={student.id}
                                defaultChecked={
                                  status === "PRESENT" || selectedForToday
                                }
                                disabled={isDemo || today?.status !== "OPEN"}
                                aria-label={`Mark ${student.name} present`}
                              />
                              <span>Present</span>
                            </label>
                          </td>
                        </tr>
                      );
                    })}
                    {displayStudents.length === 0 && (
                      <tr><td className={styles.emptyRoster} colSpan={5}>Add students to your roster before taking attendance.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className={styles.tableFooter}>
                <span>{students.length} student{students.length === 1 ? "" : "s"} on roster</span>
                {!isDemo && today?.status === "OPEN" && (
                  <button className={styles.primaryButton} type="submit" disabled={students.length === 0}>
                    Save attendance
                  </button>
                )}
              </div>
            </form>
          </section>
            </>
          )}

          <section className={`${styles.panel} ${styles.rosterPanel}`} id="roster">
            <div className={styles.panelHeader}>
              <div>
                <h2>Student roster</h2>
                <p>Add students here so they appear in each daily register.</p>
              </div>
              <span className={styles.gradeTotal}>{students.length} <small>students</small></span>
            </div>
            <form action={addStudent} className={styles.rosterForm}>
              <label>
                <span>Student name</span>
                <input name="name" type="text" maxLength={100} required placeholder="Full name" />
              </label>
              <label>
                <span>Student ID</span>
                <input name="studentNumber" type="text" maxLength={40} required placeholder="School ID" />
              </label>
              <label>
                <span>Grade</span>
                <select name="grade" defaultValue="" required>
                  <option value="" disabled>Select grade</option>
                  {grades.map((grade) => <option key={grade}>{grade}</option>)}
                </select>
              </label>
              <button className={styles.primaryButton} type="submit">Add student</button>
            </form>
          </section>
          <footer className={styles.pageFooter}>
            <span>© Cedar Grove Academy</span>
            <span>Attendance data is managed by authorized school staff.</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
