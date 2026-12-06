"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Mail } from "lucide-react";
import {
  requestPasswordResetAction,
  type ForgotPasswordState,
} from "@/lib/password-reset-actions";

const initialState: ForgotPasswordState = { message: null, errors: {} };

export default function ForgotPasswordForm() {
  const [state, formAction] = useActionState(
    requestPasswordResetAction,
    initialState,
  );
  const errors = state?.errors;
  const message = state?.message;

  if (state?.sent) {
    return (
      <div className="auth-form">
        <div className="auth-form__head">
          <p className="auth-form__kicker">Check your inbox</p>
          <h2>If that email has an account, the link is on its way</h2>
          <p>
            The link works once and expires in 60 minutes. Nothing arrives? Check
            the spelling, look in spam, or request another link.
          </p>
        </div>
        <p className="auth-switch">
          <Link href="/login">Back to log in</Link>
        </p>
      </div>
    );
  }

  return (
    <form className="auth-form" action={formAction} noValidate>
      <div className="auth-form__head">
        <p className="auth-form__kicker">Password help</p>
        <h2>Reset your password</h2>
        <p>We will email you a one-time link to choose a new password.</p>
      </div>

      <div className="auth-field">
        <label htmlFor="forgot-email">
          <span className="auth-field__icon">
            <Mail className="h-3.5 w-3.5" />
          </span>
          Email <b>*</b>
        </label>
        <input
          id="forgot-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          aria-describedby="forgot-email-error"
          defaultValue={state?.values?.email ?? ""}
        />
        <div id="forgot-email-error" aria-live="polite" aria-atomic="true">
          {errors?.email?.map((error) => (
            <p className="mt-2 text-sm text-red-500" key={error}>
              {error}
            </p>
          ))}
        </div>
      </div>

      {message && (
        <p className="mt-2 text-sm text-red-500" role="alert">
          {message}
        </p>
      )}

      <button type="submit" className="auth-submit">
        Send reset link
      </button>

      <p className="auth-switch">
        Remembered it? <Link href="/login">Back to log in</Link>
      </p>
    </form>
  );
}
