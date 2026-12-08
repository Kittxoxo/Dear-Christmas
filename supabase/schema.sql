-- ════════════════════════════════════════════════════════════════════
--  DEAR CHRISTMAS — The School of Computing Christmas Ornament Project
--  HAU CSC-SOC · Supabase / PostgreSQL schema
--
--  Run this whole file once in Supabase → SQL Editor → New query → Run.
--  It is safe to re-run: objects are created with IF NOT EXISTS / OR REPLACE.
--
--  Security model
--  • Row Level Security is ON for every table with NO public policies, and
--    all table privileges are revoked from the `anon` and `authenticated`
--    roles. The browser can never read the database directly.
--  • Only the Next.js server (using the service-role key) talks to the
--    database. Every public query goes through the approved-only views below,
--    so pending / rejected / archived letters can never leak.
--  • No sender data is stored with a letter. Rate limiting uses salted,
--    one-way hashes kept in a separate table, never linked to letters,
--    and auto-deleted after 2 days.
-- ════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_trgm  with schema extensions;

-- ── Types ────────────────────────────────────────────────────────────
do $$ begin
  create type public.moderation_status as enum ('pending', 'approved', 'rejected', 'archived');
exception when duplicate_object then null; end $$;

-- ── Admins ───────────────────────────────────────────────────────────
create table if not exists public.admins (
  admin_id                  uuid primary key default gen_random_uuid(),
  username                  text not null unique check (username ~ '^[a-z0-9._-]{3,32}$'),
  securely_hashed_password  text not null,               -- bcrypt (pgcrypto, cost 12)
  created_at                timestamptz not null default now(),
  last_login_at             timestamptz
);

-- ── Recipients ───────────────────────────────────────────────────────
create table if not exists public.recipients (
  recipient_id     uuid primary key default gen_random_uuid(),
  recipient_name   text not null check (char_length(recipient_name) between 2 and 40),
  normalized_name  text not null unique,                 -- "José  Dela-Cruz" → "jose dela cruz"
  slug             text not null unique,                 -- "jose-dela-cruz" → /tree/jose-dela-cruz
  date_created     timestamptz not null default now()
);
create index if not exists recipients_name_trgm
  on public.recipients using gin (normalized_name extensions.gin_trgm_ops);

-- Old slugs keep working after an admin merges duplicate profiles.
create table if not exists public.recipient_aliases (
  slug          text primary key,
  recipient_id  uuid not null references public.recipients(recipient_id) on delete cascade,
  created_at    timestamptz not null default now()
);

-- ── Letters ──────────────────────────────────────────────────────────
create table if not exists public.letters (
  letter_id          uuid primary key default gen_random_uuid(),
  recipient_id       uuid not null references public.recipients(recipient_id) on delete restrict,
  letter_category    text check (letter_category in
                       ('Gratitude','Appreciation','Encouragement','Friendship',
                        'Christmas Greetings','Words Left Unsaid','Others')),
  letter_content     text not null check (char_length(letter_content) between 10 and 1000),
  submission_date    timestamptz not null default now(),
  moderation_status  public.moderation_status not null default 'pending',
  ornament_type      text not null,
  ornament_color     text not null,
  ornament_seed      integer not null,
  flags              text[] not null default '{}',       -- automatic content flags
  moderation_note    text check (moderation_note is null or char_length(moderation_note) <= 1000),
  reviewed_at        timestamptz,
  reviewed_by        uuid references public.admins(admin_id) on delete set null,
  approved_at        timestamptz,                        -- first approval; keeps ornament order stable
  client_token       uuid unique                         -- per-form random id; stops double submits
);
create index if not exists letters_recipient_status on public.letters (recipient_id, moderation_status, approved_at);
create index if not exists letters_status_date      on public.letters (moderation_status, submission_date);

