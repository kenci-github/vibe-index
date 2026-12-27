-- P10.1 — Close public access that only the server should have
-- Deploy the app version that writes events with the service role key BEFORE running this.
-- Safe to re-run. Deletes no rows and no tables.

BEGIN;

-- 1. The API routes write with the service role key, which bypasses RLS.
--    These policies only let the public key skip the routes' validation.
DROP POLICY IF EXISTS "anon can submit places" ON place_submissions;
DROP POLICY IF EXISTS "anon can insert events" ON events;
DROP POLICY IF EXISTS "waitlist_insert_anon"   ON waitlist;

-- 2. These had RLS off, so the public key could read, change and delete every row.
--    The app uses none of them; no policies means server and dashboard only.
ALTER TABLE IF EXISTS submissions            ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS saved_places           ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS places_backup_20240301 ENABLE ROW LEVEL SECURITY;

-- 3. Make the view obey the row rules on places, so inactive places stay hidden
ALTER VIEW places_with_location SET (security_invoker = true);

COMMIT;

-- Verify: every table shows true, and only three SELECT policies remain
SELECT relname, relrowsecurity FROM pg_class
WHERE relnamespace = 'public'::regnamespace AND relkind = 'r' ORDER BY relname;
SELECT tablename, policyname, cmd FROM pg_policies WHERE schemaname = 'public' ORDER BY tablename;
