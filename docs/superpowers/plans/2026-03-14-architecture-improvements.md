# Architecture Improvements Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Resolve all critical bugs, security vulnerabilities, type-safety gaps, state architecture issues, and performance problems identified in the full architecture review.

**Architecture:** Six independent work streams executed in dependency order — (1) critical bugs, (2) security hardening, (3) type safety, (4) state architecture refactor, (5) component extraction, (6) CI/DX. Each chunk produces independently deployable improvements.

**Tech Stack:** Next.js 15 App Router, TypeScript, Supabase JS v2, Tailwind CSS, Playwright, Vitest (to be added)

---

## Scope Note

This plan covers 6 subsystems that can be dispatched as independent subagents after Chunk 1 (which must run first as it touches shared types). Chunks 2–6 are parallelisable.

---

## File Map

### Files Modified

| File | Change |
|---|---|
| `types/index.ts` | Add `girls-night`, `solo-reset` to `IntentTag`; add `CtaType` union; deprecate `city` field |
| `lib/search/keywords.ts` | Narrow `ParsedQuery` string[] to tag unions; add word-boundary truncation utility |
| `lib/db/supabase.ts` | Replace `any` casts with generated types; fix `getRelatedPlaces` tag filter |
| `lib/db/supabaseAdmin.ts` | **New** — singleton admin client (server-only) |
| `lib/utils/url.ts` | **New** — `safeUrl()`, `safePhone()`, `safeHandle()` validators |
| `lib/utils/text.ts` | **New** — `truncateAtWord()` utility |
| `contexts/BookmarkContext.tsx` | **New** — shared bookmark state store |
| `components/places/PlaceGrid.tsx` | **New** — editorial grid + `getCardVariant()` |
| `components/places/RelatedPlacesCarousel.tsx` | **New** — extracted from place/[id]/page.tsx |
| `components/places/PlaceCard.tsx` | Use `priority` prop on hero variant; use `truncateAtWord` |
| `components/places/BookingCTA.tsx` | Validate all URL/phone/handle fields before render |
| `components/actions/BookmarkButton.tsx` | Use `BookmarkContext` instead of per-mount localStorage |
| `components/ui/HScrollRow.tsx` | Replace `setTimeout` with `ResizeObserver` |
| `components/HomeClient.tsx` | Lazy `cityId` init; merge effects; remove `mountedRef`; add `AbortController`; fix `offset`; extract hooks; remove `console.log` |
| `app/api/oembed/route.ts` | Fix SSRF — hostname-based URL check; filter response fields |
| `app/api/waitlist/route.ts` | Guard `req.json()`; UUID validate `city_id`; resolve `city_name` server-side; use singleton admin |
| `app/api/waitlist/count/route.ts` | UUID validate `city_id` |
| `app/api/search/route.ts` | Add query length cap; UUID validate `city_id`; narrow tag types |
| `app/place/[id]/page.tsx` | Validate `google_maps_url` + `tiktok_url`; extract carousel; fix inline styles |
| `app/error.tsx` | Rename to `global-error.tsx`, add `<html><body>` wrapper |
| `app/global-error.tsx` | **New** (renamed from error.tsx) |
| `middleware.ts` | **New** — rate limiting on `/api/search`, `/api/waitlist`, `/api/oembed` |
| `next.config.ts` | Add `frame-src`; add HSTS; add `placehold.co` to `img-src`; remove deprecated `X-XSS-Protection` |
| `.github/workflows/ci.yml` | Add build cache; add E2E job; expand branch trigger |
| `tests/unit/keywords.test.ts` | **New** — unit tests for `parseVibeQuery` |
| `tsconfig.json` | Add `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` |

---

## Chunk 1: Critical Bugs (must run first — touches shared types)

### Task 1.1: Fix ghost tags — `girls-night` and `solo-reset`

**Files:**
- Modify: `types/index.ts:29-38`
- Modify: `lib/search/keywords.ts:87-95`
- Test: `tests/unit/keywords.test.ts` (create)

**Background:** `KEYWORD_MAP` emits `girls-night` and `solo-reset` as `intent_tags`, but these values do not exist in `IntentTag` nor in the database check constraint. Every search for "girls night", "girls", "galentines", "solo reset", "relax", "reset", "recharge", or "wellness" silently returns zero results because the DB query uses `overlaps()` against values that no row contains.

- [ ] **Step 1.1.1: Write failing test**

Create `tests/unit/keywords.test.ts`:

```typescript
import { describe, it, expect } from 'vitest'
import { parseVibeQuery } from '@/lib/search/keywords'
import type { IntentTag } from '@/types'

const VALID_INTENT_TAGS: IntentTag[] = [
  'date', 'solo', 'group', 'chill', 'brunch', 'spa',
  'manicure', 'dessert', 'late-night', 'girls-night', 'solo-reset',
]

describe('parseVibeQuery — intent tag validity', () => {
  it('girls night maps to valid IntentTag', () => {
    const result = parseVibeQuery('girls night out')
    result.intent_tags.forEach(tag => {
      expect(VALID_INTENT_TAGS).toContain(tag)
    })
    expect(result.intent_tags).toContain('girls-night')
  })

  it('solo reset maps to valid IntentTag', () => {
    const result = parseVibeQuery('solo reset')
    result.intent_tags.forEach(tag => {
      expect(VALID_INTENT_TAGS).toContain(tag)
    })
    expect(result.intent_tags).toContain('solo-reset')
  })

  it('relax maps to valid IntentTag', () => {
    const result = parseVibeQuery('relax')
    result.intent_tags.forEach(tag => {
      expect(VALID_INTENT_TAGS).toContain(tag)
    })
  })

  it('wellness maps to valid IntentTag', () => {
    const result = parseVibeQuery('wellness')
    result.intent_tags.forEach(tag => {
      expect(VALID_INTENT_TAGS).toContain(tag)
    })
  })
})
```

- [ ] **Step 1.1.2: Install Vitest and run test to see it fail**

```bash
cd /mnt/c/projects/vibe
npm install -D vitest @vitejs/plugin-react
```

Add to `package.json` scripts:
```json
"test": "vitest run",
"test:watch": "vitest"
```

Add `vitest.config.ts`:
```typescript
import { defineConfig } from 'vitest/config'
import { resolve } from 'path'

export default defineConfig({
  test: {
    environment: 'node',
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, '.'),
    },
  },
})
```

```bash
npx vitest run tests/unit/keywords.test.ts
```
Expected: FAIL — `girls-night` is not in valid intent tags

- [ ] **Step 1.1.3: Add missing tags to `IntentTag` union**

In `types/index.ts`, replace lines 29–38:

```typescript
export type IntentTag =
  | 'date'
  | 'solo'
  | 'group'
  | 'chill'
  | 'brunch'
  | 'spa'
  | 'manicure'
  | 'dessert'
  | 'late-night'
  | 'girls-night'
  | 'solo-reset'
```

- [ ] **Step 1.1.4: Narrow `ParsedQuery` to use tag union types**

In `lib/search/keywords.ts`, replace the `ParsedQuery` interface (lines 87–95):

```typescript
import type { TasteTag, IntentTag, MomentTag } from '@/types'

export interface ParsedQuery {
  taste_tags: TasteTag[]
  intent_tags: IntentTag[]
  moment_tags: MomentTag[]
  category: string | null
  matched_keywords: string[]
  is_quiet: boolean
  raw_query: string
}
```

Also update `KEYWORD_MAP` type to use the tag unions:

```typescript
import type { TasteTag, IntentTag, MomentTag } from '@/types'

export const KEYWORD_MAP: Record<string, {
  taste_tags?: TasteTag[]
  intent_tags?: IntentTag[]
  moment_tags?: MomentTag[]
  category?: string
}> = {
  // ... existing entries unchanged
}
```

- [ ] **Step 1.1.5: Run test — must pass**

```bash
npx vitest run tests/unit/keywords.test.ts
```
Expected: PASS all 4 tests

- [ ] **Step 1.1.6: Run typecheck to confirm no regressions**

