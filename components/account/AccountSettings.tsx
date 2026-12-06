"use client";

import { useActionState } from "react";
import { AtSign, KeyRound, Trash2, UserRound } from "lucide-react";
import {
  changeEmail,
  changePassword,
  deleteAccount,
  updateAccountName,
  type AccountFormState,
} from "@/lib/account-actions";

const initialState: AccountFormState = { message: null, errors: {} };

function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  return (
    <div id={id} aria-live="polite" aria-atomic="true">
      {errors?.map((error) => (
        <p className="settings__error" key={error}>
          {error}
        </p>
      ))}
    </div>
  );
}

function FormMessage({ state }: { state: AccountFormState }) {
  if (!state?.message) return null;
  return (
    <p
      className={`settings__message${state.ok ? " is-ok" : " is-bad"}`}
      role="status"
    >
      {state.message}
    </p>
  );
}

export default function AccountSettings({
  name,
  email,
  hasPassword,
}: {
  name: string;
  email: string;
  hasPassword: boolean;
}) {
  const [nameState, nameAction, namePending] = useActionState(updateAccountName, initialState);
  const [passwordState, passwordAction, passwordPending] = useActionState(
    changePassword,
    initialState,
  );
  const [emailState, emailAction, emailPending] = useActionState(changeEmail, initialState);
  const [deleteState, deleteAction, deletePending] = useActionState(deleteAccount, initialState);

  return (
    <div className="settings__grid">
      <section className="settings-card">
        <header className="settings-card__head">
          <span className="settings-card__icon" aria-hidden>
            <UserRound className="h-4 w-4" />
          </span>
          <div>
            <h2>Your name</h2>
            <p>This is the name other people see on your listings and messages.</p>
          </div>
        </header>
        <form className="settings-form" action={nameAction} noValidate>
          <label htmlFor="settings-name">Display name</label>
          <input
            id="settings-name"
            name="name"
            type="text"
            autoComplete="name"
            defaultValue={name}
            aria-describedby="settings-name-error"
          />
          <FieldError id="settings-name-error" errors={nameState?.errors?.name} />
          <FormMessage state={nameState} />
          <button type="submit" className="settings__submit" disabled={namePending}>
            {namePending ? "Saving…" : "Save name"}
          </button>
        </form>
      </section>

      <section className="settings-card">
        <header className="settings-card__head">
          <span className="settings-card__icon" aria-hidden>
            <KeyRound className="h-4 w-4" />
          </span>
          <div>
            <h2>Password</h2>
            <p>Use at least 6 characters. You will keep using your email to sign in.</p>
          </div>
        </header>
        <form className="settings-form" action={passwordAction} noValidate>
          <label htmlFor="settings-current-password">Current password</label>
          <input
            id="settings-current-password"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            aria-describedby="settings-current-password-error"
          />
          <FieldError
            id="settings-current-password-error"
            errors={passwordState?.errors?.currentPassword}
          />

          <label htmlFor="settings-new-password">New password</label>
          <input
            id="settings-new-password"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            aria-describedby="settings-new-password-error"
          />
          <FieldError id="settings-new-password-error" errors={passwordState?.errors?.newPassword} />

          <label htmlFor="settings-confirm-password">Repeat new password</label>
          <input
            id="settings-confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            aria-describedby="settings-confirm-password-error"
          />
          <FieldError
            id="settings-confirm-password-error"
            errors={passwordState?.errors?.confirmPassword}
          />
          <FormMessage state={passwordState} />
          <button type="submit" className="settings__submit" disabled={passwordPending || !hasPassword}>
            {passwordPending ? "Saving…" : "Change password"}
          </button>
          {!hasPassword ? (
            <p className="settings__hint">
              This account signs in with Google, so there is no password to change.
            </p>
          ) : null}
        </form>
      </section>

      <section className="settings-card">
        <header className="settings-card__head">
          <span className="settings-card__icon" aria-hidden>
            <AtSign className="h-4 w-4" />
          </span>
          <div>
            <h2>Email</h2>
            <p>
              Current: <strong>{email}</strong>. Changing it sends a verification link to the new
              address.
            </p>
          </div>
        </header>
        <form className="settings-form" action={emailAction} noValidate>
          <label htmlFor="settings-email">New email</label>
          <input
            id="settings-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-describedby="settings-email-error"
          />
          <FieldError id="settings-email-error" errors={emailState?.errors?.email} />

          <label htmlFor="settings-email-password">Your password</label>
          <input
            id="settings-email-password"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            aria-describedby="settings-email-password-error"
          />
          <FieldError
            id="settings-email-password-error"
            errors={emailState?.errors?.currentPassword}
          />
          <FormMessage state={emailState} />
          <button type="submit" className="settings__submit" disabled={emailPending || !hasPassword}>
            {emailPending ? "Saving…" : "Change email"}
          </button>
        </form>
      </section>

      <section className="settings-card settings-card--danger">
        <header className="settings-card__head">
          <span className="settings-card__icon is-danger" aria-hidden>
            <Trash2 className="h-4 w-4" />
          </span>
          <div>
            <h2>Delete account</h2>
            <p>
              This removes your account, your listings and your requests. It cannot be undone.
            </p>
          </div>
        </header>
        <form className="settings-form" action={deleteAction} noValidate>
          {hasPassword ? (
            <>
              <label htmlFor="settings-delete-password">Your password</label>
              <input
                id="settings-delete-password"
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                aria-describedby="settings-delete-password-error"
              />
              <FieldError
                id="settings-delete-password-error"
                errors={deleteState?.errors?.currentPassword}
              />
            </>
          ) : null}

          <label htmlFor="settings-delete-confirm">Type DELETE to confirm</label>
          <input
            id="settings-delete-confirm"
            name="confirmText"
            type="text"
            autoComplete="off"
            aria-describedby="settings-delete-confirm-error"
          />
          <FieldError id="settings-delete-confirm-error" errors={deleteState?.errors?.confirmText} />
          <FormMessage state={deleteState} />
          <button type="submit" className="settings__submit is-danger" disabled={deletePending}>
            {deletePending ? "Deleting…" : "Delete my account"}
          </button>
        </form>
      </section>
    </div>
  );
}
