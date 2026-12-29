# Changelog — Vibe Index

## Session 1 — Scaffold (2026-03-01)

### Added
- Next.js 15 App Router project with TypeScript, Tailwind CSS, Geist font
- `lib/supabase.ts` — Supabase client using publishable key with anon key fallback
- `lib/types.ts` — `Place` TypeScript interface matching Supabase schema
- `lib/tags.ts` — `TASTE_TAGS`, `INTENT_TAGS`, `MOMENT_TAGS` constants and `TAG_GROUPS`
- `lib/bookmarks.ts` — `getBookmarkIds`, `isBookmarked`, `toggleBookmark` via localStorage
- `lib/utils.ts` — `cn()` utility (clsx + tailwind-merge)
- `components/BottomNav.tsx` — fixed bottom nav with Discover and Saved tabs
- `components/TagFilter.tsx` — horizontally scrollable tag pill bar, grouped by category
- `components/PlaceCard.tsx` — place card with thumbnail, name, neighbourhood, tags
- `components/BookmarkButton.tsx` — client-side bookmark toggle persisted to localStorage
- `components/HomeClient.tsx` — client wrapper syncing tag selection to URL search params
- `components/ShareButton.tsx` — uses `navigator.share` or clipboard fallback
- `components/ui/badge.tsx`, `components/ui/button.tsx` — shadcn UI primitives
- `app/page.tsx` — home page, server-rendered, Supabase fetch filtered by tags
- `app/place/[id]/page.tsx` — place detail page with hero image, tags, action links
- `app/saved/page.tsx` — saved places page, client-rendered from localStorage + Supabase
- `app/not-found.tsx` — global 404 page

