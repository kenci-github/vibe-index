# Architecture — Vibe Index

## Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 App Router + TypeScript, React 18 |
| Styling | Tailwind CSS 3; Radix Dialog for the bottom sheet |
| Database | Supabase (PostgreSQL). Browser and pages read with the publishable key; API routes write with the service role key |
| Search | Claude Haiku turns the query into tags; keyword matching is the fallback |
| Bookmarks and city | `localStorage` — no auth, anonymous |
| Analytics | Supabase `events` table, through `/api/events` |
| Hosting | Vercel |
| Fonts | Cormorant Garamond (display) and DM Sans (body), via `next/font/google` |
| Tests | Playwright; CI runs type check, lint, build and tests |

---

## Directory Structure

```
app/
  layout.tsx            Root layout — fonts, metadata, TopNav, BottomNav, service worker
  globals.css           Tailwind base, colour and layout variables, sheet animation
  page.tsx              Home — server component, fetches cities and the first page of places
  place/[id]/page.tsx   Place detail — server component, metadata and related places
  saved/page.tsx        Saved — renders SavedPlaces
  submit/page.tsx       Submit — fetches cities, renders SubmitForm
  api/
    search/route.ts     GET  — search text → tags → ranked places
    submit/route.ts     POST — validates and stores a place submission
    events/route.ts     POST — validates and stores an analytics event
  error.tsx, loading.tsx, not-found.tsx
  global-error.tsx      Shown when the root layout itself crashes
  fonts.ts              Fonts shared by layout.tsx and global-error.tsx
  icon.tsx, apple-icon.tsx, opengraph-image.tsx   Generated images
  manifest.ts, robots.ts, sitemap.ts

components/
  HomeClient.tsx        Client — city, filters, search, feed and "Load more places"
  VideoEmbed.tsx        Client — tap-to-play TikTok, Instagram or YouTube player
  actions/              BackLink, BookmarkButton, ShareButton
  filters/              CitySelector, CityHero, FilterSheet, CategoryChips, MoodSentence,
                        ActiveTags, VibeSearch, InterpretationStrip
  forms/                SubmitForm
  layout/               BottomNav (below lg), TopNav + TopNavSearch (lg and up),
                        ServiceWorkerRegistration
  places/               PlaceCard, PlaceGrid, PlaceRow, PlaceImage, SkeletonCard, SavedPlaces,
                        BookingCTA, CreatorAttribution, FeedMessage, PlaceViewTracker
  ui/                   sheet (Radix Dialog), FilterPill, CuratedBadge

lib/
  db/supabase.ts        Public client + named query functions
  db/admin.ts           Service role client, server only
  storage/bookmarks.ts  Bookmarks and selected city in localStorage, with hooks
  constants/            tags, categories, flags
  filters.ts            Filters to and from the URL; PAGE_SIZE
  search/keywords.ts    Keyword search and the "interpreted as" text
  analytics/            logEvent() and the session id
  validation.ts         Shared link, email and id checks
  video.ts              Video link → player URL
  utils.ts              cn() (clsx + tailwind-merge)

types/index.ts          Place, City, Country, ActiveFilters; tag types derive from lib/constants
public/sw.js            Service worker
scripts/db/             schema.sql, migrations, restore and backup SQL
tests/e2e/              Playwright tests
```

---

## Rendering Pattern

```
User visits /?taste=cozy
└── app/page.tsx (Server Component)
    ├── parseFilters(searchParams) — drops unknown tags
    ├── getCities(), cached for an hour, and getPlaces(filters, 0, 20)
    └── renders <HomeClient cities initial initialHref /> in <Suspense>
            (required for useSearchParams)

HomeClient mounts
└── reads the saved city from localStorage
    └── if one is set, fetches the feed again for that city

User changes a filter
└── applyFilters → history.replaceState (no server round trip)
    └── useSearchParams updates → getPlaces() runs in the browser

User searches
└── URL becomes /?q=...
    ├── the search form logs search_submitted, so Back or a reload does not log again
    └── GET /api/search?q=&city_id= → ranked places

User opens a place
└── app/place/[id]/page.tsx (Server Component), built on the first visit and reused for an hour
    ├── getPlaceById(id) — null gives a 404; an outage throws to error.tsx
    ├── getRelatedPlaces, getSameVibePlaces, getTasteAffinityPlaces in parallel
    └── PlaceViewTracker logs listing_viewed

User taps Back on a place
└── BackLink returns to the last list, kept in sessionStorage
```

---

## Filtering

Tags sit in three Postgres enum arrays: `taste_tags`, `intent_tags` and `moment_tags`.
Each type has its own URL parameter, and `parseFilters` keeps only the values that type allows,
so a tag never reaches the wrong column (Postgres rejects that with `22P02`).

`getPlaces` in `lib/db/supabase.ts` combines everything with AND. A place must have every selected tag:

```ts
if (filters.cityId) query = query.eq('city_id', filters.cityId)
if (filters.category && filters.category !== 'all') query = query.eq('category', filters.category)
if (filters.tasteTags.length) query = query.contains('taste_tags', filters.tasteTags)
if (filters.intentTags.length) query = query.contains('intent_tags', filters.intentTags)
if (filters.momentTags.length) query = query.contains('moment_tags', filters.momentTags)
```

Results are ordered by `featured`, `created_at`, then `id`. The `id` keeps pages from overlapping,
because many rows share a `created_at`.

---

## Search

1. Claude Haiku picks tags, a category and whether the visitor wants somewhere quiet.
2. If there is no API key, the call fails or it takes over 4 seconds, `parseVibeQuery` does it from keywords.
3. The route loads up to 200 active places, then ranks them: places named in the query first, then by matching tags. It returns 20 at most.

The route is a GET with a cache header, so the CDN can answer repeat searches without another Claude call.
Search and filters don't combine.

---

## Writes

The browser never writes to Supabase directly.

| Route | Table | Checks |
|-------|-------|--------|
| `/api/submit` | `place_submissions` | Hidden honeypot field, required fields, lengths, `http(s)` links, TikTok/Instagram/YouTube hosts |
| `/api/events` | `events` | 4 KB limit, known event types, known tags and categories |

The code has no rate limiting on either route. Row level security is on for both tables with no public policies.
See `scripts/db/schema.sql`.

---

## Caching and Offline

- City list on Home, the submit page and the sitemap refresh hourly.
- The service worker runs in production only. Static files are cache-first; pages and images are network-first with a cached copy as fallback. It never stores `/api/` responses or errors.

---

## Security Headers

`next.config.ts` sets the Content Security Policy and other headers. A new image host, video player or
third-party script has to be allowed there, and image hosts also in `images.remotePatterns`.

---

## Design Tokens

Defined in `tailwind.config.ts` and `app/globals.css`.

| Token | Value |
|-------|-------|
| Accent | `#C4622D` |
| Accent ink (text, and buttons with white text) | `#A84E1F` |
| Background | `#FAF9F7` |
| Foreground | `#1A1814` |
| Border | `#E6DFD9` |
| Primary width | 390px (mobile-first) |
| Desktop layout | `lg` (1024px): TopNav and a 252px filter sidebar |
| Bottom nav height | 60px plus the safe area |

---

## Key Constraints

- No stars, ratings, or review UI — ever
- Bottom tab nav on mobile (no hamburger); TopNav at `lg` and up
- `'use client'` only where browser APIs or state are needed
- Tailwind only — no inline styles, except in the generated images
- The service role key stays in API routes; the browser only reads
