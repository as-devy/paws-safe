-- Fixed-window counters for rate limiting signup, login, contact and password
-- reset requests. One row per key (for example "login:ip:1.2.3.4").
create table if not exists public.rate_limits (
  key text primary key,
  count integer not null default 0,
  window_start timestamptz not null default now()
);

alter table public.rate_limits enable row level security;
