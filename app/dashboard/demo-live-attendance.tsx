"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "./dashboard.module.css";
import { demoStudents } from "./demo-students";

type Weekday = {
  day: string;
  date: string;
  present: number;
  absent: number;
};

const demoWeek = [
  { present: 17, absent: 3 },
  { present: 18, absent: 2 },
  { present: 16, absent: 4 },
  { present: 19, absent: 1 },
  { present: 17, absent: 3 },
];

export default function DemoLiveAttendance({
  dateLabel,
  schoolDate,
  weekdays,
  selectedStudentIds,
}: {
  dateLabel: string;
  schoolDate: string;
  weekdays: Array<Pick<Weekday, "day" | "date">>;
  selectedStudentIds: string[];
}) {
  const selectedIds = useMemo(
    () => new Set(selectedStudentIds),
    [selectedStudentIds],
  );
  const initialStudents = useMemo(
    () =>
      demoStudents.map((student) =>
        selectedIds.has(student.id)
          ? { ...student, status: "PRESENT" as const }
          : student,
      ),
    [selectedIds],
  );
  const demoArrivals = useMemo(
    () => initialStudents.filter((student) => student.status === "WAITING"),
    [initialStudents],
  );
  const initialPresentCount = initialStudents.filter(
    (student) => student.status === "PRESENT",
  ).length;
  const initialAbsentCount = initialStudents.filter(
    (student) => student.status === "ABSENT",
  ).length;
  const [students, setStudents] = useState(initialStudents);
  const [loginIndex, setLoginIndex] = useState(0);
  const [presentToday, setPresentToday] = useState(initialPresentCount);
  const [latestLogin, setLatestLogin] = useState<string | null>(null);
  const [weekData, setWeekData] = useState<Weekday[]>(() =>
    weekdays.map((weekday, index) => {
      const sampleDay = demoWeek[index];

      return weekday.date === schoolDate
        ? { ...weekday, present: initialPresentCount, absent: initialAbsentCount }
        : { ...weekday, ...sampleDay };
    }),
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const waitingStudent = demoArrivals[loginIndex];
      if (!waitingStudent) {
        setLatestLogin("All sample students have checked in");
        return;
      }

      const checkInTime = new Intl.DateTimeFormat("en", {
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date());

      setStudents((current) =>
        current.map((student) =>
          student.id === waitingStudent.id
            ? { ...student, status: "PRESENT" }
            : student,
        ),
      );
      setPresentToday((current) => current + 1);
      setWeekData((current) =>
        current.map((day) =>
          day.date === schoolDate
            ? { ...day, present: day.present + 1 }
            : day,
        ),
      );
      setLatestLogin(`${waitingStudent.name} checked in at ${checkInTime}`);
      setLoginIndex((current) => current + 1);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [demoArrivals, loginIndex, schoolDate]);

  const absentToday = students.filter(
    (student) => student.status === "ABSENT",
  ).length;
  const presentThisWeek = weekData.reduce((total, day) => total + day.present, 0);
  const absentThisWeek = weekData.reduce((total, day) => total + day.absent, 0);

  const metrics = [
    { label: "Present today", value: presentToday, detail: "Live demo check-ins", tone: "green", icon: "✓" },
    { label: "Absent today", value: absentToday, detail: "Sample absences", tone: "rose", icon: "—" },
    { label: "Present this week", value: presentThisWeek, detail: "Increases with each arrival", tone: "blue", icon: "↗" },
    { label: "Absent this week", value: absentThisWeek, detail: "Sample student-days", tone: "amber", icon: "○" },
  ] as const;

  return (
    <>
      <section className={styles.metricsGrid} aria-label="Sample attendance summary">
        {metrics.map((metric) => (
          <article className={styles.metricCard} key={metric.label}>
            <div className={styles.metricTop}>
              <span>{metric.label}</span>
              <span className={`${styles.metricIcon} ${styles[metric.tone]}`} aria-hidden="true">
                {metric.icon}
              </span>
            </div>
            <strong className={styles.metricValue}>{metric.value}</strong>
            <span className={styles.metricDetail}>{metric.detail}</span>
          </article>
        ))}
      </section>

      <section className={styles.insightsGrid} id="overview" aria-label="Sample weekly attendance">
        <article className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2>Weekly attendance</h2>
              <p>Sample daily attendance rate · this week</p>
            </div>
            <span className={styles.periodButton}>This week</span>
          </div>
          <div className={styles.chart}>
            <div className={styles.chartGrid}>
              <span>100%</span><span>75%</span><span>50%</span><span>25%</span>
            </div>
            <div className={styles.chartBars}>
              {weekData.map((day) => {
                const total = day.present + day.absent;
                const percentage = total === 0 ? 0 : Math.round((day.present / total) * 100);

                return (
                  <div className={styles.chartColumn} key={day.date}>
                    <span className={styles.barTooltip}>
                      {day.present} present · {day.absent} absent
                    </span>
                    <div className={styles.barTrack}>
                      <span className={styles.bar} style={{ height: `${percentage}%` }} />
                    </div>
                    <small>{day.day}{day.date === schoolDate ? " · TODAY" : ""}</small>
                    <span className={styles.chartCount}>
                      {day.present}P · {day.absent}A
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </article>

        <article className={`${styles.panel} ${styles.gradePanel}`} id="weekly-assessment">
          <div className={styles.panelHeader}>
            <div>
              <h2>Weekly assessment totals</h2>
              <p>Live sample totals · not saved</p>
            </div>
            <span className={styles.gradeTotal}>{weekData.length} <small>sample days</small></span>
          </div>
          <div className={styles.weeklyTotals}>
            <div className={styles.weeklyTotalPresent}>
              <span>Present</span><strong>{presentThisWeek}</strong>
            </div>
            <div className={styles.weeklyTotalAbsent}>
              <span>Absent</span><strong>{absentThisWeek}</strong>
            </div>
          </div>
          <p className={styles.weeklyTotalNote}>
            The present total updates as each sample student checks in.
          </p>
        </article>
      </section>

      <section className={styles.panel} id="attendance">
        <div className={styles.panelHeader}>
          <div>
            <h2>Daily attendance register</h2>
            <p>{dateLabel}</p>
            <span className={styles.sampleLabel}>DEMO · NOT SAVED</span>
          </div>
          <span className={`${styles.registerStatus} ${styles.registerDemo}`}>
            <span />LIVE SAMPLE
          </span>
        </div>
        <p className={styles.registerHelp}>
          {selectedStudentIds.length > 0
            ? "Selected sample students are shown as present. This preview does not create database records."
            : "Sample students keep checking in every few seconds. This preview does not create database records."}
        </p>
        <div className={styles.demoLoginFeed} role="status" aria-live="polite">
          <span className={styles.demoLiveDot} />
          {latestLogin
            ? `${latestLogin} · present count updated`
            : "Waiting for the next sample student to check in…"}
        </div>
        <div className={styles.tableScroll} id="students">
          <table className={styles.studentTable}>
            <thead>
              <tr>
                <th>STUDENT</th>
                <th>STUDENT ID</th>
                <th>GRADE</th>
                <th>ATTENDANCE</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => {
                const statusName =
                  student.status === "PRESENT"
                    ? "Present"
                    : student.status === "ABSENT"
                      ? "Absent"
                      : "Waiting";
                const statusStyle =
                  student.status === "PRESENT"
                    ? styles.statusPresent
                    : student.status === "ABSENT"
                      ? styles.statusAbsent
                      : styles.statusWaiting;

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
                      <span className={`${styles.status} ${statusStyle}`}>
                        <span />{statusName}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className={styles.tableFooter}>
          <span>
            {demoStudents.length} sample students · {Math.max(demoArrivals.length - loginIndex, 0)} waiting
          </span>
          <span>Sample check-in every 5 seconds</span>
        </div>
      </section>
    </>
  );
}
