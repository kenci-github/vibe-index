# CLAUDE.md — Vibe Index

## What This Is
Mobile-first web app for vibe-based place discovery. TikTok Discover meets
Airbnb Experiences. Users find places by mood/moment, not category.
Global multi-city app — London, NYC, Tokyo, Paris, Berlin, Milan, Toronto, Melbourne, Mexico City, Rio.

## Stack
- Next.js 16 App Router + TypeScript
- Tailwind CSS; the only shadcn/ui component left is components/ui/sheet.tsx
- Supabase (PostgreSQL) — places data, read-only via the publishable key; only API routes write, with the service role key
- Claude Haiku — turns search text into tags in /api/search
- localStorage — anonymous bookmarks + selected city, no auth
- Vercel — hosting
- Supabase `events` table — analytics, written through /api/events (PostHog is not wired up)

## Always Do First
Invoke the impeccable skill before writing any frontend code, every session, no exceptions. Do not also load frontend-design.

## Reference Images
If a reference image is provided: match layout, spacing, typography, and color exactly. Swap in placeholder content (images via https://placehold.co/, generic copy). Do not improve or add to the design.
If no reference image: design from scratch with high craft (see guardrails below).
Screenshot your output, compare against reference, fix mismatches, re-screenshot. Do at least 2 comparison rounds. Stop only when no visible differences remain or user says so.

## Hard Rules
- Mobile-first. 390px is primary. Scale up, never down.
- Server components by default. 'use client' only for state/browser APIs.
- Accent: #C4622D (burnt terracotta). Background: #FAF9F7 (warm off-white). Display font: Cormorant Garamond. Body font: DM Sans.
- No stars, ratings, or review UI. Ever.
- Bottom tab nav only. No hamburger menus. (TopNav replaces it at `lg` and up.)
- Tailwind only. No inline styles. (Exception: the generated images app/icon.tsx, app/apple-icon.tsx and app/opengraph-image.tsx.)

## Env Variables
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=   ← use this (not ANON_KEY)
SUPABASE_SERVICE_ROLE_KEY=                      ← server only; /api/submit and /api/events need it
ANTHROPIC_API_KEY=                              ← server only; search falls back to keywords without it
NEXT_PUBLIC_BASE_URL=                           ← production URL for OG tags (e.g. https://vibeindex.app)

## Key Files
/types/index.ts                    — canonical TypeScript types (Place, City, Country, ActiveFilters)
/lib/db/supabase.ts                — public Supabase client + named query functions
/lib/db/admin.ts                   — service role client, server only
/lib/storage/bookmarks.ts          — bookmarks and selected city in localStorage, with hooks
/lib/constants/tags.ts             — tag arrays; the tag types derive from them
/lib/constants/categories.ts       — category list; the category type derives from it
/lib/filters.ts                    — reads and writes filters in the URL; PAGE_SIZE
/lib/search/keywords.ts            — keyword search, used when Claude is unavailable or slow
/lib/validation.ts                 — shared link, email and id checks
/lib/video.ts                      — turns a video link into the platform's player URL
/lib/analytics/events.ts           — event types + logEvent()
/components/HomeClient.tsx         — client home: city, filters, search and feed
/components/VideoEmbed.tsx         — tap-to-play video (TikTok/IG/YouTube)
/components/places/PlaceCard.tsx   — main card component
/components/places/PlaceGrid.tsx   — feed grid + skeletons
/components/places/BookingCTA.tsx  — booking/contact CTA button variants
/components/filters/               — CitySelector, FilterSheet, CategoryChips, VibeSearch and the other filter controls
/components/forms/SubmitForm.tsx   — place submission form
/components/layout/                — BottomNav (mobile), TopNav (desktop)
/app/api/                          — search, submit, events
/scripts/db/                       — schema.sql (full schema), migrations, restore and backup SQL
/tests/e2e/                        — Playwright tests

## Implementation Plan
Full phase delivery plan: docs/implementation/revised-mvp-plan.md
Current phase prompts:    docs/implementation/phase-implementation-prompts.md
                          docs/implementation/phase-6-10-prompts.md
Execute phases in the order defined in Section 4 of the revised plan.

## Data Model (Supabase)

### Tables
Full schema: scripts/db/schema.sql
- `countries` — id (uuid), name (text), code (char 2)
- `cities` — id (uuid), name (text), country_id (uuid FK), tagline (text), hero_image_url (text), active (bool)
- `places` — id, name, city (text legacy), city_id (uuid FK), neighbourhood, description,
             thumbnail_url, taste_tags[], intent_tags[], moment_tags[], category,
             tiktok_url, google_maps_url, booking_url, cta_type, featured (bool), active,
             creator_handle, creator_platform
- `place_submissions` — id, place_name, city_id, vibe_description, booking_url, social_url,
             submitter_email, status, created_at. Server only.
- `events` — id, session_id, event_type, place_id, city_id, category, tag arrays, search_query,
             cta_type, metadata, created_at. Server only.

### View: `places_with_location`
Joins places → cities → countries. Exposes city_name, city_tagline, city_hero_image_url, city_active, country_name, country_code.
All place queries target this view (never `places` directly).

## Tag Enums
taste_tags:  sexy, cozy, chic, loud, dim, kinetic, earthy, elegant, stylish, playful, intimate
intent_tags: date, solo, group, chill, brunch, spa, manicure, dessert, late-night, girls-night, solo-reset
moment_tags: before-dinner, rainy-day, late-night, sunday-morning, after-shopping
category:    food, drink, cafe, spa, wellness, hair, nails, dental, fitness, nightlife, shopping, experience (one per place)

## Filtering Logic
- City: `.eq('city_id', ...)` — exact match
- Category: `.eq('category', ...)` — one at a time
- Tags: `.contains(column, [...])` — AND within a tag type (must have all selected tags)
- City, category and each tag type combine as AND conditions
- Clear resets tags and category (not city)
- Tags and category live in the URL (?taste=cozy,chic&intent=date&category=cafe) for shareable links; city lives in localStorage

## Search
- URL: `/?q=...`. Search and filters don't combine; changing a filter leaves the search
- `GET /api/search?q=&city_id=` — GET so the CDN can cache it
- Claude Haiku extracts tags; if it takes over 4 seconds, fails or has no API key, lib/search/keywords.ts does it instead
- Results: places named in the query first, then by number of matching tags, 20 at most
- A city named in the query limits the tag matches to that city (nicknames: `CITY_NICKNAMES` in the route)

## Pagination
- Supabase `.range(offset, offset + limit - 1)` — 20 places per page (`PAGE_SIZE` in lib/filters.ts)
- app/page.tsx renders the first page on the server; `loadMore()` in HomeClient fetches the rest
- "Load more places" button at the bottom of the feed
- Order: `featured` desc, `created_at` desc, then `id`. Keep `id`: many rows share a created_at, and pages overlap without it

## BookingCTA Types
cta_type enum values and behaviour:
- `whatsapp`   → wa.me/{number} link with a prefilled message; booking_url holds the number
- `opentable`  → opentable.com/... link
- `fresha`     → fresha.com/... link
- `website`    → generic external link
- `phone`      → tel: link; booking_url holds the number
- `instagram`  → instagram.com/{handle}; booking_url holds the handle or a full link

## Video Embeds
- VideoEmbed.tsx handles TikTok, Instagram Reels, YouTube Shorts
- Default state: thumbnail image + play button overlay (no iframe loaded)
- On play tap: load the platform's player iframe, remove overlay
- lib/video.ts turns a video link into the platform's player URL; other links open externally
- Always reserve aspect-ratio: 9/16 container to prevent layout shift

## localStorage Keys
- `vibe_bookmarks` — JSON array of bookmarked place IDs
- `vibe-index-city` — selected city ID string (or absent = Explore Everywhere)
- `vibe-session-id` — random ID that groups analytics events

## Screens
/ → Home: discover, filter (city + category + tags) and search
/place/[id] → Place detail (video embed + booking CTA + related places)
/saved → Bookmarked places (grouped by city)
/submit → Place submission form

## Analytics Events
`logEvent()` posts to /api/events, which saves to the `events` table. Allowed types are in lib/analytics/events.ts:
- city_selected · tag_applied · search_submitted · listing_viewed · video_played
- bookmark_tapped · share_tapped · booking_cta_tapped

## Non-Goals (never build these)
Reviews, ratings, payments, social graph, itinerary building, vendor onboarding.
Auth is deferred — add only when cloud-sync of saves is needed.

## Build Priority
The original P0–P2 list is built, except:
- Supabase Auth magic link + cloud-synced saved places — deferred, see Non-Goals
- PostHog — replaced by the `events` table

## Session Log
Later work is in docs/changelog.md. Older entries can name things that have since been removed.
Session 1: [x] Scaffold + Supabase + all screens working
Session 2: [x] Tag filtering working end-to-end
Session 2+: [x] Multi-city migration — countries/cities tables, places_with_location view, CitySelector, HomeClient rewrite, TagFilter refactor, PlaceCard city/flag display,detail page location string, saved page getSavedPlaces, scripts/db/
Session 3: [x] PWA config + mobile polish — manifest, SW, icons, safe areas, overscroll, OG image
Session 4: [x] Production hardening — security headers, error boundary, OG/Twitter metadata, deploy docs
Session 5: [x] Phase 2 complete — BookingCTA, pagination, URL params, skeleton
Session 5: [x] Phase 2b — PostHog wired up (since removed; events go to Supabase)
Session 6: [x] Phase 5 complete — featured sort, city hero, related places, waitlist
Session 7: [x] UI/UX redesign — Cormorant Garamond + DM Sans, #C4622D accent, warm palette, editorial mixed grid, redesigned search/chips/cards/tags across all screens
Session 8: [x] Desktop layout fix — TopNav justify-between (nav links always right-aligned), sidebar replaced with labelled VIBE/INTENT/MOMENT wrapping pill sections, results header redesigned (bold count + tag breadcrumbs + Sort pill), e2e test selector fixes (28 pass, 1 skip)
Session 9: [x] Phase 6.1+6.2 — category layer: PlaceCategory/CategoryFilter types, girls-night/solo-reset IntentTags, lib/constants/categories.ts, category on Place + ActiveFilters, getPlaces() category filter, search API category filtering, ParsedQuery.category, KEYWORD_MAP category mappings, DB migrations (intent tags + category column + view refresh + seeded places)
Session 10: [x] /submit page — place_submissions table + RLS, /api/submit route (honeypot + full server-side validation + service role key), SubmitForm client component (CitySelector, inline errors, loading state), submit page converted to server component, inline editorial CTA card injected after 10th place card in home feed

## Design System (Redesigned — Session 7)
Accent: #C4622D — burnt terracotta
Accent ink: #A84E1F — accent for text, and for buttons with white text (AA contrast)
Background: #FAF9F7 — warm off-white
Foreground: #1A1814 — warm near-black
Display font: Cormorant Garamond — headings, wordmark, card titles (var --font-cormorant)
Body font: DM Sans — UI, labels, descriptions (var --font-dm-sans)
Card grid: 2 columns on phones, 3 from md, 4 from xl. Images are 4/5; on phones every fifth card, starting with the first, is full width at 4/3
Tag pills: bg-accent/10 text-accent-ink (filled low-opacity, not outline)
Search bar: min-height 52px, rounded-full, white with warm shadow, accent ring on focus, ✦ icon
Interpretation strip: the query in large italic display type, then a ✦ line with the result count and what was understood

## Documentation
Update files in docs folder after major milestones and updates to the project.

## Development Workflow section
- After making UI changes, always restart the Next.js dev server and clear the cache (`rm -rf .next && npm run dev`) before verifying changes visually or with Playwright.
## Project Overview
- This is a TypeScript project. Always maintain type safety and use TypeScript idioms when editing or creating files.
## UI/Design Work section
- When the user shares a design screenshot for comparison, ask clarifying questions about specific elements BEFORE making changes. List what you observe and confirm priorities.
