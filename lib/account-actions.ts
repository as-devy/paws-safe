"use server";

import { z } from "zod";
import bcrypt from "bcrypt";
import { revalidatePath } from "next/cache";
import { auth, signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import { sendSignupVerificationEmail } from "@/lib/email-verification";
import { isEmailVerificationRequired } from "@/lib/verification-policy";

export type AccountFormState = {
  ok?: boolean;
  message?: string | null;
  errors?: {
    name?: string[];
    currentPassword?: string[];
    newPassword?: string[];
    confirmPassword?: string[];
    email?: string[];
    confirmText?: string[];
  };
};

const MIN_PASSWORD = 6;

const NameSchema = z.object({
  name: z.string().trim().min(2, { error: "Name must be at least 2 characters." }),
});

const PasswordSchema = z
  .object({
    currentPassword: z.string().min(1, { error: "Enter your current password." }),
    newPassword: z
      .string()
      .min(MIN_PASSWORD, { error: `New password must be at least ${MIN_PASSWORD} characters.` }),
    confirmPassword: z.string().min(1, { error: "Repeat the new password." }),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    path: ["confirmPassword"],
    error: "The two passwords do not match.",
  })
  .refine((value) => value.newPassword !== value.currentPassword, {
    path: ["newPassword"],
    error: "Choose a password you have not used here before.",
  });

const EmailSchema = z.object({
  email: z.email({ error: "Enter a valid email address." }),
  currentPassword: z.string().min(1, { error: "Enter your password to change your email." }),
});

const DeleteSchema = z.object({
  currentPassword: z.string().optional(),
  confirmText: z
    .string()
    .trim()
    .refine((value) => value.toUpperCase() === "DELETE", {
      error: 'Type DELETE to confirm.',
    }),
});

async function currentAccount() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await prisma.users.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, username: true, password: true },
  });
  return user ?? null;
}

export async function updateAccountName(
  _prev: AccountFormState | undefined,
  formData: FormData,
): Promise<AccountFormState> {
  const account = await currentAccount();
  if (!account) return { message: "You must be signed in." };

  const parsed = NameSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) {
    return {
      errors: z.flattenError(parsed.error).fieldErrors,
      message: "Check the highlighted fields.",
    };
  }

  try {
    await prisma.users.update({
      where: { id: account.id },
      data: { username: parsed.data.name },
    });
  } catch {
    return { message: "Could not save your name. Try again." };
  }

  revalidatePath("/settings");
  revalidatePath("/profile");
  return { ok: true, message: "Name updated." };
}

export async function changePassword(
  _prev: AccountFormState | undefined,
  formData: FormData,
): Promise<AccountFormState> {
  const account = await currentAccount();
  if (!account) return { message: "You must be signed in." };

  if (!account.password) {
    return {
      message:
        "This account signs in with Google, so it has no password to change. Use “Forgot your password?” on the login page to set one.",
    };
  }

  const parsed = PasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return {
      errors: z.flattenError(parsed.error).fieldErrors,
      message: "Check the highlighted fields.",
    };
  }

  const matches = await bcrypt.compare(parsed.data.currentPassword, account.password);
  if (!matches) {
    return {
      errors: { currentPassword: ["Current password is incorrect."] },
      message: "Current password is incorrect.",
    };
  }

  try {
    const hashed = await bcrypt.hash(parsed.data.newPassword, 10);
    await prisma.users.update({
      where: { id: account.id },
      data: { password: hashed },
    });
  } catch {
    return { message: "Could not save the new password. Try again." };
  }

  return { ok: true, message: "Password updated. Use it the next time you sign in." };
}

export async function changeEmail(
  _prev: AccountFormState | undefined,
  formData: FormData,
): Promise<AccountFormState> {
  const account = await currentAccount();
  if (!account) return { message: "You must be signed in." };

  if (!account.password) {
    return {
      message:
        "This account signs in with Google, so its email is managed by Google. Change it there and sign in again.",
    };
  }

  const parsed = EmailSchema.safeParse({
    email: formData.get("email"),
    currentPassword: formData.get("currentPassword"),
  });
  if (!parsed.success) {
    return {
      errors: z.flattenError(parsed.error).fieldErrors,
      message: "Check the highlighted fields.",
    };
  }

  const nextEmail = parsed.data.email.trim().toLowerCase();
  if (nextEmail === (account.email ?? "").toLowerCase()) {
    return { errors: { email: ["That is already your email."] }, message: "That is already your email." };
  }

  const matches = await bcrypt.compare(parsed.data.currentPassword, account.password);
  if (!matches) {
    return {
      errors: { currentPassword: ["Password is incorrect."] },
      message: "Password is incorrect.",
    };
  }

  const taken = await prisma.users.findFirst({
    where: { email: { equals: nextEmail, mode: "insensitive" } },
    select: { id: true },
  });
  if (taken) {
    return {
      errors: { email: ["That email is already used by another account."] },
      message: "That email is already used by another account.",
    };
  }

  const verificationRequired = isEmailVerificationRequired();
  try {
    await prisma.users.update({
      where: { id: account.id },
      data: { email: nextEmail, email_verified: !verificationRequired },
    });
  } catch {
    return { message: "Could not change your email. Try again." };
  }

  revalidatePath("/settings");
  revalidatePath("/profile");

  if (!verificationRequired) {
    return {
      ok: true,
      message: `Email changed to ${nextEmail}. Use it the next time you sign in.`,
    };
  }

  const sent = await sendSignupVerificationEmail(nextEmail, parsed.data.currentPassword);

  return {
    ok: true,
    message: sent.ok
      ? `Email changed to ${nextEmail}. We sent a verification link there — open it before you sign in again.`
      : `Email changed to ${nextEmail}, but the verification email could not be sent. Try “Resend” on the verify page.`,
  };
}

export async function deleteAccount(
  _prev: AccountFormState | undefined,
  formData: FormData,
): Promise<AccountFormState> {
  const account = await currentAccount();
  if (!account) return { message: "You must be signed in." };

  const parsed = DeleteSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    confirmText: formData.get("confirmText"),
  });
  if (!parsed.success) {
    return {
      errors: z.flattenError(parsed.error).fieldErrors,
      message: "Check the highlighted fields.",
    };
  }

  if (account.password) {
    const typed = parsed.data.currentPassword ?? "";
    if (!typed) {
      return {
        errors: { currentPassword: ["Enter your password to delete your account."] },
        message: "Enter your password to delete your account.",
      };
    }
    const matches = await bcrypt.compare(typed, account.password);
    if (!matches) {
      return {
        errors: { currentPassword: ["Password is incorrect."] },
        message: "Password is incorrect.",
      };
    }
  }

  try {
    await prisma.users.delete({ where: { id: account.id } });
  } catch {
    return { message: "Could not delete your account. Contact support." };
  }

  await signOut({ redirectTo: "/" });
  return { ok: true, message: "Your account has been deleted." };
}
