import AuthPage from "../components/auth-page";

export default function SignupPage() {
  return (
    <AuthPage
      mode="signup"
      kicker="NEW TO CEDAR GROVE?"
      title="Create your account"
      description="Set up your student portal access in just a few steps."
    >
      <div className="auth-fields">
        <label className="field">
          <span>Full name</span>
          <input
            type="text"
            name="fullName"
            placeholder="e.g. Jordan Lee"
            autoComplete="name"
            required
          />
        </label>
        <label className="field">
          <span>Student ID</span>
          <input
            type="text"
            name="studentId"
            placeholder="Your school-issued ID"
            autoComplete="off"
            required
          />
        </label>
        <label className="field">
          <span>School email</span>
          <input
            type="email"
            name="email"
            placeholder="you@cedargrove.edu"
            autoComplete="email"
            required
          />
        </label>
        <label className="field">
          <span>Grade</span>
          <select name="grade" defaultValue="" required>
            <option value="" disabled>Select your grade</option>
            <option>Grade 9</option>
            <option>Grade 10</option>
            <option>Grade 11</option>
            <option>Grade 12</option>
          </select>
        </label>
        <label className="field field-full">
          <span>Create password</span>
          <input
            type="password"
            name="password"
            placeholder="At least 8 characters"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>
        <label className="terms-check">
          <input type="checkbox" required />
          <span>
            I confirm these details are mine and agree to the school portal
            terms.
          </span>
        </label>
        <button className="submit-button" type="button">
          Create student account
          <span aria-hidden="true">↗</span>
        </button>
        <p className="form-disclaimer">
          Your school will verify your student details before access is
          activated.
        </p>
      </div>
    </AuthPage>
  );
}
