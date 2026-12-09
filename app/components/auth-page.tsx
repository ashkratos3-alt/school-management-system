import Link from "next/link";
import type { ReactNode } from "react";

type AuthPageProps = {
  mode: "login" | "signup";
  kicker: string;
  title: string;
  description: string;
  children: ReactNode;
};

function SchoolMark() {
  return (
    <span className="school-mark" aria-hidden="true">
      <svg viewBox="0 0 32 32" fill="none">
        <path
          d="M5 14.2 16 6l11 8.2v12.3H5V14.2Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M12 26.5v-8h8v8M10 14h.01M16 14h.01M22 14h.01"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function AuthPage({ mode, kicker, title, description, children }: AuthPageProps) {
  const isSignup = mode === "signup";

  return (
    <main className="auth-shell">
      <section className="auth-story" aria-label="About Cedar Grove Academy">
        <header className="school-brand">
          <SchoolMark />
          <span>
            <strong>Cedar Grove</strong>
            <small>ACADEMY</small>
          </span>
        </header>

        <div className="story-content">
          <span className="eyebrow">
            <span className="eyebrow-dot" />
            YOUR SCHOOL, IN SYNC
          </span>
          <h1>
            Every school day,
            <br />
            <span>connected.</span>
          </h1>
          <p>
            One welcoming place for students to access their school portal and
            stay in the loop.
          </p>

          <div className="attendance-card">
            <div className="attendance-card-heading">
              <span className="attendance-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path
                    d="M7.5 3.75v3M16.5 3.75v3M4.5 9h15M6 5.25h12A1.5 1.5 0 0 1 19.5 6.75v12A1.5 1.5 0 0 1 18 20.25H6a1.5 1.5 0 0 1-1.5-1.5v-12A1.5 1.5 0 0 1 6 5.25Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="m9 14 2 2 4-4"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="attendance-card-title">
                <strong>Attendance, made clear</strong>
                <small>A simple, staff-confirmed process</small>
              </span>
              <span className="staff-badge">STAFF-VERIFIED</span>
            </div>

            <div className="attendance-steps">
              <div className="attendance-step">
                <span className="step-number">01</span>
                <span>
                  <strong>School staff record arrival</strong>
                  <small>Your school confirms attendance.</small>
                </span>
              </div>
              <div className="attendance-step">
                <span className="step-number">02</span>
                <span>
                  <strong>Status is kept up to date</strong>
                  <small>No GPS or continuous location tracking.</small>
                </span>
              </div>
            </div>
          </div>
        </div>

        <footer className="story-footer">
          <span className="footer-sparkle" aria-hidden="true">✳</span>
          <span>Here for every step of the school day.</span>
          <span className="footer-campus">CEDAR GROVE · STUDENT PORTAL</span>
        </footer>
        <span className="story-orb story-orb-one" aria-hidden="true" />
        <span className="story-orb story-orb-two" aria-hidden="true" />
      </section>

      <section className="auth-panel" aria-label={isSignup ? "Create student account" : "Student sign in"}>
        <div className="auth-panel-top">
          <div className="mobile-brand">
            <SchoolMark />
            <span><strong>Cedar Grove</strong><small>ACADEMY</small></span>
          </div>

          <nav className="auth-switch" aria-label="Account">
            <Link href="/login" aria-current={!isSignup ? "page" : undefined}>
              Sign in
            </Link>
            <Link href="/signup" aria-current={isSignup ? "page" : undefined}>
              Create account
            </Link>
          </nav>
        </div>

        <div className="auth-form-wrap">
          <div className="form-heading">
            <span className="form-kicker">{kicker}</span>
            <h2>{title}</h2>
            <p>{description}</p>
          </div>

          <div className="staff-note" role="note">
            <span className="note-icon" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="none">
                <path
                  d="M10 2.5 3.5 5v4.4c0 3.9 2.7 6.8 6.5 8.1 3.8-1.3 6.5-4.2 6.5-8.1V5L10 2.5Z"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                <path
                  d="m7.5 9.8 1.7 1.7 3.4-3.6"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span>
              <strong>Attendance is confirmed by school staff.</strong>
              <small>Your account does not track your location.</small>
            </span>
          </div>

          {children}

          <div className="form-divider"><span>YOUR SCHOOL, YOUR COMMUNITY</span></div>
          <p className="privacy-footnote">
            <span aria-hidden="true">✦</span> Student information is for your
            school community only.
          </p>
        </div>
      </section>
    </main>
  );
}

export default AuthPage;
