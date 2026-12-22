# Vibe Index Home Redesign — Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the Vibe Index home page to Airbnb-quality — emoji category icons, card tags inside image overlay, correct colour system, and a compact search pill in the desktop nav.

**Architecture:** Six targeted file edits. Each change is isolated and independently testable. No new files. No architectural changes. Grid logic already correct — only CSS and component-level visual changes needed.

**Tech Stack:** Next.js 15 App Router, TypeScript, Tailwind CSS (JIT), Lucide icons, `cn()` utility from `@/lib/utils`

**Spec:** `docs/superpowers/specs/2026-03-15-ui-ux-redesign-design.md`

---

## Chunk 1: Colour Fixes + Card Overlay Restructure

### Task 1: Fix Bookmark Colour (`BookmarkButton.tsx`)

**Files:**
- Modify: `components/actions/BookmarkButton.tsx:39-40`

Current code has `fill={saved ? '#FF4D4D' : 'none'}` and `stroke={saved ? '#FF4D4D' : '#374151'}` — hardcoded red that breaks the design system.

- [ ] **Step 1: Open `components/actions/BookmarkButton.tsx` and locate lines 36–41**

```tsx
// CURRENT (lines 36–41):
<Bookmark
  className="h-4 w-4"
  strokeWidth={2}
  fill={saved ? '#FF4D4D' : 'none'}
  stroke={saved ? '#FF4D4D' : '#374151'}
/>
```

- [ ] **Step 2: Replace with accent CSS variable**

```tsx
// REPLACE WITH (uses var(--accent) to stay DRY against the CSS variable):
<Bookmark
  className="h-4 w-4"
  strokeWidth={2}
  fill={saved ? 'var(--accent)' : 'none'}
  stroke={saved ? 'var(--accent)' : 'currentColor'}
/>
```

- [ ] **Step 3: Run dev server and manually verify**

```bash
npm run dev
```
Open http://localhost:3000. Bookmark a place. Verify the bookmark icon turns **terracotta (#C4622D)**, not red.

- [ ] **Step 4: Commit**

```bash
git add components/actions/BookmarkButton.tsx
git commit -m "fix: bookmark saved colour — accent terracotta instead of red"
```

---

### Task 2: Fix TagFilter Colours (`TagFilter.tsx`)

**Files:**
- Modify: `components/filters/TagFilter.tsx:73` (segment control background)
- Modify: `components/filters/TagFilter.tsx:124` (inactive pill text colour)

Two separate colour bugs. The active pill state (`border-accent bg-accent text-white`) is already correct — do NOT change it.

- [ ] **Step 1: Fix the segment control container background (line 73)**

```tsx
// CURRENT line 73:
<div className="flex flex-1 gap-1 rounded-full bg-gray-100 p-0.5">

// REPLACE WITH:
<div className="flex flex-1 gap-1 rounded-full bg-accent/[0.06] p-0.5">
```

- [ ] **Step 2: Fix the inactive tag pill text colour (line ~124)**

```tsx
// CURRENT (in the tag pill className, inactive branch):
: 'border-gray-200 bg-white text-gray-600 hover:border-accent/50'

// REPLACE WITH:
: 'border-border bg-white text-warm-gray-mid hover:border-accent/50'
```

- [ ] **Step 3: Run dev server and visually verify**

```bash
npm run dev
```
Open the filter sheet on mobile or sidebar on desktop. Verify:
- Segment control (`Vibe / Intent / Moment`) background is a **very faint terracotta tint**, not grey
- Inactive tag pills use **warm mid-grey text**, not cool grey-600

- [ ] **Step 4: Commit**

```bash
git add components/filters/TagFilter.tsx
git commit -m "fix: tagfilter segment control tint + inactive pill text colour"
```

---

### Task 3: Move Card Tags Inside Image Overlay + Fix Dead Code (`PlaceCard.tsx`)

**Files:**
- Modify: `components/places/PlaceCard.tsx`

Two changes: (a) move tags from below-card to inside the image overlay, (b) remove dead `|| true` logic.

- [ ] **Step 1: Update `nameSize` variable to spec §2.5 values (line 26–29)**

