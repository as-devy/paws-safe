/**
 * @jest-environment node
 */
const findUnique = jest.fn();
const update = jest.fn();
const count = jest.fn();

jest.mock("@/lib/prisma", () => ({
  prisma: {
    users: {
      findUnique: (...a: unknown[]) => findUnique(...a),
      update: (...a: unknown[]) => update(...a),
      count: (...a: unknown[]) => count(...a),
    },
  },
}));
jest.mock("next/navigation", () => ({ redirect: jest.fn() }));
jest.mock("@/auth", () => ({ auth: jest.fn() }));

import { setAdminUserBanned } from "@/lib/admin-server";

describe("setAdminUserBanned", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    update.mockResolvedValue({});
  });

  it("refuses when the actor is not an admin", async () => {
    findUnique.mockResolvedValueOnce({ role: "user" });
    const result = await setAdminUserBanned("actor", "target", true);
    expect(result).toEqual({ ok: false, message: "Only admins can ban users." });
    expect(update).not.toHaveBeenCalled();
  });

  it("refuses to ban yourself", async () => {
    findUnique.mockResolvedValueOnce({ role: "admin" });
    const result = await setAdminUserBanned("actor", "actor", true);
    expect(result).toEqual({ ok: false, message: "You cannot ban your own account." });
  });

  it("refuses to ban another admin", async () => {
    findUnique
      .mockResolvedValueOnce({ role: "admin" })
      .mockResolvedValueOnce({ id: "target", role: "admin", banned_at: null });
    const result = await setAdminUserBanned("actor", "target", true);
    expect(result).toEqual({
      ok: false,
      message: "Make this account a regular user before banning it.",
    });
    expect(update).not.toHaveBeenCalled();
  });

  it("reports a missing account", async () => {
    findUnique.mockResolvedValueOnce({ role: "admin" }).mockResolvedValueOnce(null);
    const result = await setAdminUserBanned("actor", "ghost", true);
    expect(result).toEqual({ ok: false, message: "This account no longer exists." });
  });

  it("stamps banned_at when banning", async () => {
    findUnique
      .mockResolvedValueOnce({ role: "admin" })
      .mockResolvedValueOnce({ id: "target", role: "user", banned_at: null });
    const result = await setAdminUserBanned("actor", "target", true);
    expect(result).toEqual({ ok: true });
    const data = update.mock.calls[0][0].data;
    expect(data.banned_at).toBeInstanceOf(Date);
  });

  it("clears banned_at when unbanning", async () => {
    findUnique
      .mockResolvedValueOnce({ role: "admin" })
      .mockResolvedValueOnce({ id: "target", role: "user", banned_at: new Date() });
    const result = await setAdminUserBanned("actor", "target", false);
    expect(result).toEqual({ ok: true });
    expect(update.mock.calls[0][0].data).toEqual({ banned_at: null });
  });
});
