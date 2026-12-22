# Vibe Index — UI/UX Redesign Design Spec
**Date:** 2026-03-15
**Scope:** Home-first redesign (PR 1), cascade to saved/detail/submit (PR 2)
**Reference:** Airbnb — elegant, modern, visually appealing, intuitive
**Approved mockup:** `.superpowers/brainstorm/5331-1773605159/home-design-v4.html`

---

## 1. Context

The current Vibe Index home page has a solid design foundation (Cormorant Garamond + DM Sans, #C4622D terracotta palette, warm off-white background) but several critical gaps prevent it from reaching Airbnb-quality:

1. The editorial mixed grid (hero + 2-col + wide every 5th) was spec'd in Session 7 but never fully shipped — desktop reverts to a uniform grid via `lg:col-span-1`
2. The search bar is positioned below the title/tagline header, treating it as a utility rather than the primary discovery affordance
3. Category chips are text-only pills with no visual personality — Airbnb's category icons are joyful and scannable
4. Several hardcoded colours (`#FF4D4D` bookmark in `BookmarkButton.tsx`, `gray-200`, `gray-600`) break design system consistency

**Goal:** Ship a comprehensive home page redesign that makes Vibe Index feel as polished and intentional as Airbnb — from the first scroll impression through to the feed.

---

## 2. Design Decisions

### 2.1 Grid Strategy

| Breakpoint | Layout |
|---|---|
| Mobile (default) | Editorial mixed grid |
| Desktop (lg+) | Uniform Airbnb-style grid |

**Mobile editorial grid pattern:**
- Card 0: `col-span-2`, `aspect-[16/9]` — **hero** (full-width cinematic)
- Cards 1–4: `col-span-1`, `aspect-[3/4]` — **standard** (two pairs of 2 columns)
- Card 5: `col-span-2`, `aspect-[21/9]` — **wide** (full-width cinematic)
- Repeating: hero(0), standard(1,2,3,4), wide(5), standard(6,7,8,9), wide(10), ...

**Desktop grid:**
- `grid-cols-3` at `lg`, `grid-cols-4` at `xl`
- All cards uniform `aspect-[3/4]`
- No `col-span-2` on desktop — clean, consistent, Airbnb-like
- Featured cards get a subtle terracotta accent ring (`ring-1 ring-accent/40`)

### 2.2 Mobile Header (sticky)

Structure (top to bottom):
1. **Brand row** — `Vibe Index` wordmark (Cormorant Garamond, 26px, weight 600) left-aligned + saved ♡ button right (36×36px white circle, border)
2. **Tagline** — "Find places by feel" in DM Sans 10px muted, below wordmark
3. **Search pill** — full-width, black border (`border-fg`), 1.5px, rounded-full, 48px min-height. ✦ icon left (accent), "Explore a vibe / Any city · Any mood" centre, ⊞ filter button right (28px accent circle). Box shadow md.
4. **Category icons row** — horizontal scroll, no scrollbar. Each item: 44×44px circle + 10px label below. Active state: circle fills `bg-fg`, emoji filter `grayscale(1) brightness(10)` (appears white), label bold. Underline tab indicator on active item (`border-bottom: 2px solid var(--fg)`).

The "All" icon clears all filters by calling the existing `onChange` prop with empty tag arrays:
```tsx
onChange({ ...activeTags, tasteTags: [], intentTags: [], momentTags: [] })
```
The `wrap` prop variant (used in the sidebar) retains the existing text-pill layout — icon circles are for the horizontal-scroll mobile row only.

**Category icon map:**
| Label | Emoji | Maps to |
|---|---|---|
| All | 🌍 | Clear all tag filters |
| Date | 🕯️ | intent: date |
| Brunch | ☀️ | intent: brunch |
| Late | 🌙 | moment: late-night |
| Cozy | 🌿 | taste: cozy |
| Solo | 💆 | intent: solo |
| Girls' | 🥂 | intent: group |
| Spa | 💅 | intent: spa |
| Dessert | 🍮 | intent: dessert |

### 2.3 Desktop Header (sticky top nav)

Single row, 48px height, `bg-background/95 backdrop-blur-sm border-b border-border/50`:

- **Left:** `Vibe Index` wordmark (20px, Cormorant, weight 600)
- **Centre:** Static search pill display (not a real input — it opens the search on click). `max-width: 280px`, `flex: 1`, rendered as a `<div>` with `white-space: nowrap; overflow: hidden; text-overflow: ellipsis` on the placeholder `<span>`. Border `1.5px solid rgba(0,0,0,0.12)`, padding `4px 12px`.
- **Right:** Nav links (`Discover` active, `Submit a place`) + `♡ Saved` pill button

Note: `VibeSearch.tsx` (an `<input>` element) requires no `text-overflow` changes — browser-native inputs already truncate placeholder text. The `white-space: nowrap` fix applies to the static nav pill `<div>` in `TopNav.tsx`, which is a new element to be added.

### 2.4 Desktop Sidebar (sticky, left of feed)

Width: `w-64 xl:w-72`. Contains:
1. Full `VibeSearch` input (the real search input — `VibeSearch.tsx` unchanged)
2. City selector
3. Tag filter groups: **Vibe** / **Intent** / **Moment** — all expanded (no tabs), pills with correct active state (see §2.7)
4. "Clear all filters" link at bottom

### 2.5 Cards

**Structural change required in `PlaceCard.tsx`:** The tag pills must be moved from below the card wrapper (their current position outside the image `<div>`) to *inside* the image container `<div>`, positioned absolutely at the bottom above the gradient. The card name and tags both live inside the overlay `<div>`.

**Overlay gradient:** `from-black/72 via-black/20 to-transparent` (direction: `to-top`)

**Card content structure (inside image container):**
```tsx
<div className="absolute inset-0 bg-gradient-to-t from-black/72 via-black/20 to-transparent flex flex-col justify-end p-3">
  {/* name */}
  <p className="font-display ...">Place name</p>
  {/* location */}
  <p className="text-[11px] text-white/72 mb-1.5">📍 Neighbourhood, City</p>
  {/* tags — MOVED inside overlay */}
  <div className="flex gap-1 flex-wrap">
    {tags.map(tag => (
      <span className="text-[10px] font-medium bg-accent/80 text-white px-[7px] py-[2px] rounded-full backdrop-blur-sm">{tag}</span>
    ))}
  </div>
</div>
```

**Card sizing per variant:**
- Hero: `text-[26px] font-bold` (Cormorant)
- Standard: `text-[16px] font-semibold` (Cormorant)
- Wide: `text-[22px] font-bold` (Cormorant)

**Bookmark button:** 30×30px white/88 circle, `backdrop-blur-sm`, top-right. Saved state uses accent colour (see §2.7). `BookmarkButton.tsx` controls this.

**Featured badge:** `bg-black/42 backdrop-blur-sm` pill, top-left, `✦ Curated` label, 9px font

**Dead code fix — `PlaceCard.tsx` line ~70:**
```tsx
// CURRENT (broken — || true makes this always show):
{(variant !== 'hero' || true) && (
  <p className="...location line...">...</p>
)}

// CORRECT:
{variant !== 'hero' && (
  <p className="...location line...">...</p>
)}
```
The location line below the card (outside the image) should only appear for `default` and `wide` variants, not `hero`.

### 2.6 Interpretation Strip

Unchanged from current implementation — correct per spec:
- `bg-accent/[0.07]` background, `border-l-2 border-accent`
- `✦ Results for [query]` text + result count pill + "Clear" link

### 2.7 Colour Corrections

| Element | File | Current | Correct |
|---|---|---|---|
| Bookmark icon (saved fill) | `BookmarkButton.tsx` | `'#FF4D4D'` | `'var(--accent)'` or `#C4622D` |
| Bookmark icon (saved stroke) | `BookmarkButton.tsx` | `'#FF4D4D'` | `'var(--accent)'` |
| Bookmark icon (unsaved stroke) | `BookmarkButton.tsx` | `'#374151'` | `currentColor` (inherits from parent) |
| Tag filter segment control bg | `TagFilter.tsx` line ~73 | `bg-gray-100` | `bg-accent/[0.06]` |
| Tag pill inactive text | `TagFilter.tsx` line ~124 | `text-gray-600` | `text-warm-gray-mid` (already a custom token) |
| Tag pill active state | `TagFilter.tsx` | `border-accent bg-accent text-white` | ✅ already correct — do NOT change |
| Card overlay tag pills | `PlaceCard.tsx` | `bg-accent/10 text-accent` (below card) | `bg-accent/80 text-white backdrop-blur-sm` (inside overlay) |

Note: `bg-accent/80` (and any arbitrary opacity) works via Tailwind JIT — no `tailwind.config.ts` change required.

---

## 3. Files to Modify

### PR 1 — Home page redesign

| File | Change |
|---|---|
| `components/HomeClient.tsx` | Grid logic rewrite — editorial mobile + uniform desktop. Header restructure. Category icons row replacing chips. |
| `components/filters/CategoryChips.tsx` | Replace text pills with emoji icon + label circles. Add "All" item with clear-all behaviour. Icon layout applies only when `wrap` prop is false (mobile horizontal scroll). |
| `components/filters/TagFilter.tsx` | (a) Segment control container: `bg-gray-100` → `bg-accent/[0.06]`. (b) Inactive pill text: `text-gray-600` → `text-warm-gray-mid`. Active pill state unchanged. |
| `components/places/PlaceCard.tsx` | Move tag pills inside image overlay div. Fix dead code line ~70 (`|| true` removal). Adjust overlay gradient. Card name sizing per variant. |
| `components/actions/BookmarkButton.tsx` | Replace `'#FF4D4D'` fill/stroke with `'var(--accent)'`. Unsaved stroke → `currentColor`. |
| `components/layout/TopNav.tsx` | Reduce height to 48px. Add static search pill `<div>` in centre with `white-space: nowrap; overflow: hidden; text-overflow: ellipsis` on placeholder span. |

### PR 2 — Cascade (follow-up)

| File | Change |
|---|---|
| `app/saved/page.tsx` | Verify editorial grid (hero per city already present). Fix bookmark colour via `BookmarkButton` change above. |
| `app/place/[id]/page.tsx` | Apply consistent tag pill colours. Fix bookmark colour. |
| `app/submit/page.tsx` | Ensure consistent form styling with updated design tokens. |
| `components/layout/BottomNav.tsx` | Verify tab icons consistent with updated design. |

---

## 4. Design System Reference

```
Accent:      #C4622D  (burnt terracotta)
Background:  #FAF9F7  (warm off-white)
Foreground:  #1A1814  (warm near-black)
Mid grey:    #8C7B72  (Tailwind: text-warm-gray-mid)
Light grey:  #B8A89F
Border:      rgba(0,0,0,0.08)

Display:     Cormorant Garamond — headings, card names, wordmark (font-display)
Body:        DM Sans — all UI text, labels, pills, descriptions (font-sans)

Radius:      sm=8px  md=12px  lg=16px  xl=24px  full=9999px
Shadow sm:   0 1px 4px rgba(0,0,0,0.06)
Shadow md:   0 4px 16px rgba(0,0,0,0.10)
Shadow lg:   0 8px 32px rgba(0,0,0,0.14)
```

---

## 5. Mobile Grid Implementation Logic

```tsx
// In HomeClient.tsx — determine card variant per index
function getCardVariant(index: number): 'hero' | 'wide' | 'default' {
  if (index === 0) return 'hero'
  // Pattern: hero(0), standard(1,2,3,4), wide(5), standard(6,7,8,9), wide(10)...
  // 4 standard cards between each wide card
  const adjusted = index - 1 // 0-indexed after hero
  if (adjusted % 5 === 4) return 'wide' // positions 5, 10, 15...
  return 'default'
}

// Grid classes per variant (mobile-first, desktop reverts to uniform):
// hero:    "col-span-2 aspect-[16/9]   lg:col-span-1 lg:aspect-[3/4]"
// wide:    "col-span-2 aspect-[21/9]   lg:col-span-1 lg:aspect-[3/4]"
// default: "col-span-1 aspect-[3/4]"
```

**Skeleton loading state:** During loading, skeletons should honour the editorial pattern:
- Skeleton 0: `col-span-2 aspect-[16/9]` (hero skeleton)
- Skeletons 1–4: `col-span-1 aspect-[3/4]` (standard skeletons)
- Skeleton 5: `col-span-2 aspect-[21/9]` (wide skeleton)

Apply `getCardVariant(index)` to skeleton cards in `SkeletonCard` rendering logic inside `HomeClient.tsx`.

---

## 6. Verification

### Manual checks
1. `npm run dev` — open http://localhost:3000 at 390px width
2. Verify: wordmark visible, search pill full-width with single-line placeholder, category icons scroll
3. Tap a category icon — feed filters, interpretation strip appears with correct count
4. Verify hero card (index 0) is full-width 16:9 on mobile
5. Scroll to card 6 (index 5) — verify wide 21:9 card
6. Verify tags appear on the image overlay (not below the card)
7. Bookmark a place — verify saved state uses terracotta (#C4622D), not red
8. Resize to 1024px — verify 3-col uniform grid, sidebar visible, category icons replaced by sidebar filters
9. Desktop nav search pill: single line, no text wrapping, placeholder truncates with ellipsis
10. TagFilter segment control background: warm accent tint, not gray

### Automated tests
- `npm run test:e2e` — existing Playwright tests in `tests/e2e/`
- Update `tests/e2e/design-check.spec.ts` if grid selector logic changes
