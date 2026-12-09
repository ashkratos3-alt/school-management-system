"use client";

import { useEffect, useRef, useState } from "react";
import { addStudent } from "../../actions/attendance";
import styles from "../dashboard.module.css";

const grades = ["Grade 9", "Grade 10", "Grade 11", "Grade 12"];

export default function AddStudentDialog({
  initiallyOpen = false,
}: {
  initiallyOpen?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(initiallyOpen);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (isOpen && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLInputElement>("[name='name']")?.focus();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  function closeDialog() {
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
  }

  return (
    <div id="add-student">
      <button
        className={styles.exportButton}
        type="button"
        aria-label="Add student"
        aria-haspopup="dialog"
        aria-controls="add-student-dialog"
        onClick={() => setIsOpen(true)}
      >
        <svg
          className={styles.icon}
          width={15}
          height={15}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
        <span>Add student</span>
      </button>

      <dialog
        ref={dialogRef}
        className={styles.studentDialog}
        id="add-student-dialog"
        aria-labelledby="add-student-dialog-title"
        onClose={() => setIsOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            closeDialog();
          }
        }}
      >
        <div className={styles.studentDialogHeader}>
          <div className={styles.studentDialogTitle}>
            <span className={styles.studentDialogIcon} aria-hidden="true">
              +
            </span>
            <div>
              <span className={styles.studentDialogEyebrow}>STUDENT ROSTER</span>
              <h2 id="add-student-dialog-title">Add a student</h2>
              <p>Enter the student&apos;s details to add them to your roster.</p>
            </div>
          </div>
          <button
            className={styles.studentDialogClose}
            type="button"
            onClick={closeDialog}
            aria-label="Close add student dialog"
          >
            Close
          </button>
        </div>

        <form action={addStudent} className={styles.studentDialogForm}>
          <input type="hidden" name="returnTo" value="students-dialog" />
          <label className={styles.studentDialogNameField}>
            <span>Student name</span>
            <input
              name="name"
              type="text"
              maxLength={100}
              required
              autoComplete="name"
              placeholder="e.g. Alex Johnson"
            />
          </label>
          <label>
            <span>Student ID</span>
            <input
              name="studentNumber"
              type="text"
              maxLength={40}
              required
              placeholder="e.g. STU-1042"
            />
          </label>
          <label>
            <span>Class</span>
            <select name="grade" defaultValue="" required>
              <option value="" disabled>
                Select a class
              </option>
              {grades.map((grade) => (
                <option key={grade} value={grade}>
                  {grade}
                </option>
              ))}
            </select>
          </label>
          <div className={styles.studentDialogActions}>
            <button
              className={styles.secondaryButton}
              type="button"
              onClick={closeDialog}
            >
              Cancel
            </button>
            <button className={styles.primaryButton} type="submit">
              Save student
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