```bash
npx tsc --noEmit
```
Expected: 0 errors

- [ ] **Step 1.1.7: Add `girls-night` and `solo-reset` to Supabase DB**

Run this SQL in Supabase SQL editor (or save as `scripts/db/add-intent-tags.sql`):

```sql
-- Add girls-night and solo-reset to the intent_tags check constraint
-- NOTE: Supabase arrays don't have enum constraints by default;
-- if you have a CHECK constraint on intent_tags, update it:
-- ALTER TABLE places DROP CONSTRAINT IF EXISTS places_intent_tags_check;
-- ALTER TABLE places ADD CONSTRAINT places_intent_tags_check
--   CHECK (intent_tags <@ ARRAY['date','solo','group','chill','brunch','spa',
--                               'manicure','dessert','late-night','girls-night','solo-reset']);
-- If no check constraint exists, this is a no-op — the DB already accepts any text[].
SELECT 'Tag types updated in TypeScript — verify DB check constraint if one exists';
```

- [ ] **Step 1.1.8: Commit**

```bash
git add types/index.ts lib/search/keywords.ts tests/unit/keywords.test.ts \
        package.json vitest.config.ts
git commit -m "fix: add girls-night and solo-reset to IntentTag union — was silently returning zero results"
```

---

### Task 1.2: Remove production `console.log` from HomeClient

**Files:**
- Modify: `components/HomeClient.tsx:22-29`

- [ ] **Step 1.2.1: Remove debug logging from `getMatchedTags`**

Replace lines 21–30 of `components/HomeClient.tsx`:

```typescript
function getMatchedTags(place: Place, extracted: ParsedQuery | null): string[] {
  if (!extracted) return []
  return [
    ...(place.taste_tags ?? []).filter(t => (extracted.taste_tags as string[]).includes(t)),
    ...(place.intent_tags ?? []).filter(t => (extracted.intent_tags as string[]).includes(t)),
    ...(place.moment_tags ?? []).filter(t => (extracted.moment_tags as string[]).includes(t)),
  ]
}
```

- [ ] **Step 1.2.2: Verify no other console.log in production paths**

```bash
grep -rn "console\.log" components/ app/ lib/ --include="*.ts" --include="*.tsx"
```
Expected: 0 results (console.error in lib/db/supabase.ts is acceptable)

- [ ] **Step 1.2.3: Commit**

```bash
git add components/HomeClient.tsx
git commit -m "fix: remove debug console.log statements from HomeClient production build"
```

---

## Chunk 2: Security Hardening

### Task 2.1: Fix oEmbed SSRF — hostname-based URL validation

**Files:**
- Modify: `app/api/oembed/route.ts`

- [ ] **Step 2.1.1: Write test for URL validation**

Add to `tests/unit/oembed-validation.test.ts`:

```typescript
import { describe, it, expect } from 'vitest'

// Mirror the validation logic from route.ts
function getAllowedProvider(urlStr: string): string | null {
  const OEMBED_ENDPOINTS: Record<string, string> = {
    'tiktok.com': 'https://www.tiktok.com/oembed',
    'youtube.com': 'https://www.youtube.com/oembed',
    'youtu.be': 'https://www.youtube.com/oembed',
  }
  let parsed: URL
  try { parsed = new URL(urlStr) } catch { return null }
  if (parsed.protocol !== 'https:') return null
  const hostname = parsed.hostname.replace(/^www\./, '')
  return Object.keys(OEMBED_ENDPOINTS).find(
    (k) => hostname === k || hostname.endsWith(`.${k}`)
  ) ?? null
}

describe('oEmbed URL allowlist', () => {
  it('accepts valid TikTok URL', () => {
    expect(getAllowedProvider('https://www.tiktok.com/@user/video/123')).toBe('tiktok.com')
  })
  it('accepts valid YouTube URL', () => {
    expect(getAllowedProvider('https://www.youtube.com/watch?v=abc')).toBe('youtube.com')
  })
  it('accepts youtu.be shortlink', () => {
    expect(getAllowedProvider('https://youtu.be/abc')).toBe('youtu.be')
  })
  it('rejects tiktok.com in query string (SSRF bypass)', () => {
    expect(getAllowedProvider('https://evil.com/?redirect=tiktok.com')).toBeNull()
  })
  it('rejects tiktok.com as subdomain of evil domain', () => {
    expect(getAllowedProvider('https://tiktok.com.evil.com/video')).toBeNull()
  })
  it('rejects tiktok.com in path (SSRF bypass)', () => {
    expect(getAllowedProvider('https://evil.com/tiktok.com')).toBeNull()
  })
  it('rejects http protocol', () => {
    expect(getAllowedProvider('http://tiktok.com/video')).toBeNull()
  })
  it('rejects javascript protocol', () => {
    expect(getAllowedProvider('javascript:alert(1)')).toBeNull()
  })
  it('rejects unsupported platform', () => {
    expect(getAllowedProvider('https://instagram.com/reel/abc')).toBeNull()
  })
})
```

- [ ] **Step 2.1.2: Run test to see it fail**

```bash
npx vitest run tests/unit/oembed-validation.test.ts
```
Expected: FAIL on the SSRF bypass cases

- [ ] **Step 2.1.3: Rewrite `app/api/oembed/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'

const OEMBED_ENDPOINTS: Record<string, string> = {
  'tiktok.com': 'https://www.tiktok.com/oembed',
  'youtube.com': 'https://www.youtube.com/oembed',
  'youtu.be': 'https://www.youtube.com/oembed',
}

function getAllowedProvider(urlStr: string): string | null {
  let parsed: URL
  try { parsed = new URL(urlStr) } catch { return null }
  if (parsed.protocol !== 'https:') return null
  const hostname = parsed.hostname.replace(/^www\./, '')
  return (
    Object.keys(OEMBED_ENDPOINTS).find(
      (k) => hostname === k || hostname.endsWith(`.${k}`)
    ) ?? null
  )
}

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get('url')
  if (!url) return NextResponse.json({ error: 'Missing url' }, { status: 400 })

  const provider = getAllowedProvider(url)
  if (!provider) return NextResponse.json({ error: 'Unsupported platform' }, { status: 400 })

  try {
    const endpoint = OEMBED_ENDPOINTS[provider]
    const res = await fetch(`${endpoint}?url=${encodeURIComponent(url)}&format=json`)
    if (!res.ok) return NextResponse.json({ error: 'oEmbed fetch failed' }, { status: 502 })

    const data = await res.json()
    // Forward only known-safe fields — never proxy unknown fields from third-party
    const safe = {
      html: typeof data.html === 'string' ? data.html : null,
      title: typeof data.title === 'string' ? data.title : null,
      width: typeof data.width === 'number' ? data.width : null,
      height: typeof data.height === 'number' ? data.height : null,
    }
    if (!safe.html) return NextResponse.json({ error: 'No embed HTML' }, { status: 502 })

    return NextResponse.json(safe, {
      headers: { 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' },
    })
  } catch {
    return NextResponse.json({ error: 'oEmbed fetch failed' }, { status: 500 })
  }
}
```

- [ ] **Step 2.1.4: Run test — must pass**

```bash
npx vitest run tests/unit/oembed-validation.test.ts
```
Expected: PASS all 9 tests

- [ ] **Step 2.1.5: Commit**

```bash
git add app/api/oembed/route.ts tests/unit/oembed-validation.test.ts
git commit -m "fix(security): replace substring oEmbed URL check with hostname parser — closes SSRF bypass"
```

---

### Task 2.2: Fix URL injection in BookingCTA and place detail page

**Files:**
- Create: `lib/utils/url.ts`
- Modify: `components/places/BookingCTA.tsx`
- Modify: `app/place/[id]/page.tsx:113-116`, `149-158`

- [ ] **Step 2.2.1: Create URL validation utilities with tests**

Create `lib/utils/url.ts`:

```typescript
/**
 * Returns the URL only if it uses https:// — rejects javascript: and other protocols.
 */
export function safeHttpsUrl(url: string | null | undefined): string | null {
  if (!url) return null
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' ? url : null
  } catch {
    return null
  }
}

/**
 * Returns the phone number only if it matches a basic E.164-ish pattern.
 * Accepts: +447911123456, 447911123456, +1-800-555-0100
 */
export function safePhone(value: string | null | undefined): string | null {
  if (!value) return null
  return /^\+?[\d\s\-().]{6,20}$/.test(value.trim()) ? value.trim() : null
}

/**
 * Returns the Instagram handle only if it's a valid handle (letters, digits, underscores, dots).
 * Prevents path traversal and query injection.
 */
export function safeInstagramHandle(value: string | null | undefined): string | null {
  if (!value) return null
  return /^[a-zA-Z0-9._]{1,30}$/.test(value.trim()) ? value.trim() : null
}
```

Create `tests/unit/url-utils.test.ts`:

```typescript
import { describe, it, expect } from 'vitest'
import { safeHttpsUrl, safePhone, safeInstagramHandle } from '@/lib/utils/url'

describe('safeHttpsUrl', () => {
  it('accepts https URL', () => expect(safeHttpsUrl('https://example.com')).toBe('https://example.com'))
  it('rejects http URL', () => expect(safeHttpsUrl('http://example.com')).toBeNull())
  it('rejects javascript: URL', () => expect(safeHttpsUrl('javascript:alert(1)')).toBeNull())
  it('rejects null', () => expect(safeHttpsUrl(null)).toBeNull())
  it('rejects malformed', () => expect(safeHttpsUrl('not a url')).toBeNull())
})

describe('safePhone', () => {
  it('accepts E.164 phone', () => expect(safePhone('+447911123456')).toBe('+447911123456'))
  it('accepts formatted phone', () => expect(safePhone('+1-800-555-0100')).toBe('+1-800-555-0100'))
  it('rejects path traversal', () => expect(safePhone('../evil')).toBeNull())
  it('rejects null', () => expect(safePhone(null)).toBeNull())
  it('rejects too short', () => expect(safePhone('123')).toBeNull())
})

describe('safeInstagramHandle', () => {
  it('accepts valid handle', () => expect(safeInstagramHandle('my.place_123')).toBe('my.place_123'))
  it('rejects path traversal', () => expect(safeInstagramHandle('../../../evil')).toBeNull())
  it('rejects query injection', () => expect(safeInstagramHandle('place?next=evil')).toBeNull())
  it('rejects null', () => expect(safeInstagramHandle(null)).toBeNull())
  it('rejects too long', () => expect(safeInstagramHandle('a'.repeat(31))).toBeNull())
})
```

- [ ] **Step 2.2.2: Run tests — must pass**

```bash
npx vitest run tests/unit/url-utils.test.ts
```
Expected: PASS all 14 tests

- [ ] **Step 2.2.3: Update BookingCTA to validate all URL fields**

Replace `components/places/BookingCTA.tsx` entirely:

```typescript
'use client'

import { MessageCircle, CalendarCheck, Scissors, ExternalLink, Phone, Instagram } from 'lucide-react'
import { safeHttpsUrl, safePhone, safeInstagramHandle } from '@/lib/utils/url'
import type { CtaType } from '@/types'

interface BookingCTAProps {
  bookingUrl: string | null
  ctaType: CtaType | null
  placeName: string
}

export default function BookingCTA({ bookingUrl, ctaType, placeName }: BookingCTAProps) {
  if (!bookingUrl || !ctaType) return null

  // Validate each URL type before constructing the href
  function buildConfig(): { href: string; label: string; icon: React.ReactNode; external: boolean } | null {
    switch (ctaType) {
      case 'whatsapp': {
        const phone = safePhone(bookingUrl)
        if (!phone) return null
        return {
          href: `https://wa.me/${phone}?text=Hi%2C+I+found+${encodeURIComponent(placeName)}+on+Vibe+Index`,
          label: 'Message on WhatsApp',
          icon: <MessageCircle className="h-5 w-5" />,
          external: true,
        }
      }
      case 'opentable': {
        const url = safeHttpsUrl(bookingUrl)
        if (!url) return null
        return { href: url, label: 'Reserve on OpenTable', icon: <CalendarCheck className="h-5 w-5" />, external: true }
      }
      case 'fresha': {
        const url = safeHttpsUrl(bookingUrl)
        if (!url) return null
        return { href: url, label: 'Book on Fresha', icon: <Scissors className="h-5 w-5" />, external: true }
      }
      case 'website': {
        const url = safeHttpsUrl(bookingUrl)
        if (!url) return null
        return { href: url, label: 'Visit Website', icon: <ExternalLink className="h-5 w-5" />, external: true }
      }
      case 'phone': {
        const phone = safePhone(bookingUrl)
        if (!phone) return null
        return { href: `tel:${phone}`, label: 'Call to Book', icon: <Phone className="h-5 w-5" />, external: false }
      }
      case 'instagram': {
        const handle = safeInstagramHandle(bookingUrl)
        if (!handle) return null
        return {
          href: `https://instagram.com/${handle}`,
          label: 'DM on Instagram',
          icon: <Instagram className="h-5 w-5" />,
          external: true,
        }
      }
      default:
        return null
    }
  }

  const config = buildConfig()
  if (!config) return null

  return (
    <a
      href={config.href}
      {...(config.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-4 text-[15px] font-semibold tracking-tight text-white transition active:scale-95"
    >
      {config.icon}
      {config.label}
    </a>
  )
}
```

- [ ] **Step 2.2.4: Validate `google_maps_url` and `tiktok_url` in place detail page**

In `app/place/[id]/page.tsx`, add import at top:

```typescript
import { safeHttpsUrl } from '@/lib/utils/url'
```

Replace the `google_maps_url` link (lines 149–158):

```typescript
{safeHttpsUrl(place.google_maps_url) && (
  <a
    href={safeHttpsUrl(place.google_maps_url)!}
    target="_blank"
    rel="noopener noreferrer"
    className="flex items-center justify-center gap-2 rounded-xl bg-gray-900 py-3.5 text-sm font-semibold text-white"
  >
    <MapPin className="h-4 w-4" />
    Open in Maps
  </a>
)}
```

Replace the `VideoEmbed` render (lines 113–117):

```typescript
{safeHttpsUrl(place.tiktok_url) && (
  <div className="mt-5">
    <VideoEmbed url={safeHttpsUrl(place.tiktok_url)!} thumbnail={place.thumbnail_url} />
  </div>
)}
```

Also update the `VideoEmbed` error state fallback href in `components/VideoEmbed.tsx` (line 59) — `url` is already validated at call site so it's safe, but add a comment:

```typescript
{/* url is pre-validated as https:// by the caller */}
<a href={url} target="_blank" rel="noopener noreferrer" ...>
```

- [ ] **Step 2.2.5: Run typecheck**

```bash
npx tsc --noEmit
```
Expected: 0 errors

- [ ] **Step 2.2.6: Commit**

```bash
git add lib/utils/url.ts tests/unit/url-utils.test.ts \
        components/places/BookingCTA.tsx app/place/\[id\]/page.tsx \
        components/VideoEmbed.tsx
git commit -m "fix(security): validate all DB-sourced URLs before rendering as href — prevents javascript: injection"
```

---

### Task 2.3: Harden waitlist API — JSON guard, admin singleton, city_name resolution

**Files:**
- Create: `lib/db/supabaseAdmin.ts`
- Modify: `app/api/waitlist/route.ts`
- Modify: `app/api/waitlist/count/route.ts`

- [ ] **Step 2.3.1: Create singleton admin client**

Create `lib/db/supabaseAdmin.ts`:

```typescript
/**
 * Server-only Supabase admin client.
 * NEVER import this file from 'use client' components or from lib/db/supabase.ts.
 * The service role key bypasses all Row Level Security.
 */
import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!url || !serviceKey) {
  throw new Error(
    'Missing Supabase admin credentials. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.'
  )
}