-- ── Moderation history (internal) ────────────────────────────────────
create table if not exists public.moderation_history (
  history_id      bigint generated always as identity primary key,
  letter_id       uuid references public.letters(letter_id) on delete set null,
  recipient_name  text,
  admin_id        uuid references public.admins(admin_id) on delete set null,
  admin_username  text,
  action          text not null,     -- submit | approve | reject | archive | restore | note | delete | merge | rename
  from_status     public.moderation_status,
  to_status       public.moderation_status,
  note            text,
  created_at      timestamptz not null default now()
);
create index if not exists history_letter on public.moderation_history (letter_id, created_at);
create index if not exists history_date   on public.moderation_history (created_at desc);

-- ── Rate limiting (salted hashes only, never linked to letters) ─────
create table if not exists public.rate_events (
  id          bigint generated always as identity primary key,
  bucket      text not null,
  key_hash    text not null,
  created_at  timestamptz not null default now()
);
create index if not exists rate_events_lookup on public.rate_events (bucket, key_hash, created_at);
create index if not exists rate_events_age    on public.rate_events (created_at);

-- ── Lock everything down ─────────────────────────────────────────────
alter table public.admins             enable row level security;
alter table public.recipients         enable row level security;
alter table public.recipient_aliases  enable row level security;
alter table public.letters            enable row level security;
alter table public.moderation_history enable row level security;
alter table public.rate_events        enable row level security;

-- ── Public (approved-only) views ─────────────────────────────────────
-- Every public page and API reads ONLY from these two views.
create or replace view public.public_ornaments as
  select l.letter_id, l.recipient_id, l.letter_category, l.letter_content,
         l.ornament_type, l.ornament_color, l.ornament_seed, l.approved_at
  from public.letters l
  where l.moderation_status = 'approved';

create or replace view public.public_trees as
  select r.recipient_id, r.recipient_name, r.normalized_name, r.slug,
         count(o.letter_id)  as letter_count,
         max(o.approved_at)  as last_decorated_at
  from public.recipients r
  join public.public_ornaments o on o.recipient_id = r.recipient_id
  group by r.recipient_id;

-- ════════════════════════════════════════════════════════════════════
--  FUNCTIONS
-- ════════════════════════════════════════════════════════════════════

-- Admin accounts --------------------------------------------------------
create or replace function public.create_admin(p_username text, p_password text)
returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare v_id uuid;
begin
  if char_length(p_password) < 10 then
    raise exception 'Password must be at least 10 characters';
  end if;
  insert into admins (username, securely_hashed_password)
  values (lower(p_username), crypt(p_password, gen_salt('bf', 12)))
  returning admin_id into v_id;
  return v_id;
end $$;

