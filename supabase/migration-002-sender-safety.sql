-- ════════════════════════════════════════════════════════════════════
--  Migration 002 · Sender safety (run once in Supabase → SQL Editor)
--
--  1. Anonymous sender tag: a one-way code of the sender's network + device,
--     so admins can see repeat senders and block them. Can't be turned back
--     into an IP address.
--  2. Encrypted network record: the IP address and device info, encrypted by
--     the website (the key is never stored in the database). Admins can only
--     open it with a written reason, and every look is logged.
--  Both are deleted automatically after 45 days, or when the letter is deleted.
--  Never shown publicly; the public API never reads these tables.
-- ════════════════════════════════════════════════════════════════════

create table if not exists public.sender_records (
  letter_id      uuid primary key references public.letters(letter_id) on delete cascade,
  sender_tag     text not null,
  ip_encrypted   text,
  ua_encrypted   text,
  created_at     timestamptz not null default now()
);
create index if not exists sender_records_tag on public.sender_records (sender_tag);
create index if not exists sender_records_age on public.sender_records (created_at);

create table if not exists public.blocked_senders (
  sender_tag      text primary key,
  reason          text,
  admin_id        uuid references public.admins(admin_id) on delete set null,
  admin_username  text,
  created_at      timestamptz not null default now()
);

alter table public.sender_records  enable row level security;
alter table public.blocked_senders enable row level security;

revoke all on public.sender_records  from anon, authenticated;
revoke all on public.blocked_senders from anon, authenticated;
grant  all on public.sender_records  to service_role;
grant  all on public.blocked_senders to service_role;

-- 45-day clean-up (also called by the website on every new letter)
create or replace function public.purge_old_sender_records()
returns void language sql security definer set search_path = public as $$
  delete from sender_records where created_at < now() - interval '45 days';
$$;
revoke all on function public.purge_old_sender_records() from public, anon, authenticated;
grant execute on function public.purge_old_sender_records() to service_role;
