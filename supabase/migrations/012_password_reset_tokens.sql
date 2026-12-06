-- Password reset tokens.
-- Store only a SHA-256 hash of the token; the raw token lives only in the email.
create table if not exists public.password_reset_tokens (
  id bigserial primary key,
  user_id text not null references public.users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists password_reset_tokens_user_id_idx
  on public.password_reset_tokens (user_id);

alter table public.password_reset_tokens enable row level security;