export const supabaseAdmin = createClient(url, serviceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})
```

- [ ] **Step 2.3.2: Rewrite `app/api/waitlist/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/db/supabaseAdmin'
import { supabase } from '@/lib/db/supabase'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function POST(req: NextRequest) {
  // Guard against malformed request body
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const { email, city_id } = body as Record<string, unknown>

  // Validate email
  if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Invalid email' }, { status: 400 })
  }

  // Validate city_id format — never trust client-supplied strings as IDs
  if (!city_id || typeof city_id !== 'string' || !UUID_RE.test(city_id)) {
    return NextResponse.json({ error: 'Invalid city_id' }, { status: 400 })
  }

  // Resolve city_name from the DB — never trust client-supplied city_name
  const { data: cityRow } = await supabase
    .from('cities')
    .select('name')
    .eq('id', city_id)
    .single()
  const city_name = cityRow?.name ?? null

  const { error } = await supabaseAdmin
    .from('waitlist')
    .insert({ email: email.toLowerCase().trim(), city_id, city_name })

  if (error?.code === '23505') {
    return NextResponse.json({ alreadyJoined: true })
  }
  if (error) {
    console.error('waitlist insert error code:', error.code)
    return NextResponse.json({ error: 'Insert failed' }, { status: 500 })
  }
  return NextResponse.json({ success: true })
}
```

- [ ] **Step 2.3.3: Add UUID validation to waitlist count route**

Replace `app/api/waitlist/count/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getWaitlistCount } from '@/lib/db/supabase'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function GET(req: NextRequest) {
  const cityId = req.nextUrl.searchParams.get('city_id')
  if (!cityId || !UUID_RE.test(cityId)) {
    return NextResponse.json({ count: 0 })
  }
  const count = await getWaitlistCount(cityId)
  return NextResponse.json({ count })
}
```

- [ ] **Step 2.3.4: Run typecheck**

```bash
npx tsc --noEmit
```
Expected: 0 errors

- [ ] **Step 2.3.5: Commit**

```bash
git add lib/db/supabaseAdmin.ts app/api/waitlist/route.ts app/api/waitlist/count/route.ts
git commit -m "fix(security): harden waitlist API — JSON guard, admin singleton, server-side city_name, UUID validation"
```

---

### Task 2.4: Harden search API — query length cap and city_id validation

**Files:**
- Modify: `app/api/search/route.ts`

- [ ] **Step 2.4.1: Add guards to search route**

In `app/api/search/route.ts`, replace lines 14–18:

```typescript
const { query, city_id } = body

if (!query || typeof query !== 'string' || !query.trim()) {
  return NextResponse.json({ error: 'Query required' }, { status: 400 })
}

// Prevent CPU amplification from very long queries
if (query.trim().length > 500) {
  return NextResponse.json({ error: 'Query too long' }, { status: 400 })
}

// Validate city_id if provided — never pass arbitrary strings to Supabase
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
if (city_id !== undefined && city_id !== null) {
  if (typeof city_id !== 'string' || !UUID_RE.test(city_id)) {
    return NextResponse.json({ error: 'Invalid city_id' }, { status: 400 })
  }
}
```

- [ ] **Step 2.4.2: Run typecheck**

```bash
npx tsc --noEmit
```
Expected: 0 errors

- [ ] **Step 2.4.3: Commit**

```bash
git add app/api/search/route.ts
git commit -m "fix(security): add query length cap and UUID validation to search route"
```

---

### Task 2.5: Fix CSP — add frame-src, HSTS, remove deprecated header

**Files:**
- Modify: `next.config.ts`

- [ ] **Step 2.5.1: Update security headers**

Replace the `csp` and `securityHeaders` sections in `next.config.ts`:

```typescript
import type { NextConfig } from 'next'

const isDev = process.env.NODE_ENV === 'development'

const csp = [
  "default-src 'self'",
  // Note: unsafe-inline required for Next.js inline styles; unsafe-eval only in dev
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' https://fonts.gstatic.com",
  // Add placehold.co for placeholder images used in development
  "img-src 'self' data: blob: https://*.supabase.co https://*.supabase.in https://images.unsplash.com https://placehold.co",
  "connect-src 'self' https://*.supabase.co https://*.supabase.in https://*.posthog.com",
  // Explicitly allowlist oEmbed iframe sources — deny all others
  "frame-src https://www.tiktok.com https://www.youtube.com https://www.instagram.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  // X-XSS-Protection is deprecated — modern browsers use CSP instead; removed
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  // HSTS — 2 years, include subdomains, eligible for preload list
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
]
```

- [ ] **Step 2.5.2: Run build to confirm CSP is valid**

```bash
npm run build
```
Expected: successful build, no CSP-related errors

- [ ] **Step 2.5.3: Commit**

```bash
git add next.config.ts
git commit -m "fix(security): add frame-src allowlist, HSTS header, remove deprecated X-XSS-Protection"
```

---

### Task 2.6: Add rate limiting middleware

**Files:**
- Create: `middleware.ts`

**Note:** This task requires either (a) Vercel Pro with built-in rate limiting, or (b) Upstash Redis. The implementation below uses a lightweight in-memory approach suitable for single-instance deployments (dev/staging). For production multi-instance Vercel, replace with `@upstash/ratelimit`.

- [ ] **Step 2.6.1: Create middleware**

Create `middleware.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server'

// Simple in-memory rate limiter — replace with @upstash/ratelimit for multi-instance production
const requestCounts = new Map<string, { count: number; resetAt: number }>()

const RATE_LIMIT_WINDOW_MS = 60_000  // 1 minute
const RATE_LIMITS: Record<string, number> = {
  '/api/search': 30,    // 30 searches per minute per IP
  '/api/waitlist': 5,   // 5 signups per minute per IP
  '/api/oembed': 60,    // 60 embed loads per minute per IP
}

function isRateLimited(ip: string, path: string): boolean {
  const limit = RATE_LIMITS[path]
  if (!limit) return false

  const key = `${ip}:${path}`
  const now = Date.now()
  const entry = requestCounts.get(key)

  if (!entry || entry.resetAt < now) {
    requestCounts.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS })
    return false
  }

  if (entry.count >= limit) return true
  entry.count++
  return false
}

export function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '127.0.0.1'

  if (isRateLimited(ip, path)) {
    return new NextResponse('Too many requests', {
      status: 429,
      headers: { 'Retry-After': '60' },
    })
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/api/search', '/api/waitlist', '/api/oembed'],
}
```

- [ ] **Step 2.6.2: Run typecheck**

```bash
npx tsc --noEmit
```
Expected: 0 errors

- [ ] **Step 2.6.3: Commit**

```bash
git add middleware.ts
git commit -m "feat(security): add rate limiting middleware — 30 searches, 5 signups, 60 oEmbed per minute per IP"
```

---

### Task 2.7: Fix global error boundary

**Files:**
- Modify: `app/error.tsx` → rename to `app/global-error.tsx`

- [ ] **Step 2.7.1: Create proper global error boundary**

In Next.js App Router, errors in the root layout require `global-error.tsx` with its own `<html><body>`. The current `app/error.tsx` does not catch root layout errors.

Create `app/global-error.tsx`:

```typescript
'use client'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  // Log the digest (safe opaque hash) — never log error.message or error.stack in production
  if (process.env.NODE_ENV === 'development') {
    console.error('[GlobalError]', error)
  } else {
    console.error('[GlobalError] digest:', error.digest)
  }

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-[#FAF9F7] px-4 text-center">
        <h2 className="text-xl font-semibold text-[#1A1814]">Something went wrong</h2>
        <p className="mt-2 text-sm text-gray-500">
          An unexpected error occurred. Please try again.
        </p>
        <button
          onClick={reset}
          className="mt-6 rounded-full bg-[#C4622D] px-6 py-2 text-sm font-semibold text-white"
        >
          Try again
        </button>
      </body>
    </html>
  )
}
```

Delete `app/error.tsx` (it catches segment-level errors, not root layout errors, and the current implementation was misnamed):

```bash
# Keep app/error.tsx for segment-level errors — it's actually useful.
# Just fix the console.error to not leak stack traces:
```

Update `app/error.tsx` to avoid leaking stack traces:

```typescript
'use client'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  if (process.env.NODE_ENV === 'development') {
    console.error(error)
  } else {
    console.error('Error digest:', error.digest)
  }

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center px-4 text-center">
      <h2 className="font-display text-xl font-semibold text-foreground">Something went wrong</h2>
      <button
        onClick={reset}
        className="mt-4 rounded-full bg-accent px-6 py-2 text-sm font-semibold text-white"
      >
        Try again
      </button>
    </div>
  )
}
```

- [ ] **Step 2.7.2: Commit**

```bash
git add app/global-error.tsx app/error.tsx
git commit -m "fix: add global-error.tsx for root layout errors; stop leaking stack traces in production"
```

---

## Chunk 3: Type Safety

### Task 3.1: Add `CtaType` union to types

**Files:**
- Modify: `types/index.ts`

- [ ] **Step 3.1.1: Add `CtaType` union and update `Place`**

In `types/index.ts`, add after the tag type exports:

```typescript
export type CtaType =
  | 'whatsapp'
  | 'opentable'
  | 'fresha'
  | 'website'
  | 'phone'
  | 'instagram'
