export type SessionAccount = { banned_at: Date | null } | null;

/**
 * A session is only good while its account still exists and is not banned.
 * Deleting or banning an account therefore ends its live sessions on the very
 * next request instead of when the cookie would have expired.
 */
export function sessionIsStillValid(account: SessionAccount): boolean {
  return Boolean(account && !account.banned_at);
}