create or replace function public.set_admin_password(p_username text, p_password text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  if char_length(p_password) < 10 then
    raise exception 'Password must be at least 10 characters';
  end if;
  update admins set securely_hashed_password = crypt(p_password, gen_salt('bf', 12))
  where username = lower(p_username);
  if not found then raise exception 'admin_not_found'; end if;
end $$;

create or replace function public.verify_admin(p_username text, p_password text)
returns table (admin_id uuid, username text)
language plpgsql security definer set search_path = public, extensions as $$
#variable_conflict use_column
declare v_id uuid; v_user text;
begin
  select a.admin_id, a.username into v_id, v_user
  from admins a
  where a.username = lower(p_username)
    and a.securely_hashed_password = crypt(p_password, a.securely_hashed_password);
  if v_id is null then return; end if;
  update admins set last_login_at = now() where admins.admin_id = v_id;
  admin_id := v_id; username := v_user;
  return next;
end $$;

-- Rate limiting ---------------------------------------------------------
create or replace function public.check_rate_limit(p_bucket text, p_key text, p_window_seconds int, p_max int)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_count int;
begin
  delete from rate_events where created_at < now() - interval '2 days';
  select count(*) into v_count from rate_events
   where bucket = p_bucket and key_hash = p_key
     and created_at > now() - make_interval(secs => p_window_seconds);
  if v_count >= p_max then return false; end if;
  insert into rate_events (bucket, key_hash) values (p_bucket, p_key);
  return true;
end $$;

-- Letter submission (atomic, idempotent) --------------------------------
create or replace function public.submit_letter(
  p_display_name text, p_normalized text, p_slug text,
  p_category text, p_content text,
  p_ornament_type text, p_ornament_color text, p_ornament_seed int,
  p_flags text[], p_client_token uuid)
returns table (letter_id uuid, recipient_name text, slug text,
               ornament_type text, ornament_color text, ornament_seed int, duplicate boolean)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_recipient uuid;
  v_existing  letters;
begin
  -- Same form submitted twice (double click, flaky network): return the first one.
  select * into v_existing from letters l where l.client_token = p_client_token;
  if found then
    return query select v_existing.letter_id, r.recipient_name, r.slug,
                        v_existing.ornament_type, v_existing.ornament_color, v_existing.ornament_seed, true
                 from recipients r where r.recipient_id = v_existing.recipient_id;
    return;
  end if;

  -- Merged profile? Follow the alias so the letter reaches the right tree.
  select a.recipient_id into v_recipient from recipient_aliases a where a.slug = p_slug;

  if v_recipient is null then
    insert into recipients (recipient_name, normalized_name, slug)
    values (p_display_name, p_normalized, p_slug)
    on conflict (normalized_name) do nothing
    returning recipients.recipient_id into v_recipient;
  end if;
  if v_recipient is null then
    select r.recipient_id into v_recipient from recipients r where r.normalized_name = p_normalized;
  end if;

  insert into letters (recipient_id, letter_category, letter_content,
                       ornament_type, ornament_color, ornament_seed, flags, client_token)
  values (v_recipient, p_category, p_content,
          p_ornament_type, p_ornament_color, p_ornament_seed, coalesce(p_flags, '{}'), p_client_token)
  returning * into v_existing;

  insert into moderation_history (letter_id, recipient_name, action, to_status, note)
  select v_existing.letter_id, r.recipient_name, 'submit', 'pending',
         case when cardinality(v_existing.flags) > 0
              then 'Auto-flagged: ' || array_to_string(v_existing.flags, ', ') end
  from recipients r where r.recipient_id = v_recipient;

  return query select v_existing.letter_id, r.recipient_name, r.slug,
                      v_existing.ornament_type, v_existing.ornament_color, v_existing.ornament_seed, false
               from recipients r where r.recipient_id = v_recipient;
end $$;

-- Public read helpers (approved-only) -----------------------------------
create or replace function public.search_trees(p_q text, p_limit int default 8)
returns table (recipient_name text, slug text, letter_count bigint)
language sql stable security definer set search_path = public, extensions as $$
  select t.recipient_name, t.slug, t.letter_count
  from public_trees t
  where p_q <> ''
    and (t.normalized_name like '%' || p_q || '%' or similarity(t.normalized_name, p_q) > 0.3)
  order by (t.normalized_name like p_q || '%') desc,
           similarity(t.normalized_name, p_q) desc,
           t.recipient_name
  limit least(greatest(p_limit, 1), 20);
$$;

create or replace function public.recent_trees(p_limit int default 12)
returns table (recipient_name text, slug text, letter_count bigint)
language sql stable security definer set search_path = public as $$
  select t.recipient_name, t.slug, t.letter_count
  from public_trees t
  order by t.last_decorated_at desc
  limit least(greatest(p_limit, 1), 48);
$$;

create or replace function public.public_stats()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'letters',   (select count(*) from letters where moderation_status in ('pending','approved')),
    'trees',     (select count(*) from public_trees),
    'ornaments', (select count(*) from public_ornaments)
  );
$$;

create or replace function public.random_letter(p_exclude uuid default null)
returns table (letter_id uuid, letter_category text, letter_content text,
               ornament_type text, ornament_color text, ornament_seed int,
               recipient_name text, slug text)
language sql volatile security definer set search_path = public as $$
  select o.letter_id, o.letter_category, o.letter_content,
         o.ornament_type, o.ornament_color, o.ornament_seed,
         r.recipient_name, r.slug
  from public_ornaments o
  join recipients r on r.recipient_id = o.recipient_id
  where p_exclude is null or o.letter_id <> p_exclude
  order by random()
  limit 1;
$$;