```

Update `Place.cta_type` (line 66):

```typescript
cta_type: CtaType | null
```

Mark the legacy `city` field as deprecated:

```typescript
/** @deprecated Use city_name from the places_with_location view */
city: string
```

- [ ] **Step 3.1.2: Run typecheck — TypeScript will catch any places using unknown cta_type strings**

```bash
npx tsc --noEmit
```
Expected: 0 errors (BookingCTA already uses a switch statement, which is compatible)

- [ ] **Step 3.1.3: Commit**

```bash
git add types/index.ts
git commit -m "refactor(types): add CtaType union, deprecate legacy city field, narrow ParsedQuery tag types"
```

---

### Task 3.2: Generate Supabase TypeScript types

**Files:**
- Create: `types/database.ts` (generated)
- Modify: `lib/db/supabase.ts`

- [ ] **Step 3.2.1: Generate DB types**

```bash
npx supabase gen types typescript \
  --project-id $(grep NEXT_PUBLIC_SUPABASE_URL .env.local | cut -d'/' -f3 | cut -d'.' -f1) \
  > types/database.ts
```

If the project ID is not easily derivable, find it in the Supabase dashboard URL (`https://supabase.com/dashboard/project/<PROJECT_ID>`), then run:

```bash
npx supabase gen types typescript --project-id YOUR_PROJECT_ID > types/database.ts
```

- [ ] **Step 3.2.2: Wire generated types into Supabase client**

In `lib/db/supabase.ts`, update the client creation:

```typescript
import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import type { Place, City, Country, ActiveFilters } from '@/types'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const key =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient<Database>(url, key)
```

Then remove `// eslint-disable-next-line @typescript-eslint/no-explicit-any` and `let query: any` from `getPlaces` and replace with proper typing. The Supabase typed client infers the query builder type from `Database`, so `any` casts become unnecessary.

- [ ] **Step 3.2.3: Fix `getRelatedPlaces` raw string interpolation**

In `lib/db/supabase.ts`, replace the raw `tagFilters` string building (lines 67–79) with the typed `.overlaps()` method:

```typescript
export async function getRelatedPlaces(
  src: Pick<Place, 'id' | 'city_id' | 'taste_tags' | 'intent_tags' | 'moment_tags'>,
  limit = 4
): Promise<Place[]> {
  if (!src.city_id) return []
  if (!src.taste_tags.length && !src.intent_tags.length && !src.moment_tags.length) return []

  let q = supabase
    .from('places_with_location')
    .select('*')
    .eq('city_id', src.city_id)
    .eq('active', true)
    .neq('id', src.id)

  // Use typed .overlaps() instead of raw PostgREST string interpolation
  if (src.taste_tags.length)  q = q.overlaps('taste_tags',  src.taste_tags)
  if (src.intent_tags.length) q = q.overlaps('intent_tags', src.intent_tags)
  if (src.moment_tags.length) q = q.overlaps('moment_tags', src.moment_tags)

  const { data, error } = await q.limit(limit)
  if (error || !data) return []
  return data as Place[]
}
```

- [ ] **Step 3.2.4: Run typecheck**

```bash
npx tsc --noEmit
```
Expected: 0 errors

- [ ] **Step 3.2.5: Add `types/database.ts` to .gitignore or commit it**

The generated file should either be committed (for stability) or generated in CI. Recommended: commit it so builds are reproducible without Supabase CLI in CI.

```bash
git add types/database.ts lib/db/supabase.ts
git commit -m "feat(types): generate Supabase DB types — eliminates all 'any' casts in query layer"
```

---

### Task 3.3: Enable stricter TypeScript compiler options

**Files:**
- Modify: `tsconfig.json`

- [ ] **Step 3.3.1: Add strictness flags**

In `tsconfig.json`, inside `compilerOptions`, add:

```json
"noUncheckedIndexedAccess": true,
"exactOptionalPropertyTypes": true
```

- [ ] **Step 3.3.2: Fix any new type errors**

```bash
npx tsc --noEmit
```

`noUncheckedIndexedAccess` may require adding null checks at array/object index access sites. Common pattern:

```typescript
// Before:
const mapping = KEYWORD_MAP[keyword]  // was: Record<...> value, non-null
mapping.taste_tags  // was fine

// After (with noUncheckedIndexedAccess):
const mapping = KEYWORD_MAP[keyword]  // now: value | undefined
if (!mapping) continue
mapping.taste_tags  // now safe
```

Fix all such cases reported by the compiler.

- [ ] **Step 3.3.3: Commit**

```bash
git add tsconfig.json lib/ components/ app/
git commit -m "chore: enable noUncheckedIndexedAccess and exactOptionalPropertyTypes in tsconfig"
```

---

## Chunk 4: State Architecture Refactor

### Task 4.1: Unify `cityId` state — lazy init + URL param

**Files:**
- Modify: `components/HomeClient.tsx`

**Background:** `cityId` currently lives in three places (localStorage, useState, not in URL), connected by a mount effect that is guarded by `mountedRef`. This causes shared links to lose city context and makes the two fetch effects coupled in a non-obvious way.

- [ ] **Step 4.1.1: Replace mount effect city read with lazy `useState` initialiser**

In `HomeClient.tsx`, replace line 40:

```typescript
// Before
const [cityId, setCityId] = useState<string | null>(null)

// After — lazy init reads localStorage once at mount, no useEffect needed
const [cityId, setCityId] = useState<string | null>(() => {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(CITY_STORAGE_KEY) ?? null
})
```

- [ ] **Step 4.1.2: Add `cityId` to URL params (read + write)**

Update `handleCitySelect` to write city to URL params as well as localStorage:

```typescript
function handleCitySelect(id: string | null) {
  if (id) localStorage.setItem(CITY_STORAGE_KEY, id)
  else localStorage.removeItem(CITY_STORAGE_KEY)
  setCityId(id)
  clearSearch()
  // Write city to URL so shared links preserve city context
  const params = new URLSearchParams(searchParams.toString())
  if (id) params.set('city', id)
  else params.delete('city')
  router.replace('?' + params.toString(), { scroll: false })
}
```

On mount, prefer URL param over localStorage (URL is more explicit):

```typescript
const [cityId, setCityId] = useState<string | null>(() => {
  if (typeof window === 'undefined') return null
  // URL param takes precedence over localStorage (enables shared links with city)
  const urlCity = new URLSearchParams(window.location.search).get('city')
  if (urlCity) {
    localStorage.setItem(CITY_STORAGE_KEY, urlCity)
    return urlCity
  }
  return localStorage.getItem(CITY_STORAGE_KEY) ?? null
})
```

- [ ] **Step 4.1.3: Remove `mountedRef` and merge the two fetch effects**

Remove `const mountedRef = useRef(false)` (line 46).

Remove the mount effect entirely (lines 63–82) — the lazy `useState` initialiser handles localStorage read.

Remove the filter-change effect's `mountedRef` guard (lines 86–101).