```tsx
// CURRENT (lines 26–29):
const nameSize =
  variant === 'hero' ? 'text-2xl font-bold lg:text-base lg:font-semibold' :
  variant === 'wide' ? 'text-xl font-semibold lg:text-base lg:font-semibold' :
  'text-base font-semibold'

// REPLACE WITH (spec §2.5: hero 26px bold, wide 22px bold, default 16px semibold):
const nameSize =
  variant === 'hero' ? 'text-[26px] font-bold lg:text-base lg:font-semibold' :
  variant === 'wide' ? 'text-[22px] font-bold lg:text-base lg:font-semibold' :
  'text-[16px] font-semibold'
```

Note: `lg:text-base lg:font-semibold` overrides are kept — on desktop the grid collapses to uniform columns, so hero/wide cards are visually equal to standard, and the smaller text avoids over-scaling.

- [ ] **Step 2: Fix the dead code at line 70**

```tsx
// CURRENT line 70:
{(variant !== 'hero' || true) && (
  <div className={variant === 'hero' ? 'hidden lg:block mt-2 px-0.5' : 'mt-2 px-0.5'}>
    <p className="truncate text-xs text-warm-gray-mid">{locationLine}</p>
  </div>
)}

// REPLACE WITH (removes || true — hero variant no longer shows below-card location line on mobile):
{variant !== 'hero' && (
  <div className="mt-2 px-0.5">
    <p className="truncate text-xs text-warm-gray-mid">{locationLine}</p>
  </div>
)}
```

- [ ] **Step 3: Move the tag pills inside the image container (do Steps 3 and 4 together — do not commit Step 4 before Step 3 or tags will disappear)**

The tags block currently lives OUTSIDE the image container div (after the closing `</div>` on line 67). Move it inside the overlay div, below the name and location. Also:
- Update gradient to spec (`from-black/72 via-black/20`)
- Make location line **unconditional** — spec §2.5 shows `📍 Neighbourhood, City` for all card variants (not just hero)
- Fix location text styles to spec exact values: `text-[11px] text-white/72 mb-1.5` with `📍` prefix

```tsx
// CURRENT overlay (lines 61–66), REPLACE WITH:
<div className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/72 via-black/20 to-transparent ${namePadding}`}>
  <p className={`font-display ${nameSize} leading-tight text-white`}>{place.name}</p>
  {/* Location — shown in overlay for all variants (spec §2.5) */}
  <p className="text-[11px] text-white/72 mb-1.5">📍 {locationLine}</p>
  {/* Tags — moved inside overlay */}
  {!searchMode && tasteTags.length > 0 && (
    <div className="flex flex-wrap gap-1">
      {tasteTags.map((tag) => (
        <span
          key={tag}
          className="rounded-full bg-accent/80 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm"
        >
          {tag}
        </span>
      ))}
    </div>
  )}
</div>
```

- [ ] **Step 4: Remove the old below-card tags block (lines 83–95)**

Delete these lines entirely — the tags are now inside the overlay:

```tsx
// DELETE lines 83–95:
{/* Tags — browse mode only */}
{!searchMode && tasteTags.length > 0 && (
  <div className="mt-2 flex flex-wrap gap-1 px-0.5">
    {tasteTags.map((tag) => (
      <span
        key={tag}
        className="rounded-full bg-accent/10 px-2.5 py-0.5 text-[10px] font-medium text-accent"
      >
        {tag}
      </span>
    ))}
  </div>
)}
```

- [ ] **Step 5: Verify full updated PlaceCard structure**

After all edits, the JSX structure inside the `<Link>` should be:

```tsx
<Link href={`/place/${place.id}`} className="group block">
  <div className="relative overflow-hidden rounded-2xl bg-stone-100 transition-shadow duration-200 hover:shadow-lg">
    <div className={`relative ${aspectClass} w-full`}>
      {/* image or fallback */}
    </div>
    {/* Featured badge */}
    {place.featured && ( /* ... */ )}
    <BookmarkButton id={place.id} className="absolute right-2 top-2" />
    {/* Name + location + tags — all inside overlay (spec §2.5) */}
    <div className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/72 via-black/20 to-transparent ${namePadding}`}>
      <p className={`font-display ${nameSize} leading-tight text-white`}>{place.name}</p>
      {/* Location line — unconditional, all variants (spec §2.5) */}
      <p className="text-[11px] text-white/72 mb-1.5">📍 {locationLine}</p>
      {!searchMode && tasteTags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {tasteTags.map(tag => (
            <span key={tag} className="rounded-full bg-accent/80 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">{tag}</span>
          ))}
        </div>
      )}
    </div>
  </div>
  {/* Below-card location — default and wide only (spec §2.5) */}
  {variant !== 'hero' && (
    <div className="mt-2 px-0.5">
      <p className="truncate text-xs text-warm-gray-mid">{locationLine}</p>
    </div>
  )}
  {/* Search matched line */}
  {searchMode && matchedTags.length > 0 && (
    <p className="mt-1.5 px-0.5 text-xs font-medium text-accent">
      ✦ Matched for: {matchedTags.map(t => t.replace(/-/g, ' ')).join(' · ')}
    </p>
  )}
</Link>
```

