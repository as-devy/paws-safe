import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** Anon client for confirmation emails only. App sessions are Auth.js, not Supabase Auth. */

function supabaseUrl() {
  return process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
}

function supabaseAnonKey() {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    ""
  );
}

export function getSiteUrl() {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  // Preview deployments: use the branch URL Vercel provides.
  const branchUrl = process.env.VERCEL_BRANCH_URL?.trim();
  if (branchUrl) return `https://${branchUrl}`;
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) return `https://${vercelUrl}`;
  return "http://localhost:3000";
}

export function emailRedirectTo() {
  return `${getSiteUrl()}/auth/confirm`;
}

export function createSupabaseAnon(): SupabaseClient | null {
  const url = supabaseUrl();
  const key = supabaseAnonKey();
  if (!url || !key) return null;

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
