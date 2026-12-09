"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  saveDailyAttendance,
  startDailyAttendance,
} from "../../actions/attendance";
import styles from "../dashboard.module.css";

type AttendanceStudent = {
  id: string;
  name: string;
  studentNumber: string;
  grade: string;
  isDemo: boolean;
  previousAttendance: (number | null)[];
};

type AttendanceWeek = {
  label: string;
};

type RegisterStatus = "OPEN" | "CLOSED" | null;

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function AttendanceRoster({
  students,
  weeks,
  savedStudentCount,
  demoStudentCount,
  registerStatus,
  presentStudentIds,
  notice,
}: {
  students: AttendanceStudent[];
  weeks: AttendanceWeek[];
  savedStudentCount: number;
  demoStudentCount: number;
  registerStatus: RegisterStatus;
  presentStudentIds: string[];
  notice?: string;
}) {
  const router = useRouter();
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [selectedPresentIds, setSelectedPresentIds] = useState(
    () => new Set(presentStudentIds),
  );
  const [searchTerm, setSearchTerm] = useState("");
  const selectedStudent = students.find(
    (student) => student.id === selectedStudentId,
  );
  const savedStudents = students.filter((student) => !student.isDemo);
  const visibleStudents = students.filter((student) => {
    const search = searchTerm.trim().toLocaleLowerCase();
    return (
      !search ||
      student.name.toLocaleLowerCase().includes(search) ||
      student.studentNumber.toLocaleLowerCase().includes(search) ||
      student.grade.toLocaleLowerCase().includes(search)
    );
  });

  function togglePresent(studentId: string) {
    setSelectedPresentIds((current) => {
      const next = new Set(current);
      if (next.has(studentId)) {
        next.delete(studentId);
      } else {
        next.add(studentId);
      }
      return next;
    });
  }

  return (
    <section
      className={styles.panel}
      id="daily-register"
      aria-label="Student attendance list"
    >
      <div className={styles.panelHeader}>
        <div>
          <h2>Students</h2>
          <p>
            {savedStudentCount} saved students · {demoStudentCount} demo
            students · Present days per week; — means no register was recorded
          </p>
        </div>
        <div className={styles.attendanceRosterActions}>
          <span className={styles.sampleLabel}>DEMO ROWS · NOT SAVED</span>
          <span className={styles.attendanceSelectionCount} aria-live="polite">
            {selectedStudent
              ? `${selectedStudent.name} selected`
              : "Select one student"}
          </span>
          <button
            className={styles.primaryButton}
            type="button"
            disabled={!selectedStudent}
            onClick={() => {
              if (!selectedStudent) {
                return;
              }

              router.push(
                `/dashboard/attendance/${encodeURIComponent(selectedStudent.id)}`,
              );
            }}
          >
            Check attendance
          </button>
          {registerStatus === null && savedStudentCount > 0 && (
            <form action={startDailyAttendance}>
              <input type="hidden" name="returnTo" value="attendance" />
              <button className={styles.secondaryButton} type="submit">
                Start today&apos;s register
              </button>
            </form>
          )}
        </div>
      </div>

      {notice && (
        <p className={styles.actionNotice} role="status">
          {notice}
        </p>
      )}
      {registerStatus === "OPEN" && (
        <p className={styles.registerHelp}>
          Today&apos;s register is open. Check each saved student who is present;
          unchecked students will be marked absent when you save.
        </p>
      )}
      {registerStatus === "CLOSED" && (
        <p className={styles.registerHelp}>
          Today&apos;s register is closed. Attendance can no longer be changed.
        </p>
      )}
      {registerStatus === null && savedStudentCount === 0 && (
        <p className={styles.registerHelp}>
          Add saved students before starting a register. Demo rows are for
          preview only and cannot be recorded.
        </p>
      )}

      <div className={styles.attendanceSearch}>
        <label className={styles.visuallyHidden} htmlFor="attendance-search">
          Search students
        </label>
        <input
          id="attendance-search"
          type="search"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Search by name, student ID, or class"
        />
      </div>

      <form action={saveDailyAttendance}>
        <input type="hidden" name="returnTo" value="attendance" />
        {savedStudents
          .filter((student) => selectedPresentIds.has(student.id))
          .map((student) => (
            <input
              key={student.id}
              type="hidden"
              name="presentStudentIds"
              value={student.id}
            />
          ))}
        <div className={styles.tableScroll}>
          <table className={styles.studentTable}>
            <thead>
              <tr>
                <th>STUDENT</th>
                <th>STUDENT ID</th>
                <th>CLASS</th>
                {weeks.map((week) => (
                  <th
                    className={styles.attendanceWeekHeading}
                    key={week.label}
                  >
                    {week.label}
                  </th>
                ))}
                <th>ATTENDANCE</th>
                <th className={styles.attendanceSelectHeading}>PROFILE</th>
              </tr>
            </thead>
            <tbody>
              {visibleStudents.map((student) => {
                const isPresent = selectedPresentIds.has(student.id);
                return (
                  <tr key={student.id}>
                    <td>
                      <span className={styles.attendanceStudentLink}>
                        <span className={styles.studentAvatar}>
                          {initials(student.name)}
                        </span>
                        <strong>{student.name}</strong>
                        {student.isDemo && (
                          <span className={styles.sampleLabel}>DEMO</span>
                        )}
                      </span>
                    </td>
                    <td>
                      <span className={styles.attendanceStudentLink}>
                        {student.studentNumber}
                      </span>
                    </td>
                    <td>
                      <span className={styles.attendanceStudentLink}>
                        {student.grade}
                      </span>
                    </td>
                    {student.previousAttendance.map((count, index) => (
                      <td
                        className={styles.attendanceWeekCount}
                        key={`${student.id}-${weeks[index].label}`}
                        aria-label={
                          count === null
                            ? `${weeks[index].label}: no recorded attendance days`
                            : `${weeks[index].label}: attended ${count} times`
                        }
                      >
                        {count ?? "—"}
                      </td>
                    ))}
                    <td>
                      {student.isDemo ? (
                        <span className={styles.sampleLabel}>SAMPLE ONLY</span>
                      ) : (
                        <label className={styles.attendanceCheckbox}>
                          <input
                            type="checkbox"
                            checked={isPresent}
                            disabled={registerStatus !== "OPEN"}
                            onChange={() => togglePresent(student.id)}
                            aria-label={`Mark ${student.name} present`}
                          />
                          {isPresent ? "Present" : "Absent"}
                        </label>
                      )}
                    </td>
                    <td>
                      <input
                        className={styles.attendanceSelectCheckbox}
                        type="checkbox"
                        checked={selectedStudentId === student.id}
                        onChange={() =>
                          setSelectedStudentId((current) =>
                            current === student.id ? null : student.id,
                          )
                        }
                        aria-label={`Select ${student.name} to check attendance`}
                      />
                    </td>
                  </tr>
                );
              })}
              {visibleStudents.length === 0 && (
                <tr>
                  <td
                    className={styles.emptyRoster}
                    colSpan={5 + weeks.length}
                  >
                    {students.length === 0
                      ? "No students are available to view."
                      : `No students match "${searchTerm}".`}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {registerStatus === "OPEN" && savedStudentCount > 0 && (
          <div className={styles.tableFooter}>
            <span>
              {selectedPresentIds.size} marked present · unchecked students will
              be saved as absent
            </span>
            <button className={styles.primaryButton} type="submit">
              Save attendance
            </button>
          </div>
        )}
      </form>
      <p className={styles.registerHelp}>
        Select one student&apos;s profile checkbox, then click Check attendance
        to open their profile. You can mark multiple saved students present
        while the register is open.
      </p>
    </section>
  );
}