- [ ] **Step 6: Run dev server and verify**

```bash
npm run dev
```
Check at 390px:
- Tags appear **on the image**, bottom-left, as white pills with terracotta background, not below the card
- All cards show `📍 Neighbourhood, City` inside the image overlay (11px, white/72)
- Default and wide cards also show location text below card
- Hero card shows location inside overlay only (not below)

- [ ] **Step 7: Commit**

```bash
git add components/places/PlaceCard.tsx
git commit -m "fix: card overlay tags, nameSize per spec, location inside overlay for all variants"
```

---

## Chunk 2: Component Rebuilds + Header Updates

### Task 4: Emoji Category Icons (`CategoryChips.tsx`)

**Files:**
- Modify: `components/filters/CategoryChips.tsx`

Replace text pills with Airbnb-style emoji icon circles. The `wrap` prop behaviour (sidebar, text pills) is **unchanged** — icon circles apply only to the default horizontal-scroll mobile row.

The `CHIPS` data array, `isChipActive`, and `toggleChip` logic are all kept intact. Only the rendering changes.

**Verified CHIPS labels** (from current `CategoryChips.tsx` line 14–28): `'Date night'`, `'Brunch'`, `'Cozy'`, `'Chic'`, `'Elegant'`, `'Playful'`, `'Late night'`, `'Spa'`, `'Manicure'`, `'Solo'`, `"Girls' night"`, `'Dessert'`, `'Rainy day'`, `'Sunday a.m.'`. All `CHIP_ICONS` keys below match these exact label strings.

- [ ] **Step 1: Add the emoji icon map constant above the `CHIPS` array**

```tsx
// Add after line 13 (before CHIPS definition):
// Emoji assignments per spec §2.2. Solo → 💆, Spa → 💅 (matches spec exactly).
// Spec §2.2 defines icons for the 9 primary categories.
// Extra entries below cover additional chips in the CHIPS array that aren't in the spec's abbreviated list.
const CHIP_ICONS: Record<string, string> = {
  // Spec §2.2 primary categories
  'Date night':   '🕯️',
  'Brunch':       '☀️',
  'Late night':   '🌙',
  'Cozy':         '🌿',
  'Solo':         '💆',
  "Girls' night": '🥂',
  'Spa':          '💅',
  'Dessert':      '🍮',
  // Additional CHIPS array entries — not in spec §2.2 abbreviated list but present in the actual chips
  'Chic':         '💎',
  'Elegant':      '🌸',
  'Playful':      '🎭',
  'Rainy day':    '🌧️',
  'Sunday a.m.':  '☕',
  // 'Manicure' intentionally omitted — falls through to default '✦' fallback
}
```

- [ ] **Step 2: Replace the chip element rendering — both return statements — with the code below**

The "All" item is defined inline. Steps 2 and 3 are combined: replace everything from the `const chipElements = ...` line through the final `return (...)` at the end of the component.

