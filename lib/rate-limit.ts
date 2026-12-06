import "server-only";

import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export type RateLimitResult =
  | { ok: true }
  | { ok: false; retryAfterSeconds: number };

/** Best effort client address behind Vercel's proxy. */
export async function clientIp() {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return h.get("x-real-ip")?.trim() || "unknown";
}

/**
 * Counts one hit for `key` in a fixed window and reports whether it is allowed.
 * The counter lives in Postgres so it holds across serverless instances.
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  try {
    const rows = await prisma.$queryRaw<
      { count: number; retry_after: number }[]
    >`
      insert into rate_limits (key, count, window_start)
      values (${key}, 1, now())
      on conflict (key) do update set
        count = case
          when rate_limits.window_start < now() - make_interval(secs => ${windowSeconds}::int) then 1
          else rate_limits.count + 1
        end,
        window_start = case
          when rate_limits.window_start < now() - make_interval(secs => ${windowSeconds}::int) then now()
          else rate_limits.window_start
        end
      returning count,
        greatest(0, ceil(extract(epoch from (window_start + make_interval(secs => ${windowSeconds}::int) - now()))))::int as retry_after
    `;

    const row = rows[0];
    if (!row) return { ok: true };
    if (Number(row.count) <= limit) return { ok: true };
    return { ok: false, retryAfterSeconds: Math.max(1, Number(row.retry_after)) };
  } catch (error) {
    // A missing table or a database hiccup must not lock people out of the site.
    console.error("Rate limit check failed; allowing the request:", error);
    return { ok: true };
  }
}

export async function limitByIp(
  scope: string,
  limit: number,
  windowSeconds: number,
) {
  const ip = await clientIp();
  return rateLimit(`${scope}:ip:${ip}`, limit, windowSeconds);
}

export async function limitByKey(
  scope: string,
  value: string,
  limit: number,
  windowSeconds: number,
) {
  return rateLimit(`${scope}:${value.trim().toLowerCase()}`, limit, windowSeconds);
}

export function tooManyAttempts(retryAfterSeconds: number) {
  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
  return `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`;
}
