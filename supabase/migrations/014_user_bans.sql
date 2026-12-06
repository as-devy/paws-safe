-- Admin bans: a timestamp marks the account as banned. Signed-in sessions are
-- dropped on the next request and sign-in is refused while it is set.
alter table public.users add column if not exists banned_at timestamptz;

create index if not exists users_banned_at_idx
  on public.users (banned_at)
  where banned_at is not null;