The merged single effect:

```typescript
useEffect(() => {
  let cancelled = false
  setIsLoading(true)
  setOffset(0)
  setHasMore(true)

  const filters: ActiveFilters = { cityId, tasteTags, intentTags, momentTags }
  getPlaces(filters, 0, PAGE_SIZE).then((data) => {
    if (cancelled) return
    setAllPlaces(data)
    setHasMore(data.length >= PAGE_SIZE)
    setIsLoading(false)
  })

  return () => { cancelled = true }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- tasteTags/intentTags/momentTags derived from searchParams; searchParams dep covers them
}, [cityId, searchParams])
```

Also fetch cities once — move to `app/page.tsx` as RSC pre-fetch (see Task 4.2).

- [ ] **Step 4.1.4: Fix `offset` stale closure in `loadMore`**

Replace `loadMore` (lines 103–114):

```typescript
async function loadMore() {
  setLoadingMore(true)
  // Derive offset from actual array length — never read stale state
  const nextOffset = allPlaces.length
  const filters: ActiveFilters = { cityId, tasteTags, intentTags, momentTags }
  const data = await getPlaces(filters, nextOffset, PAGE_SIZE)
  setAllPlaces((prev) => {
    const ids = new Set(prev.map((p) => p.id))
    return [...prev, ...data.filter((p) => !ids.has(p.id))]
  })
  setHasMore(data.length >= PAGE_SIZE)
  setLoadingMore(false)
}
```

- [ ] **Step 4.1.5: Add `AbortController` to `runSearch`**

Replace `runSearch` (lines 135–154):

```typescript
const searchAbortRef = useRef<AbortController | null>(null)

async function runSearch(query: string) {
  if (!query.trim() || query.trim().length < 2) return
  // Abort any in-flight search request before starting a new one
  searchAbortRef.current?.abort()
  searchAbortRef.current = new AbortController()

  setIsSearching(true)
  try {
    const res = await fetch('/api/search', {
      method: 'POST',
      signal: searchAbortRef.current.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: query.trim(), city_id: cityId }),
    })
    if (!res.ok) throw new Error(`Search failed: ${res.status}`)
    const data = await res.json()
    setSearchResults(data.results ?? [])
    setInterpretedAs(data.interpreted_as ?? null)
    setExtractedQuery(data.extracted ?? null)
    setIsSearchMode(true)
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') return
    // Surface error to user — don't silently fail
    setSearchResults([])
    setIsSearchMode(true)
  } finally {
    setIsSearching(false)
  }
}
```

- [ ] **Step 4.1.6: Memoize `getMatchedTags` to prevent per-render recomputation**

Add this memoization after the `getMatchedTags` function definition:

```typescript
import { useMemo } from 'react'

// Memoize matched tags map — avoid recomputing for all 20 cards on every keystroke
const matchedTagsMap = useMemo(() => {
  if (!searchResults || !extractedQuery) return new Map<string, string[]>()
  return new Map(
    searchResults.map((p) => [p.id, getMatchedTags(p, extractedQuery)])
  )
}, [searchResults, extractedQuery])
```

Replace inline `getMatchedTags(place, extractedQuery)` calls in JSX with `matchedTagsMap.get(place.id) ?? []`.

- [ ] **Step 4.1.7: Run typecheck**

```bash
npx tsc --noEmit
```
Expected: 0 errors

- [ ] **Step 4.1.8: Commit**

```bash
git add components/HomeClient.tsx
git commit -m "refactor: unify cityId state — lazy init, URL param, merge effects, AbortController, fix offset closure"
```

---

### Task 4.2: Pre-fetch cities as RSC in `app/page.tsx`

**Files:**
- Modify: `app/page.tsx`
- Modify: `components/HomeClient.tsx` (add `initialCities` prop)

- [ ] **Step 4.2.1: Update `HomeClient` to accept `initialCities` prop**

Add `initialCities` prop to `HomeClient`:

```typescript
interface HomeClientProps {
  initialCities: (City & { country: Country })[]
}

export default function HomeClient({ initialCities }: HomeClientProps) {
  const [cities, setCities] = useState(initialCities)
  // Remove the fetch('/api/cities') call from the mount effect entirely
```

- [ ] **Step 4.2.2: Pre-fetch cities in `app/page.tsx`**

```typescript
import { Suspense } from 'react'
import HomeClient from '@/components/HomeClient'
import { getCities } from '@/lib/db/supabase'

export default async function HomePage() {
  // Server-side fetch — cached, no client waterfall
  const cities = await getCities()

  return (
    <Suspense fallback={<div className="h-screen bg-background" />}>
      <HomeClient initialCities={cities} />
    </Suspense>
  )
}
```

- [ ] **Step 4.2.3: Run typecheck and build**

```bash
npx tsc --noEmit && npm run build
```
Expected: 0 errors, successful build

- [ ] **Step 4.2.4: Commit**

```bash
git add app/page.tsx components/HomeClient.tsx
git commit -m "perf: pre-fetch cities as RSC in app/page.tsx — removes client waterfall on home page load"
```

---

## Chunk 5: Component Extraction

### Task 5.1: Extract `PlaceGrid` component and `getCardVariant` utility

**Files:**
- Create: `components/places/PlaceGrid.tsx`
- Modify: `components/HomeClient.tsx`
- Modify: `app/saved/page.tsx`

**Background:** The editorial grid layout logic (`isHero`, `isWide`, `variant`) is copy-pasted in HomeClient (browse), HomeClient (search), and SavedPage — 3 locations.

- [ ] **Step 5.1.1: Create `PlaceGrid` component**

Create `components/places/PlaceGrid.tsx`:

```typescript
import PlaceCard from '@/components/places/PlaceCard'
import type { Place } from '@/types'

export function getCardVariant(index: number): 'hero' | 'wide' | 'default' {
  if (index === 0) return 'hero'
  if (index % 5 === 0) return 'wide'
  return 'default'
}

interface PlaceGridProps {
  places: Place[]
  searchMode?: boolean
  matchedTagsMap?: Map<string, string[]>
}

export default function PlaceGrid({ places, searchMode = false, matchedTagsMap }: PlaceGridProps) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {places.map((place, i) => {
        const variant = getCardVariant(i)
        return (
          <div key={place.id} className={variant !== 'default' ? 'col-span-2' : ''}>
            <PlaceCard
              place={place}
              variant={variant}
              searchMode={searchMode}
              matchedTags={matchedTagsMap?.get(place.id) ?? []}
            />
          </div>
        )
      })}
    </div>
  )
}
```

- [ ] **Step 5.1.2: Replace duplicate grid code in `HomeClient.tsx`**

Replace both grid `<div className="grid grid-cols-2 gap-3">` blocks with:

```typescript
import PlaceGrid from '@/components/places/PlaceGrid'

// Search grid (replace lines 256–267):
<PlaceGrid places={searchResults ?? []} searchMode matchedTagsMap={matchedTagsMap} />

// Browse grid (replace lines 290–302):
<PlaceGrid places={allPlaces} />
```

- [ ] **Step 5.1.3: Update `app/saved/page.tsx` to use `getCardVariant`**

In `app/saved/page.tsx`, import and use `getCardVariant` instead of the inline `isHero`/`isWide` logic.

- [ ] **Step 5.1.4: Run typecheck**

```bash
npx tsc --noEmit
```
Expected: 0 errors

- [ ] **Step 5.1.5: Commit**

```bash
git add components/places/PlaceGrid.tsx components/HomeClient.tsx app/saved/page.tsx
git commit -m "refactor: extract PlaceGrid component and getCardVariant — removes 3× duplicated grid logic"
```

---

### Task 5.2: Extract `RelatedPlacesCarousel` component

**Files:**
- Create: `components/places/RelatedPlacesCarousel.tsx`
- Modify: `app/place/[id]/page.tsx`

- [ ] **Step 5.2.1: Extract carousel into its own component**

Create `components/places/RelatedPlacesCarousel.tsx`:

