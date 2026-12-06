/**
 * @jest-environment node
 */
const auth = jest.fn();
const fetchNotificationsForUser = jest.fn();

jest.mock("@/auth", () => ({ auth: (...a: unknown[]) => auth(...a) }));
jest.mock("@/lib/notifications-server", () => ({
  fetchNotificationsForUser: (...a: unknown[]) => fetchNotificationsForUser(...a),
}));

import { GET } from "@/app/api/notifications/route";

describe("GET /api/notifications", () => {
  beforeEach(() => jest.clearAllMocks());

  it("returns 401 and an empty list when signed out", async () => {
    auth.mockResolvedValue(null);
    const res = await GET();
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ notifications: [] });
    expect(fetchNotificationsForUser).not.toHaveBeenCalled();
  });

  it("returns the user's notifications when signed in", async () => {
    auth.mockResolvedValue({ user: { id: "u1" } });
    fetchNotificationsForUser.mockResolvedValue([{ id: "n1" }]);
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ notifications: [{ id: "n1" }] });
    expect(fetchNotificationsForUser).toHaveBeenCalledWith("u1");
  });
});
