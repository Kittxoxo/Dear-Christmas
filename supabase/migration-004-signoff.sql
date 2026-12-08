-- Migration 004 · Optional sign-off name (run once in Supabase → SQL Editor)
-- Senders can stay anonymous (default) or sign their letter with a name.
alter table public.letters add column if not exists signoff_name text
  check (signoff_name is null or char_length(signoff_name) between 1 and 40);

create or replace view public.public_ornaments as
  select l.letter_id, l.recipient_id, l.letter_category, l.letter_content,
         l.ornament_type, l.ornament_color, l.ornament_seed, l.approved_at,
         l.signoff_name
  from public.letters l
  where l.moderation_status = 'approved';
