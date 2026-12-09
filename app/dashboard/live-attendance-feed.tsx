"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./dashboard.module.css";

export default function LiveAttendanceFeed({
  dateLabel,
  registerStatus,
}: {
  dateLabel: string;
  registerStatus: "OPEN" | "CLOSED" | "OFFLINE";
}) {
  const router = useRouter();
  const [lastUpdate, setLastUpdate] = useState("Waiting for attendance updates");

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLastUpdate(
        `Checked for updates at ${new Intl.DateTimeFormat("en", {
          hour: "numeric",
          minute: "2-digit",
          second: "2-digit",
        }).format(new Date())}`,
      );
      router.refresh();
    }, 15_000);

    return () => window.clearInterval(timer);
  }, [router]);

  return (
    <div className={styles.liveFeed} role="status" aria-live="polite">
      <span className={styles.liveDot} />
      <span>
        <strong>Live attendance · {dateLabel}</strong>
        <small>
          {registerStatus === "OPEN"
            ? `Register open · ${lastUpdate}`
            : registerStatus === "CLOSED"
              ? `Register closed · ${lastUpdate}`
              : `Register offline · ${lastUpdate}`}
        </small>
      </span>
    </div>
  );
}