-- Moderation ------------------------------------------------------------
create or replace function public.moderate_letter(p_letter uuid, p_action text, p_admin uuid, p_note text default null)
returns public.letters
language plpgsql security definer set search_path = public as $$
declare
  v_old letters;
  v_new letters;
  v_status moderation_status;
  v_admin_name text;
  v_recipient text;
begin
  select * into v_old from letters where letter_id = p_letter for update;
  if not found then raise exception 'letter_not_found'; end if;

  v_status := case p_action
    when 'approve' then 'approved'::moderation_status
    when 'reject'  then 'rejected'::moderation_status
    when 'archive' then 'archived'::moderation_status
    when 'restore' then 'pending'::moderation_status
    when 'note'    then v_old.moderation_status
    else null end;
  if v_status is null then raise exception 'invalid_action'; end if;

  update letters set
    moderation_status = v_status,
    approved_at       = case when v_status = 'approved' then coalesce(approved_at, now()) else approved_at end,
    reviewed_at       = case when p_action = 'note' then reviewed_at else now() end,
    reviewed_by       = case when p_action = 'note' then reviewed_by else p_admin end,
    moderation_note   = case when p_note is not null and btrim(p_note) <> '' then p_note else moderation_note end
  where letter_id = p_letter
  returning * into v_new;

  select username into v_admin_name from admins where admin_id = p_admin;
  select recipient_name into v_recipient from recipients where recipient_id = v_old.recipient_id;

  insert into moderation_history (letter_id, recipient_name, admin_id, admin_username, action, from_status, to_status, note)
  values (p_letter, v_recipient, p_admin, v_admin_name, p_action, v_old.moderation_status, v_status, nullif(btrim(coalesce(p_note, '')), ''));

  return v_new;
end $$;

create or replace function public.delete_letter(p_letter uuid, p_admin uuid, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_old letters; v_admin_name text; v_recipient text;
begin
  select * into v_old from letters where letter_id = p_letter for update;
  if not found then raise exception 'letter_not_found'; end if;
  select username into v_admin_name from admins where admin_id = p_admin;
  select recipient_name into v_recipient from recipients where recipient_id = v_old.recipient_id;
  insert into moderation_history (letter_id, recipient_name, admin_id, admin_username, action, from_status, note)
  values (p_letter, v_recipient, p_admin, v_admin_name, 'delete', v_old.moderation_status,
          nullif(btrim(coalesce(p_reason, '')), ''));
  delete from letters where letter_id = p_letter;   -- history row keeps a record (letter_id → null)
end $$;

create or replace function public.admin_stats()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'total',          (select count(*) from letters),
    'pending',        (select count(*) from letters where moderation_status = 'pending'),
    'approved',       (select count(*) from letters where moderation_status = 'approved'),
    'rejected',       (select count(*) from letters where moderation_status = 'rejected'),
    'archived',       (select count(*) from letters where moderation_status = 'archived'),
    'flagged_pending',(select count(*) from letters where moderation_status = 'pending' and cardinality(flags) > 0),
    'recipients',     (select count(*) from recipients),
    'trees',          (select count(*) from public_trees),
    'today',          (select count(*) from letters where submission_date > now() - interval '24 hours')
  );
$$;

-- Recipient management --------------------------------------------------
create or replace function public.admin_recipients(p_q text default '')
returns table (recipient_id uuid, recipient_name text, normalized_name text, slug text, date_created timestamptz,
               approved bigint, pending bigint, total bigint)
language sql stable security definer set search_path = public as $$
  select r.recipient_id, r.recipient_name, r.normalized_name, r.slug, r.date_created,
         count(l.letter_id) filter (where l.moderation_status = 'approved'),
         count(l.letter_id) filter (where l.moderation_status = 'pending'),
         count(l.letter_id)
  from recipients r
  left join letters l on l.recipient_id = r.recipient_id
  where coalesce(p_q, '') = '' or r.normalized_name like '%' || p_q || '%'
  group by r.recipient_id
  order by r.recipient_name
  limit 500;
$$;