```tsx
// REPLACE everything from `const chipElements = chips.map(...)` through the final closing `}` of the component with:

// All-clear item (non-wrap mode only)
// Shows active underline when no filters are selected (spec §2.2 active state)
const noFiltersActive =
  activeTags.tasteTags.length === 0 &&
  activeTags.intentTags.length === 0 &&
  activeTags.momentTags.length === 0

const allItem = (
  <button
    key="__all__"
    onClick={() => onChange({ ...activeTags, tasteTags: [], intentTags: [], momentTags: [] })}
    aria-label="Show all places"
    className={cn(
      'flex flex-col items-center gap-1.5 px-2 pb-2 pt-1.5 flex-shrink-0 min-w-[52px] border-b-2 transition-all',
      noFiltersActive ? 'border-foreground' : 'border-transparent'
    )}
  >
    <div className={cn(
      'flex h-11 w-11 items-center justify-center rounded-full text-xl transition-all',
      noFiltersActive ? 'bg-foreground' : 'bg-black/5'
    )}>
      <span style={noFiltersActive ? { filter: 'grayscale(1) brightness(10)' } : undefined}>
        🌍
      </span>
    </div>
    <span className={cn(
      'text-[10px] whitespace-nowrap',
      noFiltersActive ? 'font-bold text-foreground' : 'font-medium text-warm-gray-mid'
    )}>
      All
    </span>
  </button>
)

const iconChipElements = chips.map(({ label, active, ...chip }) => (
  <button
    key={label}
    onClick={() => onChange(toggleChip({ label, ...chip }, activeTags))}
    aria-pressed={active}
    className={cn(
      'flex flex-col items-center gap-1.5 px-2 pb-2 pt-1.5 flex-shrink-0 min-w-[52px] border-b-2 transition-all',
      active ? 'border-foreground' : 'border-transparent'
    )}
  >
    <div className={cn(
      'flex h-11 w-11 items-center justify-center rounded-full text-xl transition-all',
      active ? 'bg-foreground' : 'bg-black/5'
    )}>
      <span style={active ? { filter: 'grayscale(1) brightness(10)' } : undefined}>
        {CHIP_ICONS[label] ?? '✦'}
      </span>
    </div>
    <span className={cn(
      'text-[10px] whitespace-nowrap',
      active ? 'font-bold text-foreground' : 'font-medium text-warm-gray-mid'
    )}>
      {label}
    </span>
  </button>
))

// Wrap mode — keep existing text pills (sidebar)
if (wrap) {
  return (
    <div className="flex flex-wrap gap-2">
      {chips.map(({ label, active, ...chip }) => (
        <button
          key={label}
          onClick={() => onChange(toggleChip({ label, ...chip }, activeTags))}
          aria-pressed={active}
          className={cn(
            'whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-all active:scale-95',
            active
              ? 'border-accent bg-accent text-white'
              : 'border-border bg-background text-warm-gray-mid hover:border-accent/50 hover:text-foreground'
          )}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

// Default mode — emoji icon circles with horizontal scroll
return (
  <div className="overflow-x-auto scrollbar-none -mx-4">
    <div className="flex px-2">
      {allItem}
      {iconChipElements}
    </div>
  </div>
)
```

- [ ] **Step 3: Remove the HScrollRow import** (it becomes dead after Step 2 replaces both return statements)

```tsx
// REMOVE line 4:
import HScrollRow from '@/components/ui/HScrollRow'
```

- [ ] **Step 4: Run dev server and verify**

```bash
npm run dev
```
At 390px width:
- Horizontal row of emoji circles with labels below
- "All" item first (🌍 globe)
- Active item has dark filled circle, white emoji, bold label, underline indicator
- Inactive items have light grey circle, coloured emoji, grey label
- Row scrolls horizontally on small screens
- Sidebar (wrap=true) still shows text pills — unchanged

- [ ] **Step 5: Commit**

```bash
git add components/filters/CategoryChips.tsx
git commit -m "feat: emoji category icon circles replace text chips (mobile horizontal scroll)"
```

---

### Task 5: Desktop Nav Search Pill + Height Reduction (`TopNav.tsx`)

**Files:**
- Modify: `components/layout/TopNav.tsx`

Add a compact static search pill in the centre of the desktop nav. Reduce nav padding for a 48px-equivalent height. The pill is a display element — clicking it focuses the sidebar search.

**Note:** The existing `links` array includes `{ href: '/saved', label: 'Saved' }`. The rewrite below removes it from `links` and replaces it with a dedicated `♡ Saved` pill button as specified in §2.3. This is an intentional restructure, not an accidental deletion.

- [ ] **Step 1: Rewrite `TopNav.tsx` with the search pill**