### Fixed
- Added `autoprefixer` to devDependencies (PostCSS config referenced it but it wasn't installed)
- `searchParams` and `params` typed as `Promise<{...}>` for Next.js 15 compatibility
- Tag filtering now routes each tag to its correct enum column only, preventing
  Postgres `22P02` enum type errors when e.g. a taste tag is matched against `intent_tags`

---

## Session 2 — Tag Filtering End-to-End (2026-03-01)

### Added
- `TagFilter`: "✕ Clear" pill button appears at the left of the filter strip when ≥1 tag is active — one tap resets all filters
- `HomeClient`: result count line ("X places" / "X places for cozy, date") between filter strip and grid
- `HomeClient`: `handleClear` callback navigates to `/` inside `startTransition`

### Fixed
- `TagFilter`: replaced `style={{ width: 'max-content' }}` inline style with Tailwind `w-max` (satisfies "Tailwind only" hard rule)
- `TagFilter`: added `aria-pressed={active}` to pill buttons for screen reader state
- `HomeClient`: single `transition-opacity` wrapper now covers TagFilter + count + grid (previously only TagFilter dimmed during pending navigation)
- `HomeClient`: `transition-opacity` always present as base class so fade-in transition fires on restore as well as on pending

---

## Planned

- **Session 3** — Place detail refinements, bookmark count, share improvements
- **Session 4** — PWA manifest, offline support, mobile polish
- **Session 5** — Vercel deploy, production environment, smoke testing

---

## Site-wide improvement pass (2026-12-22)

### Added
- `MoodSentence`: the home headline is the filter ("Somewhere dim for a date, late at night")
- "Same vibe, other cities" row on place pages; tags on place pages link to the matching feed
- `BackLink` returns to the feed with its search and filters intact
- Shareable searches (`/?q=`), error states with retry, exact result counts
- `lib/filters.ts`, `lib/video.ts`; tests for search, video links and the main flows

### Changed
- One type and colour system again: Cormorant Garamond, DM Sans, `#C4622D`. `accent-ink` (`#A84E1F`) is the AA-contrast shade for text and buttons
- Home is server-rendered; city and bookmarks are read from localStorage through hooks; the URL holds filters and search
- Search ranks by tag overlap, matches place names, and ignores a category guess that has no places
- Videos use each platform's player iframe instead of injected oEmbed HTML

### Fixed
- Video players were blocked by the CSP
- Feed pages could overlap because rows share a `created_at`
- Browser Back to a filtered feed showed unfiltered places; the Back arrow now returns to Saved when you came from there
- `/api/submit` stored `javascript:` links; only `http(s)` is accepted now
- "Girls' night" chip uses the `girls-night` tag (was `loud` + `group`, which hid most matches)
- Home caches the city list for an hour instead of querying it on every visit
- Desktop city menu could ignore a choice or stay open in Safari
- Black input borders, blocked pinch zoom, unlabelled form fields, off-screen city sheet reachable by keyboard

### Removed
- Placeholder map (positions were invented), the Sort pill (did nothing), `StarRating`, `ActiveFilterBanner`
- Unused code: `/api/oembed`, `/api/cities`, `TagFilter`, `HScrollRow`, `ui/button`, `ui/badge`, `@radix-ui/react-slot`

---

## Audit fixes (2026-12-27)

### Security
- `scripts/db/migrate-p10-1-lock-down.sql`: public key can no longer write to `place_submissions`, `events` or `waitlist`, or touch `submissions`, `saved_places` and the old backup table; `places_with_location` obeys row security
- `/api/events` accepts known event types only, caps the body at 4 KB and writes with the service role key
- Next.js and other dependencies updated for known vulnerabilities

### Changed
- `/api/search` is `GET ?q=&city_id=` so the CDN can cache it; Claude gets 4 seconds before keywords answer
- Sitemap and the submit page's city list refresh hourly
- Booking, video and share events record `place_id`
- Tag and category types derive from `lib/constants`
- CI runs the unit, API and main flow tests

### Fixed
- Blocked browser storage crashed place pages
- A database outage showed "Place not found"
- Keyword search matched parts of words ("chair" as hair) and asked for loud places on quiet searches
- The submit form and API now share one link check, and accept `vt.tiktok.com`
- Service worker stored error pages and grew without limit
- App icons and share image use the brand colour
- A search answered by keywords because Claude was slow or down is no longer cached
- "Others also loved" works: its database function had a type error and had never been created
- `docs/data-model.md` matches the current database

### Added
- `scripts/db/schema.sql`: full schema for a new database

### Removed
- Unused waitlist form and routes, PostHog hook, `geist`, `class-variance-authority`

---

## Review fixes (2026-12-27)

### Fixed
- Keyword search finds singular words ("cocktail", "drink", "friend", "nail", "oyster"), and "cosy" and "pub"
- Sitemap, `robots.txt` and share previews used a dead address: `NEXT_PUBLIC_BASE_URL` is now set in Vercel

### Changed
- CI runs on Node 24, like production
- New tests: what `/api/events` stores, and that failed AI searches are not cached

### Removed
- Duplicate check in `/api/submit` that could never run

---

## Audit fixes, round 2 (2026-12-27)

### Fixed
- "DM on Instagram" opened a broken address when `booking_url` held a full link
- Search ignored a city in the query: "cozy bar in Berlin" now shows Berlin only
- Search lost a named place when the query had other words, like "Bar Basso Milan"
- `/api/submit` and the submit form reject links over 2,000 characters
- Browser tests no longer write to the live `events` table
- A search is logged once, on submit; `tag_applied` is logged only when a tag is added

### Changed
- Place pages are cached for an hour, so an edit in the database can take that long to show
- CI runs every spec, including the new `analytics.spec.ts`

### Added
- `scripts/db/migrate-p10-2-revoke-writes.sql`: takes write rights away from the public key. Run on the live database on 2026-12-29

### Removed
- `restore.sql` and `migrate-backup.sql`: running them would have dropped live city data
- `visual-verify` and `design-check` specs, which mostly took screenshots

---

## Root error page (2026-12-29)

### Added
- `app/global-error.tsx`: a branded page with a "Try again" button for when the root layout itself crashes

### Changed
- Fonts are defined in `app/fonts.ts`, shared by the layout and the root error page
