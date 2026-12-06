import "server-only";

import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mailer";
import { getSiteUrl } from "@/lib/supabase";

/** How long a reset link stays usable. */
export const RESET_TOKEN_TTL_MINUTES = 60;

/** Reset tokens are stored as a SHA-256 hash so a database leak cannot be replayed. */
export function hashResetToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function newResetToken() {
  return randomBytes(32).toString("base64url");
}

export function resetPasswordUrl(token: string) {
  return `${getSiteUrl()}/reset-password?token=${encodeURIComponent(token)}`;
}

/**
 * Creates a reset token for the address and emails the link.
 * Always reports success for an unknown address so the form cannot be used to
 * find out which emails have accounts.
 */
export async function requestPasswordReset(
  email: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const normalized = email.trim().toLowerCase();
  const user = await prisma.users.findFirst({
    where: { email: { equals: normalized, mode: "insensitive" } },
    select: { id: true, email: true },
  });

  if (!user?.email) return { ok: true };

  const token = newResetToken();
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60_000);

  // A new request retires every earlier unused link for this account.
  await prisma.password_reset_tokens.updateMany({
    where: { user_id: user.id, used_at: null },
    data: { used_at: new Date() },
  });
  await prisma.password_reset_tokens.create({
    data: {
      user_id: user.id,
      token_hash: hashResetToken(token),
      expires_at: expiresAt,
    },
  });

  const link = resetPasswordUrl(token);
  const sent = await sendMail({
    to: user.email,
    subject: "Reset your Paws Safe password",
    text: [
      "Someone asked to reset the password for this Paws Safe account.",
      "",
      `Open this link to choose a new password: ${link}`,
      "",
      `The link works once and expires in ${RESET_TOKEN_TTL_MINUTES} minutes.`,
      "If this was not you, you can ignore this email; your password has not changed.",
    ].join("\n"),
  });

  if (!sent.ok) {
    return {
      ok: false,
      message: "We could not send the reset email. Please try again in a moment.",
    };
  }
  return { ok: true };
}

export type ResetTokenCheck =
  | { valid: true; userId: string; tokenId: bigint }
  | { valid: false; reason: "invalid" | "used" | "expired" };

/** Looks a token up without consuming it, for the reset page to show a real error. */
export async function checkResetToken(token: string): Promise<ResetTokenCheck> {
  if (!token) return { valid: false, reason: "invalid" };
  const row = await prisma.password_reset_tokens.findFirst({
    where: { token_hash: hashResetToken(token) },
    select: { id: true, user_id: true, used_at: true, expires_at: true },
  });
  if (!row) return { valid: false, reason: "invalid" };
  if (row.used_at) return { valid: false, reason: "used" };
  if (row.expires_at.getTime() <= Date.now()) return { valid: false, reason: "expired" };
  return { valid: true, userId: row.user_id, tokenId: row.id };
}

/**
 * Sets a new password and burns the token. Returns the failure reason instead of
 * throwing so the form can explain what went wrong.
 */
export async function resetPasswordWithToken(
  token: string,
  password: string,
): Promise<{ ok: true } | { ok: false; reason: "invalid" | "used" | "expired" }> {
  const check = await checkResetToken(token);
  if (!check.valid) return { ok: false, reason: check.reason };

  const hashed = await bcrypt.hash(password, 10);

  await prisma.users.update({
    where: { id: check.userId },
    data: { password: hashed },
  });
  // Burn this token and any sibling links that were never used.
  await prisma.password_reset_tokens.updateMany({
    where: { user_id: check.userId, used_at: null },
    data: { used_at: new Date() },
  });

  return { ok: true };
}
