/**
 * @jest-environment node
 */
const findUnique = jest.fn();
const findFirst = jest.fn();
const update = jest.fn();
const remove = jest.fn();
const compare = jest.fn();
const hash = jest.fn();
const signOut = jest.fn();
const sendVerification = jest.fn();

jest.mock("@/lib/prisma", () => ({
  prisma: {
    users: {
      findUnique: (...a: unknown[]) => findUnique(...a),
      findFirst: (...a: unknown[]) => findFirst(...a),
      update: (...a: unknown[]) => update(...a),
      delete: (...a: unknown[]) => remove(...a),
    },
  },
}));
jest.mock("@/auth", () => ({
  auth: jest.fn(async () => ({ user: { id: "user-1" } })),
  signOut: (...a: unknown[]) => signOut(...a),
}));
jest.mock("bcrypt", () => ({
  __esModule: true,
  default: { compare: (...a: unknown[]) => compare(...a), hash: (...a: unknown[]) => hash(...a) },
}));
jest.mock("@/lib/email-verification", () => ({
  sendSignupVerificationEmail: (...a: unknown[]) => sendVerification(...a),
}));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));

import {
  changeEmail,
  changePassword,
  deleteAccount,
  updateAccountName,
} from "@/lib/account-actions";

function form(data: Record<string, string>) {
  const body = new FormData();
  for (const [key, value] of Object.entries(data)) body.set(key, value);
  return body;
}

const account = {
  id: "user-1",
  email: "sara@example.com",
  username: "Sara",
  password: "$2b$10$hash",
};

beforeEach(() => {
  jest.clearAllMocks();
  findUnique.mockResolvedValue(account);
  update.mockResolvedValue({});
  remove.mockResolvedValue({});
  sendVerification.mockResolvedValue({ ok: true });
  compare.mockResolvedValue(true);
  hash.mockResolvedValue("new-hash");
});

describe("changePassword", () => {
  it("refuses when the current password is wrong", async () => {
    compare.mockResolvedValueOnce(false);
    const state = await changePassword(undefined, form({
      currentPassword: "wrong-one",
      newPassword: "BrandNew1",
      confirmPassword: "BrandNew1",
    }));
    expect(state.ok).toBeUndefined();
    expect(state.errors?.currentPassword).toEqual(["Current password is incorrect."]);
    expect(update).not.toHaveBeenCalled();
  });

  it("stores a hash of the new password", async () => {
    const state = await changePassword(undefined, form({
      currentPassword: "old-one",
      newPassword: "BrandNew1",
      confirmPassword: "BrandNew1",
    }));
    expect(state.ok).toBe(true);
    expect(hash).toHaveBeenCalledWith("BrandNew1", 10);
    expect(update.mock.calls[0][0].data).toEqual({ password: "new-hash" });
  });

  it("rejects a confirmation that does not match", async () => {
    const state = await changePassword(undefined, form({
      currentPassword: "old-one",
      newPassword: "BrandNew1",
      confirmPassword: "BrandNew2",
    }));
    expect(state.errors?.confirmPassword).toEqual(["The two passwords do not match."]);
    expect(compare).not.toHaveBeenCalled();
  });

  it("explains that a Google account has no password", async () => {
    findUnique.mockResolvedValueOnce({ ...account, password: null });
    const state = await changePassword(undefined, form({
      currentPassword: "x",
      newPassword: "BrandNew1",
      confirmPassword: "BrandNew1",
    }));
    expect(state.message).toMatch(/signs in with Google/);
  });
});

describe("changeEmail", () => {
  it("refuses an email another account already uses", async () => {
    findFirst.mockResolvedValueOnce({ id: "someone-else" });
    const state = await changeEmail(undefined, form({
      email: "taken@example.com",
      currentPassword: "old-one",
    }));
    expect(state.errors?.email).toEqual(["That email is already used by another account."]);
    expect(update).not.toHaveBeenCalled();
  });

  it("updates the email, marks it unverified and sends a link", async () => {
    findFirst.mockResolvedValueOnce(null);
    const state = await changeEmail(undefined, form({
      email: "New@Example.com",
      currentPassword: "old-one",
    }));
    expect(state.ok).toBe(true);
    expect(update.mock.calls[0][0].data).toEqual({
      email: "new@example.com",
      email_verified: false,
    });
    expect(sendVerification).toHaveBeenCalledWith("new@example.com", "old-one");
  });

  it("refuses when the password is wrong", async () => {
    compare.mockResolvedValueOnce(false);
    const state = await changeEmail(undefined, form({
      email: "new@example.com",
      currentPassword: "nope",
    }));
    expect(state.message).toBe("Password is incorrect.");
    expect(update).not.toHaveBeenCalled();
  });
});

describe("deleteAccount", () => {
  it("refuses without the DELETE confirmation", async () => {
    const state = await deleteAccount(undefined, form({ currentPassword: "old-one", confirmText: "yes" }));
    expect(state.errors?.confirmText).toEqual(["Type DELETE to confirm."]);
    expect(remove).not.toHaveBeenCalled();
  });

  it("refuses a wrong password", async () => {
    compare.mockResolvedValueOnce(false);
    const state = await deleteAccount(undefined, form({
      currentPassword: "nope",
      confirmText: "DELETE",
    }));
    expect(state.errors?.currentPassword).toEqual(["Password is incorrect."]);
    expect(remove).not.toHaveBeenCalled();
  });

  it("deletes the account and signs out", async () => {
    const state = await deleteAccount(undefined, form({
      currentPassword: "old-one",
      confirmText: "delete",
    }));
    expect(state.ok).toBe(true);
    expect(remove).toHaveBeenCalledWith({ where: { id: "user-1" } });
    expect(signOut).toHaveBeenCalled();
  });
});

describe("updateAccountName", () => {
  it("saves a new display name", async () => {
    const state = await updateAccountName(undefined, form({ name: "Sara Ahmed" }));
    expect(state.ok).toBe(true);
    expect(update.mock.calls[0][0].data).toEqual({ username: "Sara Ahmed" });
  });

  it("rejects a one-letter name", async () => {
    const state = await updateAccountName(undefined, form({ name: "S" }));
    expect(state.errors?.name).toEqual(["Name must be at least 2 characters."]);
    expect(update).not.toHaveBeenCalled();
  });
});
