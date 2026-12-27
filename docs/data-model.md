# Data Model — Vibe Index

The database is Supabase (PostgreSQL). The full SQL, with defaults, indexes and access rules, is in
[`scripts/db/schema.sql`](../scripts/db/schema.sql).

Primary keys are `uuid`. Every table has a `created_at` timestamp.

---

## Table: `places`

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | Primary key |
| `name` | `text` | Required |
| `city` | `text` | Required but legacy; the app filters on `city_id` |
| `city_id` | `uuid` | → `cities`. A place without one doesn't appear in the app |
| `neighbourhood` | `text` | nullable, e.g. Shoreditch |
| `description` | `text` | nullable, short copy |
| `thumbnail_url` | `text` | nullable, public image URL |
| `taste_tags` | `taste_tag[]` | Postgres enum array |
| `intent_tags` | `intent_tag[]` | Postgres enum array |
| `moment_tags` | `moment_tag[]` | Postgres enum array |
| `category` | `text` | nullable, one per place, see [Fixed Values](#fixed-values) |
| `tiktok_url` | `text` | nullable |
| `google_maps_url` | `text` | nullable |
| `booking_url` | `text` | nullable. Holds a number for `whatsapp` and `phone`, a handle for `instagram`, otherwise a link |
| `cta_type` | `text` | nullable, picks the booking button |
| `creator_handle` | `text` | nullable |
| `creator_platform` | `text` | nullable |
| `featured` | `boolean` | true = sorted first |
| `active` | `boolean` | false = hidden from app |
| `created_at` | `timestamptz` | |

---

## Table: `countries`

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | Primary key |
| `name` | `text` | Unique |
| `code` | `char(2)` | Unique, e.g. GB |
| `created_at` | `timestamptz` | |

## Table: `cities`

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | Primary key |
| `name` | `text` | Unique within a country |
| `country_id` | `uuid` | → `countries` |
| `tagline` | `text` | nullable |
| `hero_image_url` | `text` | nullable |
| `active` | `boolean` | false = left out of the city list. Its places still show in the feed |
| `created_at` | `timestamptz` | |

---

## Table: `place_submissions`

Places suggested through `/submit`. Server only.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | Primary key |
| `place_name` | `text` | Required |
| `city_id` | `uuid` | → `cities` |
| `vibe_description` | `text` | nullable |
| `booking_url` | `text` | nullable |
| `social_url` | `text` | nullable; TikTok, Instagram or YouTube |
| `submitter_email` | `text` | Required |
| `status` | `text` | `pending` (default), `approved` or `rejected` |
| `created_at` | `timestamptz` | |

## Table: `events`

Analytics. Server only. The allowed event types are in `lib/analytics/events.ts`; the API route checks them, not the database.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | Primary key |
| `session_id` | `text` | Random ID from the visitor's browser |
| `event_type` | `text` | Required |
| `place_id` | `uuid` | nullable, → `places` |
| `city_id` | `uuid` | nullable, → `cities` |
| `category` | `text` | nullable |
| `taste_tags`, `intent_tags`, `moment_tags` | `text[]` | nullable. Plain text here, not the enums |
| `search_query` | `text` | nullable |
| `cta_type` | `text` | nullable |
| `metadata` | `jsonb` | nullable |
| `created_at` | `timestamptz` | |

---

## View: `places_with_location`

Every column of `places`, plus `city_name`, `city_tagline`, `city_hero_image_url`, `city_active`,
`country_name` and `country_code`. The app reads places only through this view.

It is a `security_invoker` view, so it obeys the row rules on the tables beneath it. Without that,
the public key could read inactive places through it.

---

## Tag Enums

The same values are listed in `lib/constants/tags.ts`. Change both together.

### `taste_tag` — the vibe/atmosphere
```
sexy · cozy · chic · loud · dim · kinetic
earthy · elegant · stylish · playful · intimate
```

### `intent_tag` — what you're doing
```
date · solo · group · chill · brunch · spa
manicure · dessert · late-night · girls-night · solo-reset
```

### `moment_tag` — when / the occasion
```
before-dinner · rainy-day · late-night
sunday-morning · after-shopping
```

---

## Fixed Values

These `places` columns are `text` with a check constraint, not enums. Categories are also listed in
`lib/constants/categories.ts`.

| Column | Values |
|--------|--------|
| `category` | food, drink, cafe, spa, wellness, hair, nails, dental, fitness, nightlife, shopping, experience |
| `cta_type` | whatsapp, opentable, fresha, website, phone, instagram |
| `creator_platform` | tiktok, instagram, youtube |

---

## Filtering Logic

City, category and tags combine with AND. A place must have **every** selected tag, within a tag type
and across types. Each tag goes to its own enum column, because Postgres rejects a value the enum doesn't have.

The query is `getPlaces` in `lib/db/supabase.ts`; [architecture.md](architecture.md#filtering) explains it.

---

## Function: `get_taste_affinity`

`get_taste_affinity(source_place_id uuid, result_limit int DEFAULT 6)` returns `id` and `score` for the
"Others also loved" row on a place page.

It takes the sessions that viewed the source place, collects the taste tags on all their events, and scores
other active places by how many of those tags they have. With no matching events it returns nothing.

It is `SECURITY DEFINER`, because the public key can't read `events`. Callers get only place IDs and scores.
It isn't in `schema.sql`: see [`migrate-p8-3-taste-affinity.sql`](../scripts/db/migrate-p8-3-taste-affinity.sql).

---

## Access Rules

Row level security is on for every table.

| Table | Public key | Service role key |
|-------|------------|------------------|
| `countries`, `cities` | Read | Full access |
| `places` | Read, active rows only | Full access |
| `place_submissions`, `events` | None | Full access |

The app writes only through `/api/submit` and `/api/events`, which check the input and use the service role key.
That key bypasses row level security, so it must stay on the server.

---

## TypeScript Types

`Place`, `City`, `Country` and `ActiveFilters` are defined in `types/index.ts`. `Place` describes a row of
`places_with_location`, without `city_tagline`, `city_hero_image_url` and `city_active`.
The tag and category types derive from the arrays in `lib/constants/`.
