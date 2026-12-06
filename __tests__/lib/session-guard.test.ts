import { sessionIsStillValid } from "@/lib/session-guard";

describe("sessionIsStillValid", () => {
  it("keeps a session for an account that still exists", () => {
    expect(sessionIsStillValid({ banned_at: null })).toBe(true);
  });

  it("drops a session for a deleted account", () => {
    expect(sessionIsStillValid(null)).toBe(false);
  });

  it("drops a session for a banned account", () => {
    expect(sessionIsStillValid({ banned_at: new Date("2026-12-06T05:00:00Z") })).toBe(false);
  });
});
