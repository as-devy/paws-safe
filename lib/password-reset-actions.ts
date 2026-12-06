"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import {
  requestPasswordReset,
  resetPasswordWithToken,
} from "@/lib/password-reset";
import { limitByIp, limitByKey, tooManyAttempts } from "@/lib/rate-limit";

export type ForgotPasswordState = {
  message?: string | null;
  errors?: { email?: string[] };
  values?: { email?: string };
  sent?: boolean;
};

const EmailSchema = z.object({
  email: z
    .string({ error: () => "Email is required" })
    .trim()
    .min(1, "Email is required")
    .email("Enter a valid email address"),
});

export async function requestPasswordResetAction(
  _prevState: ForgotPasswordState,
  formData: FormData,
): Promise<ForgotPasswordState> {
  const raw = { email: formData.get("email") };
  const validated = EmailSchema.safeParse(raw);
  const values = { email: String(raw.email ?? "") };

  if (!validated.success) {
    return {
      errors: validated.error.flatten().fieldErrors,
      message: "Check the email address and try again.",
      values,
    };
  }

  // Each request sends an email; keep it to 3 per hour per address and per
  // account so the form cannot be used to flood someone's inbox.
  const ipLimit = await limitByIp("password-reset", 3, 60 * 60);
  if (!ipLimit.ok) {
    return { message: tooManyAttempts(ipLimit.retryAfterSeconds), values };
  }
  const emailLimit = await limitByKey("password-reset:email", validated.data.email, 3, 60 * 60);
  if (!emailLimit.ok) {
    return { message: tooManyAttempts(emailLimit.retryAfterSeconds), values };
  }

  const result = await requestPasswordReset(validated.data.email);
  if (!result.ok) {
    return { message: result.message, values };
  }
  // Same answer whether or not the address has an account.
  return { sent: true, message: null, values };
}

export type ResetPasswordState = {
  message?: string | null;
  errors?: { password?: string[]; confirmPassword?: string[]; token?: string[] };
  done?: boolean;
};

const ResetSchema = z
  .object({
    token: z.string().min(1, "This reset link is missing its token."),
    password: z
      .string({ error: () => "Password is required" })
      .min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export async function resetPasswordAction(
  _prevState: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const validated = ResetSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!validated.success) {
    return {
      errors: validated.error.flatten().fieldErrors,
      message: "Check the form and try again.",
    };
  }

  const result = await resetPasswordWithToken(
    validated.data.token,
    validated.data.password,
  );

  if (!result.ok) {
    const message =
      result.reason === "expired"
        ? "That reset link has expired. Request a new one."
        : result.reason === "used"
          ? "That reset link was already used. Request a new one."
          : "That reset link is not valid. Request a new one.";
    return { message, errors: { token: [message] } };
  }

  redirect("/login?reset=1");
}
