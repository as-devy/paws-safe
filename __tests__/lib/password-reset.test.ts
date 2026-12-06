/**
 * @jest-environment node
 */
jest.mock("server-only", () => ({}));

const usersFindFirst = jest.fn();
const usersUpdate = jest.fn();
const tokensCreate = jest.fn();
const tokensFindFirst = jest.fn();
const tokensUpdateMany = jest.fn();
const sendMail = jest.fn();
const hash = jest.fn();

jest.mock("@/lib/prisma", () => ({
  prisma: {
    users: {
      findFirst: (...a: unknown[]) => usersFindFirst(...a),
      update: (...a: unknown[]) => usersUpdate(...a),
    },
    password_reset_tokens: {
      create: (...a: unknown[]) => tokensCreate(...a),
      findFirst: (...a: unknown[]) => tokensFindFirst(...a),
      updateMany: (...a: unknown[]) => tokensUpdateMany(...a),
    },
  },
}));
jest.mock("@/lib/mailer", () => ({ sendMail: (...a: unknown[]) => sendMail(...a) }));
jest.mock("bcrypt", () => ({ __esModule: true, default: { hash: (...a: unknown[]) => hash(...a) } }));
jest.mock("@/lib/supabase", () => ({ getSiteUrl: () => "https://paws-safe.test" }));

import {
  RESET_TOKEN_TTL_MINUTES,
  checkResetToken,
  hashResetToken,
  requestPasswordReset,
  resetPasswordWithToken,
} from "@/lib/password-reset";

function sentLink(): string {
  const text = String(sendMail.mock.calls[0][0].text);
  const match = text.match(/https:\/\/\S+reset-password\?token=\S+/);
  if (!match) throw new Error("no link in email");
  return match[0];
}

describe("password reset", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    usersFindFirst.mockResolvedValue(null);
    tokensCreate.mockResolvedValue({});
    tokensUpdateMany.mockResolvedValue({ count: 0 });
    sendMail.mockResolvedValue({ ok: true });
    hash.mockResolvedValue("hashed-password");
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  it("hashes tokens deterministically", () => {
    expect(hashResetToken("abc")).toBe(hashResetToken("abc"));
    expect(hashResetToken("abc")).not.toBe(hashResetToken("abd"));
    expect(hashResetToken("abc")).toHaveLength(64);
  });

  it("does not reveal whether an address has an account", async () => {
    const result = await requestPasswordReset("nobody@example.com");
    expect(result).toEqual({ ok: true });
    expect(tokensCreate).not.toHaveBeenCalled();
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("stores only a hash, expires in an hour and emails the link", async () => {
    usersFindFirst.mockResolvedValue({ id: "u1", email: "sara@example.com" });
    const before = Date.now();

    const result = await requestPasswordReset(" Sara@Example.com ");

    expect(result).toEqual({ ok: true });
    expect(usersFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { email: { equals: "sara@example.com", mode: "insensitive" } },
      }),
    );

    const created = tokensCreate.mock.calls[0][0].data;
    const expiresAt = created.expires_at as Date;
    expect(expiresAt.getTime()).toBeGreaterThanOrEqual(
      before + RESET_TOKEN_TTL_MINUTES * 60_000 - 1_000,
    );

    const link = sentLink();
    const rawToken = decodeURIComponent(link.split("token=")[1]);
    expect(created.token_hash).toBe(hashResetToken(rawToken));
    expect(created.token_hash).not.toBe(rawToken);

    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ to: "sara@example.com" }),
    );
  });

  it("retires earlier unused links when a new one is requested", async () => {
    usersFindFirst.mockResolvedValue({ id: "u1", email: "sara@example.com" });
    await requestPasswordReset("sara@example.com");
    expect(tokensUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { user_id: "u1", used_at: null } }),
    );
  });

  it("reports a real failure when the email cannot be sent", async () => {
    usersFindFirst.mockResolvedValue({ id: "u1", email: "sara@example.com" });
    sendMail.mockResolvedValue({ ok: false, message: "smtp down" });
    const result = await requestPasswordReset("sara@example.com");
    expect(result.ok).toBe(false);
  });

  it("rejects unknown, used and expired tokens", async () => {
    tokensFindFirst.mockResolvedValue(null);
    expect(await checkResetToken("nope")).toEqual({ valid: false, reason: "invalid" });

    tokensFindFirst.mockResolvedValue({
      id: BigInt(1),
      user_id: "u1",
      used_at: new Date(),
      expires_at: new Date(Date.now() + 60_000),
    });
    expect(await checkResetToken("used")).toEqual({ valid: false, reason: "used" });

    tokensFindFirst.mockResolvedValue({
      id: BigInt(2),
      user_id: "u1",
      used_at: null,
      expires_at: new Date(Date.now() - 1_000),
    });
    expect(await checkResetToken("old")).toEqual({ valid: false, reason: "expired" });

    tokensFindFirst.mockResolvedValue({
      id: BigInt(3),
      user_id: "u1",
      used_at: null,
      expires_at: new Date(Date.now() + 60_000),
    });
    expect(await checkResetToken("good")).toEqual({
      valid: true,
      userId: "u1",
      tokenId: BigInt(3),
    });
  });

  it("sets the new password and burns the token", async () => {
    tokensFindFirst.mockResolvedValue({
      id: BigInt(3),
      user_id: "u1",
      used_at: null,
      expires_at: new Date(Date.now() + 60_000),
    });

    const result = await resetPasswordWithToken("good", "new-secret");

    expect(result).toEqual({ ok: true });
    expect(hash).toHaveBeenCalledWith("new-secret", 10);
    expect(usersUpdate).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { password: "hashed-password" },
    });
    expect(tokensUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { user_id: "u1", used_at: null } }),
    );
  });

  it("does not touch the password when the token is not usable", async () => {
    tokensFindFirst.mockResolvedValue({
      id: BigInt(3),
      user_id: "u1",
      used_at: new Date(),
      expires_at: new Date(Date.now() + 60_000),
    });
    const result = await resetPasswordWithToken("used", "new-secret");
    expect(result).toEqual({ ok: false, reason: "used" });
    expect(usersUpdate).not.toHaveBeenCalled();
  });
});
