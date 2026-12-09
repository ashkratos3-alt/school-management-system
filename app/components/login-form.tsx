"use client";

import { useActionState } from "react";
import { login } from "../actions/auth";

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(login, undefined);

  return (
    <form action={formAction} className="auth-fields">
      <label className="field">
        <span>Management email</span>
        <input
          type="email"
          name="identity"
          placeholder="Enter your management email"
          autoComplete="username"
          required
        />
      </label>
      <label className="field">
        <span>Password</span>
        <input
          type="password"
          name="password"
          placeholder="Enter your password"
          autoComplete="current-password"
          required
        />
      </label>
      <div className="form-options">
        <label className="remember-check">
          <input type="checkbox" name="remember" />
          <span>Remember me</span>
        </label>
        <span className="password-help">Need help? Contact your school office.</span>
      </div>
      <button className="submit-button" type="submit" disabled={pending}>
        {pending ? "Signing in..." : "Sign in to your portal"}
        <span aria-hidden="true">↗</span>
      </button>
      {state?.error ? (
        <p className="form-disclaimer" role="alert">{state.error}</p>
      ) : (
        <p className="form-disclaimer">
          Sign in with an authorized management account.
        </p>
      )}
    </form>
  );
}
