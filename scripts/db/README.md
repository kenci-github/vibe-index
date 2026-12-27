# Database Scripts

Run all scripts in the **Supabase SQL Editor** (Dashboard → SQL Editor → New Query).

## New database

Run `schema.sql`, then `migrate-p8-3-taste-affinity.sql`, then restore the rows from a Supabase backup.
The other `migrate-*` files are history: the live database already has them, except
`migrate-p10-2-revoke-writes.sql`, which still has to run there.

## Files

### `schema.sql`
Every table, index, view and access rule the app uses. Update it whenever a migration changes the structure.

### `migrate-p10-1-lock-down.sql`
Removes public write access and hides inactive places. Run on the live database on 2026-12-27. It is safe to re-run.
On another database, deploy the app first: older versions write events with the public key.

### `migrate-p10-2-revoke-writes.sql`
Removes the public key's insert, update and delete rights on every table, now and for new tables.
Not yet run on the live database. It is safe to re-run.

## Notes

- The app queries `places_with_location` exclusively (never `places` directly).
- Row Level Security: every table has it on. Only `places`, `cities` and `countries` have a public policy, and it is read-only.
- The `city` text column on `places` is kept for legacy compatibility; `city_id` is the FK used for filtering.
