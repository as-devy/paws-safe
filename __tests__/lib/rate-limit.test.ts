/**
 * @jest-environment node
 */
const queryRaw = jest.fn();
const headersGet = jest.fn();

jest.mock("@/lib/prisma", () => ({
  prisma: { $queryRaw: (...a: unknown[]) => queryRaw(...a) },
}));
jest.mock("next/headers", () => ({
  headers: async () => ({ get: (name: string) => headersGet(name) }),
}));

import {
  clientIp,
  limitByIp,
  limitByKey,
  rateLimit,
  tooManyAttempts,
} from "@/lib/rate-limit";

describe("rateLimit", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    headersGet.mockReturnValue(null);
  });

  it("allows a request that is under the limit", async () => {
    queryRaw.mockResolvedValue([{ count: 3, retry_after: 600 }]);
    await expect(rateLimit("login:ip:1.2.3.4", 5, 900)).resolves.toEqual({ ok: true });
  });

  it("allows a request that lands exactly on the limit", async () => {
    queryRaw.mockResolvedValue([{ count: 5, retry_after: 600 }]);
    await expect(rateLimit("login:ip:1.2.3.4", 5, 900)).resolves.toEqual({ ok: true });
  });

  it("blocks a request over the limit and reports the wait", async () => {
    queryRaw.mockResolvedValue([{ count: 6, retry_after: 421 }]);
    await expect(rateLimit("login:ip:1.2.3.4", 5, 900)).resolves.toEqual({
      ok: false,
      retryAfterSeconds: 421,
    });
  });

  it("never reports a wait below one second", async () => {
    queryRaw.mockResolvedValue([{ count: 9, retry_after: 0 }]);
    const result = await rateLimit("contact:ip:1.2.3.4", 3, 3600);
    expect(result).toEqual({ ok: false, retryAfterSeconds: 1 });
  });

  it("counts each key in its own window", async () => {
    queryRaw.mockResolvedValue([{ count: 1, retry_after: 900 }]);
    await rateLimit("login:ip:1.2.3.4", 5, 900);
    const [, key, window] = queryRaw.mock.calls[0];
    expect(key).toBe("login:ip:1.2.3.4");
    expect(window).toBe(900);
  });

  it("fails open when the counter store is unavailable", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    queryRaw.mockRejectedValue(new Error('relation "rate_limits" does not exist'));
    await expect(rateLimit("login:ip:1.2.3.4", 5, 900)).resolves.toEqual({ ok: true });
  });
});

describe("clientIp", () => {
  beforeEach(() => {
    headersGet.mockReset();
    headersGet.mockReturnValue(null);
  });

  it("takes the first address from x-forwarded-for", async () => {
    headersGet.mockImplementation((name: string) =>
      name === "x-forwarded-for" ? "203.0.113.7, 10.0.0.1" : null,
    );
    await expect(clientIp()).resolves.toBe("203.0.113.7");
  });

  it("falls back to x-real-ip", async () => {
    headersGet.mockImplementation((name: string) =>
      name === "x-real-ip" ? "198.51.100.4" : null,
    );
    await expect(clientIp()).resolves.toBe("198.51.100.4");
  });

  it("uses a shared bucket when no address header is present", async () => {
    await expect(clientIp()).resolves.toBe("unknown");
  });
});

describe("limit helpers", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    queryRaw.mockResolvedValue([{ count: 1, retry_after: 60 }]);
    headersGet.mockReturnValue("203.0.113.7");
  });

  it("keys per-IP limits by scope and address", async () => {
    await limitByIp("signup", 5, 3600);
    expect(queryRaw.mock.calls[0][1]).toBe("signup:ip:203.0.113.7");
  });

  it("lowercases per-account keys so casing cannot dodge the limit", async () => {
    await limitByKey("login:email", "  Sara@Example.com ", 5, 900);
    expect(queryRaw.mock.calls[0][1]).toBe("login:email:sara@example.com");
  });
});

describe("tooManyAttempts", () => {
  it("rounds the wait up to whole minutes", () => {
    expect(tooManyAttempts(30)).toBe("Too many attempts. Try again in 1 minute.");
    expect(tooManyAttempts(90)).toBe("Too many attempts. Try again in 2 minutes.");
    expect(tooManyAttempts(3600)).toBe("Too many attempts. Try again in 60 minutes.");
  });
});