create or replace function public.possible_duplicate_recipients()
returns table (a_id uuid, a_name text, b_id uuid, b_name text, score real)
language sql stable security definer set search_path = public, extensions as $$
  select a.recipient_id, a.recipient_name, b.recipient_id, b.recipient_name,
         similarity(a.normalized_name, b.normalized_name)
  from recipients a
  join recipients b on a.recipient_id < b.recipient_id
   and a.normalized_name % b.normalized_name
  where similarity(a.normalized_name, b.normalized_name) >= 0.45
     or replace(a.normalized_name, ' ', '') = replace(b.normalized_name, ' ', '')
  order by 5 desc
  limit 30;
$$;

create or replace function public.merge_recipients(p_source uuid, p_target uuid, p_admin uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_src recipients; v_tgt recipients; v_admin_name text;
begin
  if p_source = p_target then raise exception 'same_recipient'; end if;
  select * into v_src from recipients where recipient_id = p_source for update;
  if not found then raise exception 'source_not_found'; end if;
  select * into v_tgt from recipients where recipient_id = p_target for update;
  if not found then raise exception 'target_not_found'; end if;

  update letters set recipient_id = p_target where recipient_id = p_source;
  update recipient_aliases set recipient_id = p_target where recipient_id = p_source;
  insert into recipient_aliases (slug, recipient_id) values (v_src.slug, p_target)
  on conflict (slug) do update set recipient_id = excluded.recipient_id;
  delete from recipients where recipient_id = p_source;

  select username into v_admin_name from admins where admin_id = p_admin;
  insert into moderation_history (recipient_name, admin_id, admin_username, action, note)
  values (v_tgt.recipient_name, p_admin, v_admin_name, 'merge',
          format('Merged "%s" (/tree/%s) into "%s" (/tree/%s)', v_src.recipient_name, v_src.slug, v_tgt.recipient_name, v_tgt.slug));
end $$;

create or replace function public.rename_recipient(p_recipient uuid, p_name text, p_admin uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_old text; v_admin_name text;
begin
  select recipient_name into v_old from recipients where recipient_id = p_recipient for update;
  if not found then raise exception 'recipient_not_found'; end if;
  update recipients set recipient_name = p_name where recipient_id = p_recipient;  -- slug stays the same
  select username into v_admin_name from admins where admin_id = p_admin;
  insert into moderation_history (recipient_name, admin_id, admin_username, action, note)
  values (p_name, p_admin, v_admin_name, 'rename', format('Renamed "%s" to "%s"', v_old, p_name));
end $$;

-- ── Privileges: only the server (service_role) may touch anything ───
revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
grant  all on all tables    in schema public to service_role;
grant  all on all sequences in schema public to service_role;
grant  execute on all functions in schema public to service_role;

alter default privileges in schema public revoke all on tables    from anon, authenticated;
alter default privileges in schema public revoke all on functions from public, anon, authenticated;

-- ════════════════════════════════════════════════════════════════════
--  CREATE YOUR FIRST COUNCIL ADMIN (run separately, with your own values):
--
--    select public.create_admin('csc-admin', 'a-long-strong-password');
--
--  Change a password later:
--    select public.set_admin_password('csc-admin', 'a-new-long-password');
-- ════════════════════════════════════════════════════════════════════

-- ════════════════════════════════════════════════════════════════════
--  Sender safety (anonymous sender tags, blocking, encrypted network
--  records). Same content as supabase/migration-002-sender-safety.sql.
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

-- Device ID tag + rough location (same as migration-003-device-and-location.sql)
alter table public.sender_records add column if not exists device_tag text;
alter table public.sender_records add column if not exists location_encrypted text;
create index if not exists sender_records_device on public.sender_records (device_tag);

-- Optional sign-off name (same as migration-004-signoff.sql)
alter table public.letters add column if not exists signoff_name text
  check (signoff_name is null or char_length(signoff_name) between 1 and 40);

create or replace view public.public_ornaments as
  select l.letter_id, l.recipient_id, l.letter_category, l.letter_content,
         l.ornament_type, l.ornament_color, l.ornament_seed, l.approved_at,
         l.signoff_name
  from public.letters l
  where l.moderation_status = 'approved';