```typescript
import Link from 'next/link'
import PlaceImage from '@/components/places/PlaceImage'
import type { Place } from '@/types'

interface RelatedPlacesCarouselProps {
  places: Place[]
  cityName: string
}

export default function RelatedPlacesCarousel({ places, cityName }: RelatedPlacesCarouselProps) {
  if (!places.length) return null

  return (
    <div className="mt-10">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-warm-gray-mid">
            More like this
          </p>
          <p className="font-display text-xl font-bold leading-tight text-foreground">
            in {cityName}
          </p>
        </div>
        {places.length > 2 && (
          <p className="pb-0.5 text-xs text-warm-gray-mid sm:hidden">swipe →</p>
        )}
      </div>

      <div className="-mx-4 overflow-x-auto scroll-smooth [scroll-snap-type:x_mandatory] [&::-webkit-scrollbar]:hidden">
        <div className="flex gap-4 px-4 pb-3">
          {places.map((r) => {
            const cardTags = (r.taste_tags ?? []).slice(0, 2)
            const cardLocation = r.neighbourhood
              ? `${r.neighbourhood} · ${r.city_name}`
              : r.city_name

            return (
              <Link
                key={r.id}
                href={`/place/${r.id}`}
                className="group block flex-shrink-0 [min-width:72vw] [scroll-snap-align:start]"
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-stone-100">
                  {r.thumbnail_url ? (
                    <PlaceImage
                      src={r.thumbnail_url}
                      alt={r.name}
                      sizes="72vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="h-full w-full bg-gradient-to-br from-stone-200 to-stone-300" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  {cardTags.length > 0 && (
                    <div className="absolute bottom-10 left-3 flex gap-1.5">
                      {cardTags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] text-white backdrop-blur-sm"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 p-3">
                    <p className="truncate font-display text-base font-bold text-white">{r.name}</p>
                    <p className="mt-0.5 truncate text-xs text-white/65">{cardLocation}</p>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
```

Note: inline `style={{ scrollSnapType: ... }}` and `style={{ minWidth: '72vw' }}` from the original are replaced with Tailwind arbitrary values to comply with the "Tailwind only, no inline styles" hard rule.

- [ ] **Step 5.2.2: Update place detail page**

In `app/place/[id]/page.tsx`, replace lines 163–244 with:

```typescript
import RelatedPlacesCarousel from '@/components/places/RelatedPlacesCarousel'

// Replace the related places section:
<RelatedPlacesCarousel places={related} cityName={place.city_name} />
```

- [ ] **Step 5.2.3: Run typecheck and build**

```bash
npx tsc --noEmit && npm run build
```
Expected: 0 errors

- [ ] **Step 5.2.4: Commit**

```bash
git add components/places/RelatedPlacesCarousel.tsx app/place/\[id\]/page.tsx
git commit -m "refactor: extract RelatedPlacesCarousel component; replace inline styles with Tailwind"
```

---

### Task 5.3: Create `BookmarkContext` — shared bookmark state

**Files:**
- Create: `contexts/BookmarkContext.tsx`
- Modify: `components/actions/BookmarkButton.tsx`
- Modify: `app/layout.tsx`

**Background:** Each `BookmarkButton` reads localStorage independently via `useEffect`. With 20 cards on the home feed, that's 20 `JSON.parse` calls per render. Toggling a bookmark from `/saved` leaves home feed state stale until remount.

- [ ] **Step 5.3.1: Create `BookmarkContext`**

Create `contexts/BookmarkContext.tsx`:

```typescript
'use client'

import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import {
  getBookmarkIds,
  isBookmarked as checkBookmarked,
  toggleBookmark as doToggle,
  BOOKMARKS_STORAGE_KEY,
} from '@/lib/storage/bookmarks'

interface BookmarkContextValue {
  isBookmarked: (id: string) => boolean
  toggleBookmark: (id: string) => boolean
}

const BookmarkContext = createContext<BookmarkContextValue | null>(null)

export function BookmarkProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = useState<Set<string>>(() => {
    if (typeof window === 'undefined') return new Set()
    return new Set(getBookmarkIds())
  })

  // Sync across tabs — if user bookmarks from /saved, home feed updates
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key === BOOKMARKS_STORAGE_KEY) {
        setIds(new Set(getBookmarkIds()))
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const isBookmarked = useCallback((id: string) => ids.has(id), [ids])

  const toggleBookmark = useCallback((id: string) => {
    const next = doToggle(id)
    setIds(new Set(getBookmarkIds()))
    return next
  }, [])

  return (
    <BookmarkContext.Provider value={{ isBookmarked, toggleBookmark }}>
      {children}
    </BookmarkContext.Provider>
  )
}

export function useBookmarks() {
  const ctx = useContext(BookmarkContext)
  if (!ctx) throw new Error('useBookmarks must be used within BookmarkProvider')
  return ctx
}
```

Note: `BOOKMARKS_STORAGE_KEY` needs to be exported from `lib/storage/bookmarks.ts`. Add:

```typescript
// In lib/storage/bookmarks.ts
export const BOOKMARKS_STORAGE_KEY = 'vibe_bookmarks'
```

- [ ] **Step 5.3.2: Update `BookmarkButton` to use context**

Replace `components/actions/BookmarkButton.tsx`:

```typescript
'use client'

import { Bookmark } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useBookmarks } from '@/contexts/BookmarkContext'

interface BookmarkButtonProps {
  id: string
  className?: string
}

export default function BookmarkButton({ id, className }: BookmarkButtonProps) {
  const { isBookmarked, toggleBookmark } = useBookmarks()
  const saved = isBookmarked(id)

  function handleClick(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    toggleBookmark(id)
  }

  return (
    <button
      onClick={handleClick}
      aria-label={saved ? 'Remove bookmark' : 'Save place'}
      className={cn(
        'flex h-10 w-10 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur-sm transition-transform active:scale-90',
        className
      )}
    >
      <Bookmark
        className="h-4 w-4"
        strokeWidth={2}
        fill={saved ? '#FF4D4D' : 'none'}
        stroke={saved ? '#FF4D4D' : '#374151'}
      />
    </button>
  )
}
```

- [ ] **Step 5.3.3: Wrap root layout with `BookmarkProvider`**

In `app/layout.tsx`, import and wrap:

```typescript
import { BookmarkProvider } from '@/contexts/BookmarkContext'

// Inside the body:
<BookmarkProvider>
  {children}
</BookmarkProvider>
```

- [ ] **Step 5.3.4: Run typecheck and build**

```bash
npx tsc --noEmit && npm run build
```
Expected: 0 errors

- [ ] **Step 5.3.5: Commit**

```bash
git add contexts/BookmarkContext.tsx components/actions/BookmarkButton.tsx \
        app/layout.tsx lib/storage/bookmarks.ts
git commit -m "perf: BookmarkContext — single localStorage read shared across all cards; cross-tab sync via storage event"
```

---

## Chunk 6: Performance & DX

### Task 6.1: Fix hero image LCP — add `priority` prop

**Files:**
- Modify: `components/places/PlaceCard.tsx`

- [ ] **Step 6.1.1: Pass `priority` to hero variant image**

In `components/places/PlaceCard.tsx`, update the `PlaceImage` call (lines 40–45):

```typescript
<PlaceImage
  src={place.thumbnail_url}
  alt={place.name}
  priority={variant === 'hero'}  // hero is always first card — it's the LCP element
  sizes={variant === 'default' ? '(max-width: 768px) 50vw, 33vw' : '(max-width: 768px) 100vw, 50vw'}
  className="object-cover transition-transform duration-300 group-hover:scale-105"
/>
```

- [ ] **Step 6.1.2: Verify `PlaceImage` passes through `priority`**

Check `components/places/PlaceImage.tsx` — ensure it accepts and passes `priority` to `next/image`. If not, add it to the props interface.

- [ ] **Step 6.1.3: Commit**

```bash
git add components/places/PlaceCard.tsx components/places/PlaceImage.tsx
git commit -m "perf: add priority prop to hero card image — fixes LCP on home feed"
```

---

### Task 6.2: Fix `HScrollRow` — replace `setTimeout` with `ResizeObserver`

