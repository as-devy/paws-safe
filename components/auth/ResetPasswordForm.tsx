"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import {
  resetPasswordAction,
  type ResetPasswordState,
} from "@/lib/password-reset-actions";

const initialState: ResetPasswordState = { message: null, errors: {} };

export default function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction] = useActionState(
    resetPasswordAction,
    initialState,
  );
  const [showPassword, setShowPassword] = useState(false);
  const errors = state?.errors;
  const message = state?.message;

  if (!token) {
    return (
      <div className="auth-form">
        <div className="auth-form__head">
          <p className="auth-form__kicker">Link problem</p>
          <h2>This reset link is incomplete</h2>
          <p>Open the link from your email again, or request a new one.</p>
        </div>
        <p className="auth-switch">
          <Link href="/forgot-password">Request a new link</Link>
        </p>
      </div>
    );
  }

  return (
    <form className="auth-form" action={formAction} noValidate>
      <input type="hidden" name="token" value={token} />
      <div className="auth-form__head">
        <p className="auth-form__kicker">Almost there</p>
        <h2>Set a new password</h2>
        <p>At least 6 characters. You will log in with it from now on.</p>
      </div>

      <div className="auth-field">
        <label htmlFor="reset-password">
          <span className="auth-field__icon">
            <Lock className="h-3.5 w-3.5" />
          </span>
          New password <b>*</b>
        </label>
        <div className="auth-password">
          <input
            id="reset-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="At least 6 characters"
            aria-describedby="reset-password-error"
          />
          <button
            type="button"
            className="auth-password__toggle"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
        <div id="reset-password-error" aria-live="polite" aria-atomic="true">
          {errors?.password?.map((error) => (
            <p className="mt-2 text-sm text-red-500" key={error}>
              {error}
            </p>
          ))}
        </div>
      </div>

      <div className="auth-field">
        <label htmlFor="reset-confirm">
          <span className="auth-field__icon">
            <Lock className="h-3.5 w-3.5" />
          </span>
          Confirm password <b>*</b>
        </label>
        <input
          id="reset-confirm"
          name="confirmPassword"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          placeholder="Type it again"
          aria-describedby="reset-confirm-error"
        />
        <div id="reset-confirm-error" aria-live="polite" aria-atomic="true">
          {errors?.confirmPassword?.map((error) => (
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
        Save new password
      </button>

      <p className="auth-switch">
        Need a fresh link? <Link href="/forgot-password">Request another</Link>
      </p>
    </form>
  );
}
