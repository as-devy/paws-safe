/**
 * @jest-environment node
 */
const findFirst = jest.fn();
const create = jest.fn();
const hash = jest.fn();
const signIn = jest.fn();
const sendSignupVerificationEmail = jest.fn();

jest.mock("@/lib/prisma", () => ({
  prisma: { users: { findFirst: (...a: unknown[]) => findFirst(...a), create: (...a: unknown[]) => create(...a), update: jest.fn() } },
}));
jest.mock("bcrypt", () => ({ __esModule: true, default: { hash: (...a: unknown[]) => hash(...a) } }));
jest.mock("@/auth", () => ({ auth: jest.fn(), signIn: (...a: unknown[]) => signIn(...a) }));
jest.mock("@/lib/email-verification", () => ({
  confirmEmailWithAccessToken: jest.fn(),
  confirmEmailWithCode: jest.fn(),
  confirmEmailWithTokenHash: jest.fn(),
  resendSignupVerificationEmail: jest.fn(),
  sendSignupVerificationEmail: (...a: unknown[]) => sendSignupVerificationEmail(...a),
}));
jest.mock("@/lib/rate-limit", () => ({
  limitByIp: jest.fn(async () => ({ ok: true })),
  limitByKey: jest.fn(async () => ({ ok: true })),
  tooManyAttempts: (seconds: number) => `Too many attempts. Try again in ${seconds} seconds.`,
  clientIp: jest.fn(),
}));
jest.mock("@/lib/pets-server", () => ({}));
jest.mock("@/lib/requests-server", () => ({}));
jest.mock("@/lib/chat-server", () => ({}));
jest.mock("@/lib/notifications-server", () => ({}));
jest.mock("@/lib/admin-server", () => ({}));
jest.mock("@/lib/generated/prisma/client", () => ({
  Prisma: { PrismaClientKnownRequestError: class extends Error {} },
}));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));
jest.mock("next/navigation", () => ({
  redirect: jest.fn(),
  unstable_rethrow: jest.fn(),
}));
jest.mock("next-auth", () => ({ AuthError: class AuthError extends Error {} }));

import { redirect } from "next/navigation";

import { signUp } from "@/lib/actions";
import { limitByIp, limitByKey } from "@/lib/rate-limit";

const redirectMock = redirect as unknown as jest.Mock;

function form(overrides: Record<string, string> = {}) {
  const data = new FormData();
  const base: Record<string, string> = {
    name: "Sara",
    email: "Sara@Example.com",
    password: "secret123",
    phone: "01012345678",
    countryCode: "+20",
    country: "Egypt",
    city: "Cairo",
    ...overrides,
  };
  for (const [k, v] of Object.entries(base)) data.set(k, v);
  return data;
}

describe("signUp validation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    findFirst.mockResolvedValue(null);
    hash.mockResolvedValue("hashed");
    // The signup flow reads mail.ok to decide where to redirect.
    sendSignupVerificationEmail.mockResolvedValue({ ok: true });
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  it("rejects a password shorter than 6 characters", async () => {
    const result = await signUp(undefined, form({ password: "123" }));
    expect(result.errors?.password).toContain(
      "Password must be at least 6 characters",
    );
    expect(result.message).toBe("Missing fields. Failed to create account.");
    expect(create).not.toHaveBeenCalled();
  });

  it("rejects an invalid email", async () => {
    const result = await signUp(undefined, form({ email: "not-an-email" }));
    expect(result.errors?.email).toContain("Invalid email address");
    expect(create).not.toHaveBeenCalled();
  });

  it("requires a name", async () => {
    const result = await signUp(undefined, form({ name: "" }));
    expect(result.errors?.name).toContain("Name is required");
  });

  it("keeps the entered values so the form can be refilled", async () => {
    const result = await signUp(undefined, form({ city: "" }));
    expect(result.errors?.city).toContain("City is required");
    expect(result.values?.name).toBe("Sara");
    expect(result.values?.country).toBe("Egypt");
  });

  it("rejects a duplicate email", async () => {
    findFirst.mockResolvedValue({ id: "u1" });
    const result = await signUp(undefined, form());
    expect(result.message).toBe(
      "An account with this email already exists. Log in instead.",
    );
    expect(create).not.toHaveBeenCalled();
  });

  it("creates the user with a lowercased email, hashed password and full phone", async () => {
    await signUp(undefined, form());
    expect(hash).toHaveBeenCalledWith("secret123", 10);
    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        email: "sara@example.com",
        password: "hashed",
        phone: "+201012345678",
        email_verified: false,
      }),
    });
    expect(sendSignupVerificationEmail).toHaveBeenCalledWith(
      "sara@example.com",
      "secret123",
    );
    expect(redirectMock).toHaveBeenCalledWith("/verify-email");
  });

  it("still redirects to verification when the email fails to send", async () => {
    sendSignupVerificationEmail.mockResolvedValue({ ok: false });
    await signUp(undefined, form());
    expect(create).toHaveBeenCalled();
    expect(redirectMock).toHaveBeenCalledWith("/verify-email?mail=failed");
  });

  it("returns a database error message when creation fails", async () => {
    create.mockRejectedValue(new Error("db down"));
    const result = await signUp(undefined, form());
    expect(result.message).toBe("Database error: failed to create account.");
    expect(sendSignupVerificationEmail).not.toHaveBeenCalled();
  });
});

describe("signUp rate limiting", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    findFirst.mockResolvedValue(null);
    hash.mockResolvedValue("hashed");
  });

  it("refuses a signup from an address that hit the limit", async () => {
    (limitByIp as jest.Mock).mockResolvedValueOnce({ ok: false, retryAfterSeconds: 900 });
    const result = await signUp(undefined, form());
    expect(result.message).toBe("Too many attempts. Try again in 900 seconds.");
    expect(create).not.toHaveBeenCalled();
  });

  it("refuses a signup that keeps reusing one email address", async () => {
    (limitByKey as jest.Mock).mockResolvedValueOnce({ ok: false, retryAfterSeconds: 3600 });
    const result = await signUp(undefined, form());
    expect(result.message).toBe("Too many attempts. Try again in 3600 seconds.");
    expect(create).not.toHaveBeenCalled();
  });
});
