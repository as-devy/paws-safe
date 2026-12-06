import "server-only";

/**
 * Whether a new account has to confirm its email before it can use the app.
 *
 * Set REQUIRE_EMAIL_VERIFICATION=false to turn confirmation off: signups are
 * usable immediately, no confirmation email is sent, and the email change flow
 * does not lock the account behind a link.
 */
export function isEmailVerificationRequired() {
  return process.env.REQUIRE_EMAIL_VERIFICATION !== "false";
}
