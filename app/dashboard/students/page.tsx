import Link from "next/link";
import { redirect } from "next/navigation";
import { logout } from "../../actions/auth";
import { getCurrentSession } from "../../lib/auth/session";
import { getPrisma } from "../../lib/prisma";
import styles from "../dashboard.module.css";
import AddStudentDialog from "./add-student-dialog";
import { demoStudents } from "../demo-students";
import { mergeStudentRoster } from "../student-roster";

const studentNotices: Record<string, string> = {
  "invalid-student": "Enter a valid student name, student ID, and class.",
  "duplicate-student": "That student ID is already in this roster.",
  "student-added": "Student added to the roster.",
};

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{
    notice?: string | string[];
    dialogResult?: string | string[];
  }>;
}) {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/login");
  }

  const [savedStudents, params] = await Promise.all([
    getPrisma().student.findMany({
      where: { userId: session.userId },
      select: {
        id: true,
        name: true,
        studentNumber: true,
        grade: true,
      },
    }),
    searchParams,
  ]);
  const students = mergeStudentRoster(savedStudents, demoStudents);
  const demoStudentCount = students.filter((student) => student.isDemo).length;
  students.sort(
    (first, second) =>
      first.grade.localeCompare(second.grade, "en", { numeric: true }) ||
      first.name.localeCompare(second.name, "en"),
  );
  const classCount = new Set(students.map((student) => student.grade)).size;
  const noticeCode =
    typeof params.notice === "string" ? params.notice : undefined;
  const notice = noticeCode ? studentNotices[noticeCode] : undefined;
  const dialogKey =
    typeof params.dialogResult === "string"
      ? params.dialogResult
      : noticeCode ?? "initial";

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
          <Link className={styles.navLink} href="/dashboard" aria-label="Overview">
            <svg className={styles.icon} width={19} height={19} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
            </svg>
            <span>Overview</span>
          </Link>
          <Link className={styles.navLink} href="/dashboard/attendance" aria-label="Attendance">
            <svg className={styles.icon} width={19} height={19} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3.5" y="5" width="17" height="16" rx="2.5" />
              <path d="M7.5 3.5v3M16.5 3.5v3M3.5 9.5h17M8 14l2.2 2.2 5-5" />
            </svg>
            <span>Attendance</span>
          </Link>
          <Link className={`${styles.navLink} ${styles.activeNav}`} href="/dashboard/students" aria-current="page" aria-label="Students">
            <svg className={styles.icon} width={19} height={19} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M16 20v-1.6a3.4 3.4 0 0 0-3.4-3.4H7.4A3.4 3.4 0 0 0 4 18.4V20" />
              <circle cx="10" cy="7.5" r="3.5" />
              <path d="M16 4.2a3.5 3.5 0 0 1 0 6.7M20 20v-1.6a3.4 3.4 0 0 0-2.6-3.3" />
            </svg>
            <span>Students</span>
          </Link>
          <Link className={styles.navLink} href="/dashboard/attendance/report" aria-label="Reports">
            <svg className={styles.icon} width={19} height={19} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
            </svg>
            <span>Reports</span>
          </Link>
        </nav>

        <div className={styles.sidebarBottom}>
          <div className={styles.helpCard}>
            <span className={styles.helpIcon}>?</span>
            <span><strong>Need a hand?</strong><small>Visit the help center</small></span>
          </div>
          <div className={styles.sidebarUser}>
            <span className={styles.userAvatar}>DM</span>
            <span className={styles.userInfo}><strong>Dana Miller</strong><small>Administrator</small></span>
          </div>
        </div>
      </aside>

      <div className={styles.workspace}>
        <header className={styles.topbar}>
          <div className={styles.topbarTitle}>
            <span className={styles.topbarEyebrow}>CEDAR GROVE ACADEMY</span>
            <strong>Student directory</strong>
          </div>
          <div className={styles.topbarActions}>
            <Link className={styles.signOutButton} href="/dashboard">Back to dashboard</Link>
            <form action={logout}>
              <button type="submit" className={styles.signOutButton}>Sign out</button>
            </form>
          </div>
        </header>

        <main className={styles.mainContent}>
          <div className={styles.pageHeading}>
            <div>
              <div className={styles.breadcrumb}>Campus <span>/</span> Students</div>
              <h1>Student directory</h1>
              <p>Every student on your roster and the class they are assigned to.</p>
            </div>
            <AddStudentDialog
              key={dialogKey}
              initiallyOpen={
                noticeCode === "invalid-student" ||
                noticeCode === "duplicate-student"
              }
            />
          </div>

          {notice && <p className={styles.actionNotice} role="status">{notice}</p>}

          <section className={styles.panel} aria-label="All students">
            <div className={styles.panelHeader}>
              <div>
                <h2>All students</h2>
                <p>
                  {savedStudents.length} saved students · {demoStudentCount} demo
                  examples; demo students are not saved
                </p>
              </div>
              <span className={styles.gradeTotal}>
                {students.length} <small>students · {classCount} classes</small>
              </span>
            </div>
            <div className={styles.tableScroll}>
              <table className={styles.studentTable}>
                <thead>
                  <tr>
                    <th>STUDENT</th>
                    <th>STUDENT ID</th>
                    <th>CLASS</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student.id}>
                      <td>
                        <div className={styles.studentCell}>
                          <span className={styles.studentAvatar}>{initials(student.name)}</span>
                          <strong>{student.name}</strong>
                          {student.isDemo && (
                            <span className={styles.sampleLabel}>DEMO</span>
                          )}
                        </div>
                      </td>
                      <td className={styles.mutedCell}>{student.studentNumber}</td>
                      <td className={styles.mutedCell}>{student.grade}</td>
                    </tr>
                  ))}
                  {students.length === 0 && (
                    <tr>
                      <td className={styles.emptyRoster} colSpan={3}>
                        There are no students on your roster yet. Add a student to get started.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <footer className={styles.pageFooter}>
            <span>© Cedar Grove Academy</span>
            <span>Student records are visible to authorized school staff.</span>
          </footer>
        </main>
      </div>
    </div>
  );
}