```tsx
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

import { Heart } from 'lucide-react'

const links = [
  { href: '/', label: 'Discover' },
  { href: '/submit', label: 'Submit a place' },
]

export default function TopNav() {
  const pathname = usePathname()

  return (
    <nav className="hidden lg:block sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border/50">
      <div className="mx-auto flex max-w-screen-xl items-center gap-6 px-8 py-2.5">
        {/* Wordmark */}
        <span className="font-display text-xl font-semibold tracking-tight text-foreground flex-shrink-0">
          Vibe Index
        </span>

        {/* Static search pill — display only, clicking focuses sidebar search */}
        <div className="flex-1 max-w-[280px]">
          <div className="flex items-center gap-2 rounded-full border border-black/[0.12] bg-white px-3 py-1 shadow-sm cursor-pointer hover:border-black/[0.20] transition-colors">
            <span className="text-accent text-xs">✦</span>
            <span className="text-xs text-warm-gray-mid italic flex-1 overflow-hidden text-ellipsis whitespace-nowrap">
              Explore a vibe / Any city · Any mood
            </span>
          </div>
        </div>

        {/* Nav links + ♡ Saved pill */}
        <div className="ml-auto flex items-center gap-5">
          {links.map(({ href, label }) => {
            const isActive = pathname === href
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'text-sm font-medium transition-colors whitespace-nowrap',
                  // Active state uses text-foreground (Airbnb-style — strong but not coloured) rather than text-accent
                  isActive ? 'text-foreground font-semibold' : 'text-warm-gray-mid hover:text-foreground'
                )}
              >
                {label}
              </Link>
            )
          })}
          {/* ♡ Saved pill button — spec §2.3 */}
          <Link
            href="/saved"
            className="flex items-center gap-1.5 rounded-full border border-border bg-white px-3 py-1.5 text-sm font-medium text-foreground shadow-sm hover:border-foreground/20 transition-colors"
          >
            <Heart className="h-3.5 w-3.5" strokeWidth={1.6} />
            Saved
          </Link>
        </div>
      </div>
    </nav>
  )
}
```

- [ ] **Step 2: Run dev server and verify at 1024px+**

```bash
npm run dev
```
At 1024px:
- Nav height ~48px (padding `py-2.5` = 10px top+bottom + 28px line-height ≈ 48px)
- Wordmark left, search pill centre (max 280px), links right
- Search pill text single line, truncates with ellipsis
- No text wrapping in nav

- [ ] **Step 3: Commit**

```bash
git add components/layout/TopNav.tsx
git commit -m "feat: add compact search pill + reduce height in desktop nav"
```

---

### Task 6: Mobile Header Refinement + Skeleton Grid (`HomeClient.tsx`)

**Files:**
- Modify: `components/HomeClient.tsx`

Two changes: (a) refine the mobile header saved button to a styled circular button, (b) apply editorial grid pattern to skeleton cards during loading.

- [ ] **Step 1: Fix wordmark size and styled saved button (mobile header)**

Fix the wordmark `text-2xl` (24px) → `text-[26px]` per spec §2.2, and replace the plain Heart Link with a styled circular button:

```tsx
// CURRENT line 181:
<h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">

// REPLACE WITH (spec §2.2 specifies 26px):
<h1 className="font-display text-[26px] font-semibold tracking-tight text-foreground">
```

```tsx
// CURRENT (lines 186–188):
<Link href="/saved" aria-label="Saved places">
  <Heart className="h-5 w-5 text-warm-gray-mid" strokeWidth={1.6} />
</Link>

// REPLACE WITH:
<Link
  href="/saved"
  aria-label="Saved places"
  className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-white shadow-sm transition hover:border-foreground/20"
>
  <Heart className="h-4 w-4 text-foreground" strokeWidth={1.6} />
</Link>
```

- [ ] **Step 2: Apply editorial grid to skeleton cards**

```tsx
// CURRENT (line 354–355):
{isLoading && allPlaces.length === 0
  ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
  : allPlaces.map(place => ( /* existing place cards */ ))
}

// REPLACE only the true-branch (the `? Array.from(...)` part) WITH:
// Inline formula matches spec §5 getCardVariant logic exactly:
//   index 0 → hero, (index-1) % 5 === 4 → wide (positions 5, 10, 15…), else default
{isLoading && allPlaces.length === 0
  ? Array.from({ length: 6 }).map((_, i) => {
      const variant: 'hero' | 'wide' | 'default' =
        i === 0 ? 'hero' : (i - 1) % 5 === 4 ? 'wide' : 'default'
      const colClass = variant !== 'default' ? 'col-span-2 lg:col-span-1' : ''
      return (
        <div key={i} className={colClass}>
          <SkeletonCard variant={variant} />
        </div>
      )
    })
  : allPlaces.map(place => ( /* false-branch unchanged — do not modify */ ))
}
```