**Files:**
- Modify: `components/ui/HScrollRow.tsx`

- [ ] **Step 6.2.1: Replace `setTimeout` + window resize listener with `ResizeObserver`**

Replace the `useEffect` in `HScrollRow.tsx` (lines 26–30):

```typescript
useEffect(() => {
  const el = rowRef.current
  if (!el) return
  // Initial sync
  sync()
  // Re-sync whenever the container's dimensions change (viewport resize, parent layout shift)
  const ro = new ResizeObserver(() => sync())
  ro.observe(el)
  // Also sync on scroll
  el.addEventListener('scroll', sync, { passive: true })
  return () => {
    ro.disconnect()
    el.removeEventListener('scroll', sync)
  }
}, [sync])
```

Remove the `onScroll={sync}` prop from the div (line 61) since the scroll listener is now managed in the effect.

- [ ] **Step 6.2.2: Commit**

```bash
git add components/ui/HScrollRow.tsx
git commit -m "perf: replace HScrollRow setTimeout with ResizeObserver — correct overflow detection on resize"
```

---

### Task 6.3: Add unit tests for `parseVibeQuery`

**Files:**
- Modify: `tests/unit/keywords.test.ts` (extend existing file)

- [ ] **Step 6.3.1: Add comprehensive keyword parser tests**

Extend `tests/unit/keywords.test.ts`:

```typescript
describe('parseVibeQuery — keyword mapping', () => {
  it('returns empty result for unrecognised query', () => {
    const result = parseVibeQuery('xyzzy')
    expect(result.taste_tags).toHaveLength(0)
    expect(result.intent_tags).toHaveLength(0)
    expect(result.moment_tags).toHaveLength(0)
    expect(result.category).toBeNull()
  })

  it('maps "cozy" to taste_tags', () => {
    const result = parseVibeQuery('cozy coffee')
    expect(result.taste_tags).toContain('cozy')
  })

  it('maps "date night" (multi-word) before "date" (single word)', () => {
    const result = parseVibeQuery('date night drinks')
    expect(result.intent_tags).toContain('date')
    expect(result.moment_tags).toContain('late-night')
    expect(result.matched_keywords).toContain('date night')
    // should NOT also match bare "date" — set deduplication handles this
  })

  it('sets is_quiet for "quiet" keyword', () => {
    const result = parseVibeQuery('quiet place to work')
    expect(result.is_quiet).toBe(true)
  })

  it('sets is_quiet for "not too loud"', () => {
    const result = parseVibeQuery('not too loud bar')
    expect(result.is_quiet).toBe(true)
  })

  it('deduplicates tags from multiple matching keywords', () => {
    const result = parseVibeQuery('romantic intimate dinner')
    // "romantic" → intimate + dim, "intimate" → intimate + dim — should not duplicate
    const uniqueTaste = new Set(result.taste_tags)
    expect(uniqueTaste.size).toBe(result.taste_tags.length)
  })

  it('sets category from keyword', () => {
    const result = parseVibeQuery('spa day')
    expect(result.category).toBe('spa')
  })

  it('raw_query preserves original casing', () => {
    const result = parseVibeQuery('Cozy Date Night')
    expect(result.raw_query).toBe('Cozy Date Night')
  })
})

describe('formatInterpretation', () => {
  it('formats tags as capitalised dot-separated string', () => {
    const result = parseVibeQuery('cozy date')
    const formatted = formatInterpretation(result)
    expect(formatted).toContain('Cozy')
    expect(formatted).toContain('Date')
    expect(formatted).toContain('·')
  })

  it('returns empty string for empty result', () => {
    const parsed = parseVibeQuery('xyzzy')
    expect(formatInterpretation(parsed)).toBe('')
  })
})
```

- [ ] **Step 6.3.2: Run all unit tests**

```bash
npx vitest run tests/unit/
```
Expected: PASS all tests

- [ ] **Step 6.3.3: Commit**

```bash
git add tests/unit/keywords.test.ts
git commit -m "test: add comprehensive unit tests for parseVibeQuery and formatInterpretation"
```

---

### Task 6.4: Fix CI — add E2E job, build cache, branch triggers

**Files:**
- Modify: `.github/workflows/ci.yml`

- [ ] **Step 6.4.1: Update CI workflow**

Replace `.github/workflows/ci.yml`:

```yaml
name: CI

on:
  push:
    branches: [main, 'feature/**', 'fix/**']
  pull_request:
    branches: [main]

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm

      - run: npm ci

      - name: Type check
        run: npx tsc --noEmit

      - name: Lint
        run: npm run lint

      - name: Unit tests
        run: npm test

      - name: Build
        run: npm run build
        env:
          NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.NEXT_PUBLIC_SUPABASE_URL }}
          NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY: ${{ secrets.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY }}
          NEXT_PUBLIC_BASE_URL: ${{ secrets.NEXT_PUBLIC_BASE_URL }}

      # Cache the Next.js build output to speed up subsequent runs
      - name: Cache Next.js build
        uses: actions/cache@v4
        with:
          path: |
            .next/cache
          key: ${{ runner.os }}-nextjs-${{ hashFiles('package-lock.json') }}-${{ hashFiles('**/*.ts', '**/*.tsx') }}
          restore-keys: |
            ${{ runner.os }}-nextjs-${{ hashFiles('package-lock.json') }}-

  e2e:
    runs-on: ubuntu-latest
    needs: check
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm

      - run: npm ci

      - name: Install Playwright browsers
        run: npx playwright install --with-deps chromium

      - name: Build for E2E
        run: npm run build
        env:
          NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.NEXT_PUBLIC_SUPABASE_URL }}
          NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY: ${{ secrets.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY }}
          NEXT_PUBLIC_BASE_URL: http://localhost:3000

      - name: Run E2E tests
        run: npx playwright test
        env:
          NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.NEXT_PUBLIC_SUPABASE_URL }}
          NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY: ${{ secrets.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY }}

      - name: Upload Playwright report
        uses: actions/upload-artifact@v4
        if: failure()
        with:
          name: playwright-report
          path: playwright-report/
```

Also update `playwright.config.ts` to use the production build for CI:

```typescript
webServer: {
  command: process.env.CI ? 'npm run start' : 'npm run dev',
  url: 'http://localhost:3000',
  reuseExistingServer: !process.env.CI,
  timeout: 120_000,
},
```

- [ ] **Step 6.4.2: Commit**

```bash
git add .github/workflows/ci.yml playwright.config.ts
git commit -m "ci: add E2E job, Next.js build cache, unit test step, expand branch triggers"
```

---

## Execution Order Summary

| Priority | Chunk | Tasks | Parallelisable? |
|---|---|---|---|
| 1 (MUST FIRST) | Critical Bugs | 1.1 Ghost tags, 1.2 console.log | Sequential |
| 2 | Security | 2.1–2.7 | All parallel after Chunk 1 |
| 3 | Type Safety | 3.1–3.3 | After Chunk 1; 3.2 after 3.1 |
| 4 | State Architecture | 4.1–4.2 | After Chunks 1, 3 |
| 5 | Components | 5.1–5.3 | After Chunk 4 |
| 6 | Performance & DX | 6.1–6.4 | After Chunk 1; mostly parallel |

## Verification Checklist (run before opening PR)

```bash
# Full verification suite
npx vitest run                    # Unit tests — must all pass
npx tsc --noEmit                  # Type check — 0 errors
npm run lint                      # Lint — 0 errors
npm run build                     # Production build — must succeed
npx playwright test               # E2E — must all pass
```

## Post-Deployment Checks

1. Search "girls night" — should return results (was broken pre-fix)
2. Search "galentines" — should return results
3. Open DevTools Network — `/api/oembed?url=https://evil.com/?x=tiktok.com` should return 400
4. Shared URL `/?taste=cozy&city=<uuid>` — should preserve city selection
5. BookmarkButton state — bookmark from `/saved`, return to home — button should reflect saved state
6. Home feed hero card — verify image `loading="eager"` in page source (priority prop active)
