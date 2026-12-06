/**
 * @jest-environment node
 */
const createClient = jest.fn(() => ({ from: jest.fn() }));

jest.mock("@supabase/supabase-js", () => ({
  createClient: (...args: unknown[]) => createClient(...(args as [])),
}));

import { createSupabaseAnon, emailRedirectTo, getSiteUrl } from "@/lib/supabase";

const ENV_KEYS = [
  "NEXT_PUBLIC_SITE_URL",
  "VERCEL_BRANCH_URL",
  "VERCEL_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
] as const;

const saved: Record<string, string | undefined> = {};

beforeEach(() => {
  jest.clearAllMocks();
  for (const key of ENV_KEYS) {
    saved[key] = process.env[key];
    delete process.env[key];
  }
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
});

describe("getSiteUrl", () => {
  it("prefers NEXT_PUBLIC_SITE_URL and strips a trailing slash", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://pawssafe.app/";
    process.env.VERCEL_BRANCH_URL = "ignored.vercel.app";
    expect(getSiteUrl()).toBe("https://pawssafe.app");
  });

  it("falls back to the Vercel branch URL on preview deployments", () => {
    process.env.VERCEL_BRANCH_URL = "paws-safe-git-feat-email.vercel.app";
    expect(getSiteUrl()).toBe("https://paws-safe-git-feat-email.vercel.app");
  });

  it("falls back to the Vercel deployment URL", () => {
    process.env.VERCEL_URL = "paws-safe-abc123.vercel.app";
    expect(getSiteUrl()).toBe("https://paws-safe-abc123.vercel.app");
  });

  it("uses localhost when nothing is configured", () => {
    expect(getSiteUrl()).toBe("http://localhost:3000");
  });

  it("ignores a blank NEXT_PUBLIC_SITE_URL", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "   ";
    expect(getSiteUrl()).toBe("http://localhost:3000");
  });
});

describe("emailRedirectTo", () => {
  it("appends the confirmation route to the site URL", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://pawssafe.app";
    expect(emailRedirectTo()).toBe("https://pawssafe.app/auth/confirm");
  });
});

describe("createSupabaseAnon", () => {
  it("returns null when the key is missing", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    expect(createSupabaseAnon()).toBeNull();
    expect(createClient).not.toHaveBeenCalled();
  });

  it("creates a non-persisting client from the public URL and anon key", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "anon-key";
    expect(createSupabaseAnon()).not.toBeNull();
    expect(createClient).toHaveBeenCalledWith("https://example.supabase.co", "anon-key", {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  });
});