- [ ] **Step 3: Check if SkeletonCard accepts a `variant` prop**

```bash
cat components/places/SkeletonCard.tsx
```

If `SkeletonCard` does not accept a `variant` prop, add one:

```tsx
// In SkeletonCard.tsx — add variant support:
interface SkeletonCardProps {
  variant?: 'default' | 'hero' | 'wide'
}

export default function SkeletonCard({ variant = 'default' }: SkeletonCardProps) {
  const aspectClass =
    variant === 'hero' ? 'aspect-[16/9] lg:aspect-[3/4]' :
    variant === 'wide' ? 'aspect-[21/9] lg:aspect-[3/4]' :
    'aspect-[3/4]'

  return (
    <div className="animate-pulse rounded-2xl bg-stone-200 overflow-hidden">
      <div className={aspectClass} />
    </div>
  )
}
```

If it already accepts `variant`, skip this and just pass the prop in Step 2.

- [ ] **Step 4: Run dev server and verify**

```bash
npm run dev
```
Mobile (390px):
- Saved button is a white circular button with heart icon (not a plain link)
- On first load, skeleton cards follow editorial pattern: first skeleton is full-width 16:9, skeletons 1–4 are 3:4, skeleton 5 is full-width 21:9

- [ ] **Step 5: Commit**

```bash
git add components/HomeClient.tsx
git commit -m "fix: styled saved button + editorial skeleton grid on home page"
```

If SkeletonCard was also modified:
```bash
git add components/HomeClient.tsx components/places/SkeletonCard.tsx
git commit -m "fix: styled saved button + editorial skeleton grid on home page"
```

---

## Final Verification

- [ ] **Update E2E chip selectors if needed**

The `CategoryChips` component now renders `<button>` elements with `flex-col` icon circles instead of the old text pill buttons. If `tests/e2e/design-check.spec.ts` targets chip elements by class (e.g. `rounded-full border px-4 py-2`) those selectors will no longer match. Before running tests:

```bash
grep -n "chip\|Chip\|CategoryChips\|px-4 py-2" tests/e2e/design-check.spec.ts
```

Update any stale selectors to target `button[aria-pressed]` or the new `flex-col items-center` structure. The `aria-pressed` attribute is reliable for active/inactive state assertions.

- [ ] **Run full E2E test suite**

```bash
npm run test:e2e
```
Expected: all existing tests pass.

- [ ] **Visual check — mobile (390px)**
  1. Open http://localhost:3000 at 390px
  2. Emoji category icons visible, scrollable, "All" item first
  3. Tap a category — active item has dark circle, underline indicator
  4. Feed cards show tags **on the image** (not below)
  5. Hero card (first) is full-width 16:9
  6. Card 6 (index 5) is full-width 21:9 wide
  7. Bookmark a place → terracotta heart, not red
  8. Saved button in header is a white circle button

- [ ] **Visual check — desktop (1280px)**
  1. Nav: wordmark + search pill (no wrapping) + links
  2. Sidebar: city selector + tag filters with warm accent tint on segment control
  3. Grid: 3–4 uniform columns, all cards same 3:4 aspect
  4. Tags on cards inside the image overlay, not below

- [ ] **PR 1 is ready to merge**

---

## PR 2 Scope (Cascade — separate PR)

These are follow-on fixes to cascade the home redesign to other pages:

| File | Change |
|---|---|
| `app/saved/page.tsx` | Verify hero-per-city grid is using updated PlaceCard (tags in overlay) — likely automatic |
| `app/place/[id]/page.tsx` | Verify tag pill colours on detail page (should inherit from PlaceCard changes) |
| `app/submit/page.tsx` | Minor — verify form input styles are consistent |
| `components/layout/BottomNav.tsx` | Verify tab styling is consistent with updated design |
