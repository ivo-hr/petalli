-- Petalli 0.4.0: saved Wellness tips sync
-- Run once in Supabase → SQL Editor, after 0001_init.sql and 0002_push.sql,
-- BEFORE deploying 0.4.0 (until then the cloud rejects saved-tip rows; the
-- rest of sync keeps working).
--
-- Saved tips travel as their own encrypted record kind, 'saved_tip', one row
-- per tip, so saving on two devices merges per tip. Like every other row the
-- payload is AES-GCM ciphertext; the server only learns that the kind exists.
-- Nothing else changes: no new table, no new policy, no data touched.

alter table public.encrypted_records
  drop constraint if exists encrypted_records_kind_check;

alter table public.encrypted_records
  add constraint encrypted_records_kind_check
  check (kind in ('daily_log', 'cycle_event', 'custom_symptom', 'prefs', 'saved_tip'));
