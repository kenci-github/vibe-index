-- P10.2 — Take write rights away from the public key
-- Row security already blocks these writes. This is the second lock, for a table created without it.
-- Safe to re-run. Deletes no rows and no tables. The API routes use the service role key, so they are not affected.

BEGIN;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

-- Tables created later by the role that runs this script (postgres in the SQL Editor) start without write rights
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLES FROM anon, authenticated;

COMMIT;

-- Verify: returns no rows
SELECT grantee, table_name, privilege_type FROM information_schema.role_table_grants
WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated')
  AND privilege_type IN ('INSERT', 'UPDATE', 'DELETE', 'TRUNCATE');
