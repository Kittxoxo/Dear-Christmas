-- Migration 003 · Device ID tag + rough location (run once in Supabase → SQL Editor)
-- device_tag: one-way code of a random ID saved in the sender's browser
--             (links letters from the same phone even when the network changes)
-- location_encrypted: city/region from the network address, encrypted by the website
-- Same 45-day deletion as the rest of sender_records.
alter table public.sender_records add column if not exists device_tag text;
alter table public.sender_records add column if not exists location_encrypted text;
create index if not exists sender_records_device on public.sender_records (device_tag);
