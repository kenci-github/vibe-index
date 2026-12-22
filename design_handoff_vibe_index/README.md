# Design Handoff: Vibe Index UI Redesign

## Overview

This package contains a high-fidelity interactive prototype of a redesigned Vibe Index UI, inspired by Airbnb's modern minimalist aesthetic. The goal is to replace the current dark-overlay card grid and sidebar with a cleaner, more accessible, fully responsive layout.

---

## About the Design Files

The file `Vibe_Index_Prototype.html` is a **design reference built in HTML/React** — a prototype showing the intended look, feel, and interactions. It is **not** production code to be copied directly.

Your task is to **recreate this design in the existing Vibe Index codebase**, using its established framework, component library, routing, and data layer. Match the visual output as closely as possible while adapting the implementation to fit your existing architecture.

---

## Fidelity

This is a **high-fidelity prototype**. Recreate it pixel-precisely:
- Exact colors (tokens provided below)
- Exact typography (Plus Jakarta Sans)
- Exact spacing, radius, and shadow values
- All hover states, animations, and transitions
- Full responsive behaviour across mobile, tablet, and desktop

---

## Design Tokens

### Colors
```
--accent:        oklch(0.58 0.14 32)    /* coral/terracotta — primary CTA, active states */
--accent-light:  oklch(0.95 0.04 32)    /* accent tint — pill backgrounds, banners */
--accent-mid:    oklch(0.72 0.11 32)    /* accent mid — hover fills */
--border:        oklch(0.91 0.008 55)   /* subtle warm grey borders */
--muted:         oklch(0.52 0.01 55)    /* secondary text, labels */
--dim:           oklch(0.72 0.008 55)   /* tertiary text, icons */
--surface:       oklch(0.975 0.007 55)  /* input and chip backgrounds */
--bg:            oklch(0.985 0.006 55)  /* page background (warm off-white) */
--card:          #ffffff                /* card background */
--text:          oklch(0.18 0.01 50)    /* primary text (warm near-black) */
```

> **Accent color variants** (user-switchable via settings):
> - Coral (default): `oklch(0.58 0.14 32)`
> - Sage: `oklch(0.50 0.10 155)`
> - Indigo: `oklch(0.50 0.16 270)`

### Typography
- **Font family**: `Plus Jakarta Sans` (Google Fonts, weights 300–800)
- **Logo**: weight 800, size 18px, letter-spacing -0.04em
- **Section labels**: weight 700, size 9.5–10px, letter-spacing 0.12em, UPPERCASE
- **Card title**: weight 700, size 14px, letter-spacing -0.02em
- **Body / filter pills**: weight 400–600, size 12–13.5px
- **Tags / badges**: weight 600, size 10px

### Spacing & Radius
```
Card border-radius:   14px
Sidebar width:        252px (tablet: 220px)
Header height:        68px (mobile: 58px)
Page padding:         28px horizontal (mobile: 16px)
Card gap (default):   18px
Card gap (compact):   14px
Card gap (airy):      26px
Pill padding:         6px 14px
```

### Shadows
```
Card (rest):   0 1px 5px oklch(0.1 0.02 50 / 0.06)
Card (hover):  0 8px 30px oklch(0.1 0.02 50 / 0.13)
Dropdown:      0 8px 28px oklch(0 0 0 / 0.12)
Header:        backdrop-blur(14px) only, no box-shadow
Bottom sheet:  0 -4px 40px oklch(0 0 0 / 0.15)
```

---

## Screens & Views

### 1. App Shell

**Layout**: Full-height flex column. Sticky header → flex row (sidebar + main). Mobile: no sidebar, bottom tab bar fixed at bottom.

**Header** (`position: sticky`, `top: 0`, `z-index: 100`, `backdrop-filter: blur(14px)`):
- Left: Logo — "Vibe" in `--text`, "Index" in `--accent`, weight 800
- Center: Search pill (max-width 460px, centered with `margin: 0 auto`):
  - Border: 1.5px solid `--border`, radius 40px, height 42px
  - Focus state: border color → `--accent`, box-shadow `0 0 0 3px --accent-light`
  - Left icon: sparkle/star in `--accent`
  - Placeholder: `"Try 'dim cozy bar'…"`
  - Right icon: search in `--dim`
- Right: Nav links — Discover · Saved · Submit a place
  - Active: weight 700, border-bottom `2px solid --text`
  - Inactive: weight 500, color `--muted`

---

### 2. Sidebar (Desktop/Tablet only, hidden on mobile)

**Width**: 252px | **Background**: white | **Border-right**: 1px solid `--border`
**Position**: sticky to header bottom, full viewport height minus header

**City Dropdown**:
- Label: "CITY" in section label style
- Trigger button: full-width, border 1.5px `--border`, radius 11px, background `--surface`, font-weight 600
- Dropdown menu: white, radius 11px, shadow, overflow hidden
- Active city: background `--accent-light`, color `--accent`, weight 600

**Filter Sections** (Vibe / Intent / Moment):
- Section header: collapsible via chevron, UPPERCASE label + active count badge
- Count badge: background `--accent`, white text, radius 10px, padding 1px 6px, font-size 9px
- Collapsed state: chevron rotates -90deg (CSS transition 0.2s)
- Filter pills: see Filter Pill component below
- "Clear all filters" link: color `--accent`, underline, font-weight 600

---

### 3. Filter Pill Component

```
Default:  border 1.5px --border | bg transparent   | color oklch(0.38 0.01 50) | weight 400
Active:   border 1.5px --accent | bg --accent-light | color --accent            | weight 600
Padding:  6px 14px | border-radius: 20px | font-size: 12px
Transition: all 0.14s ease
```

---

### 4. Results Bar

Flex row, space-between, align-center.

- **Left**: `"{count} places"` in weight 700, size 15px + active filter names in `--muted` separated by ` · `
- **Right**:
  - "Show map" toggle button: radius 20px, border 1.5px `--border`. When active: background `oklch(0.18 0.01 50)`, color white
  - Sort dropdown: same pill style, shows "Sort: {value}" with chevron

**Sort options**: Featured first · Rating · Most reviewed · Name A–Z

---

### 5. Active Filter Banner

Shown when any filters are active (desktop). Full-width, below results bar, above grid.

```
padding: 11px 14px
background: --accent-light
border-left: 3px solid --accent
border-radius: 10px
margin-bottom: 20px
```

Contents: sparkle icon + "Showing results for" label + dismissible accent-colored chips for each active filter + "Clear" button right-aligned.

Each chip: `background: --accent`, white text, radius 20px, font-size 11px, weight 600, inline × icon.

---

### 6. Place Card — Photo-First Style (default)

```
border-radius: 14px
border: 1px solid --border
background: white
box-shadow: 0 1px 5px oklch(0.1 0.02 50 / 0.06)
hover: translateY(-2px), shadow → 0 8px 30px oklch(0.1 0.02 50 / 0.13)
transition: all 0.22s ease
```

**Image area** (height 195px desktop, 180px mobile):
- Gradient placeholder (or real photo): deep rich gradient using place's hue
- On hover: image scales to 1.05 (transition 0.45s ease, `transform-origin: center`)
- "Curated" badge (if applicable): top-left, `oklch(0.12 0.02 50 / 0.72)` bg, blur(10px), white text, UPPERCASE, 9.5px, weight 700
- Heart/save button: top-right, 34×34px circle
  - Default: white bg, dark icon
  - Saved: `--accent` bg, white icon
  - On save: spring scale animation to 1.45 (`cubic-bezier(0.34, 1.56, 0.64, 1)`, 0.25s)

**Info area** (padding 12px 14px 14px):
- Row 1: Place name (14px, weight 700, letter-spacing -0.02em) + Star rating (10px icon + 11.5px number, weight 600)
- Row 2: 📍 Location in `--muted`, 11.5px
- Row 3: Vibe tag chips (left) + place type (right, `--dim`, 10.5px)

**Vibe tag chips**: `--accent-light` bg, `--accent` text, 10px, weight 600, radius 20px, padding 3px 8px

---

### 7. Place Card — Overlay Style (variant)

```
border-radius: 14px
aspect-ratio: 3/4
overflow: hidden
```

- Full-bleed image background
- Gradient overlay: `linear-gradient(to top, oklch(0.07 0.02 50/0.92) 0%, oklch(0.14 0.02 50/0.45) 45%, transparent 100%)`
- Text sits at bottom: name (17px, weight 800, white), location (11.5px, `oklch(0.82 0.01 55)`), tags in solid `--accent` chips
- Heart button: `oklch(1 0 0 / 0.88)` bg with blur

---

### 8. Map Strip (Desktop, toggleable)

Height 200px, radius 14px, margin-bottom 20px. Subtle grid-line SVG overlay on a teal gradient bg. Place name pills positioned absolutely at approximate map coordinates. Hovering a pill scales it 1.06.

---

## Mobile Layout (< 768px)

### Key differences from desktop:

| Element | Desktop | Mobile |
|---|---|---|
| Sidebar | Sticky left panel (252px) | Hidden |
| Filter access | Sidebar pills | "Filters" button → bottom sheet |
| Header nav | Inline links | Removed |
| Bottom nav | None | Fixed tab bar (Discover · Saved · Submit) |
| Card grid | 3+ columns (auto-fill) | 1 column, full-width |
| Active filters | Banner above grid | Horizontal scroll chip row |
| Map toggle | Button in results bar | Hidden |

### Mobile Header (height 58px, padding 0 16px):
- Logo (left) + full-width search pill (flex: 1) only
- No nav links

### Mobile Filter Strip (horizontal scroll, `scrollbar: none`):
- "Filters" pill button (with active count badge if filters set) → opens bottom sheet
- Quick-access vibe chips (first 6 vibes) scrollable to the right

### Mobile Bottom Tab Bar (fixed, bottom: 0):
```
background: oklch(1 0 0 / 0.97)
backdrop-filter: blur(14px)
border-top: 1px solid --border
padding-bottom: env(safe-area-inset-bottom)  /* safe area for notch devices */
```
3 tabs: Discover (compass icon) · Saved (bookmark icon) · Submit (plus icon)
Active: color `--accent`, weight 700 | Inactive: `--muted`, weight 400

### Mobile Filter Bottom Sheet:
- Backdrop: `oklch(0 0 0 / 0.45)`, full-screen, tappable to dismiss
- Sheet: white, `border-radius: 20px 20px 0 0`, slides up (`translateY` animation, 0.3s `cubic-bezier(0.32,0.72,0,1)`)
- Drag handle: 36×4px, `--border` color, centered
- Header row: "Filters" title + "Clear all" link + × close button
- All three filter sections with wrapping pills
- CTA button: full-width, `--accent` bg, white text, radius 14px, height ~50px, weight 700

---

## Tablet Layout (768px – 1023px)

- Sidebar visible but narrower (220px)
- 2-column card grid

---

## Interactions & Animations

| Interaction | Behaviour |
|---|---|
| Filter pill toggle | Instant color swap (0.14s ease) |
| Card hover | translateY(-2px) + shadow (0.22s ease) |
| Card image hover | scale(1.05) (0.45s ease) |
| Heart save | Spring bounce scale(1.45) → scale(1) using `cubic-bezier(0.34,1.56,0.64,1)` 0.25s; icon fill + bg color swap |
| Bottom sheet open | slideUp from translateY(100%), 0.3s `cubic-bezier(0.32,0.72,0,1)` |
| Backdrop | fadeIn opacity 0→1, 0.2s ease |
| Map pin hover | scale(1.06), 0.15s |
| Dropdown open | Instant, with click-outside backdrop to dismiss |
| Sidebar section collapse | Chevron rotates -90deg, section height collapses (0.2s) |
| Search focus | Border → `--accent`, box-shadow `0 0 0 3px --accent-light` (0.17s) |

---

## State

| State variable | Type | Purpose |
|---|---|---|
| `activeVibes` | Set\<string\> | Selected vibe filters |
| `activeIntents` | Set\<string\> | Selected intent filters |
| `activeMoments` | Set\<string\> | Selected moment filters |
| `savedPlaces` | Set\<id\> | Saved/hearted place IDs |
| `city` | string | Selected city |
| `sortBy` | string | Current sort mode |
| `showMap` | boolean | Map strip visibility |
| `showFilterSheet` | boolean | Mobile filter sheet open |
| `searchQuery` | string | Free-text search |

**Filtering logic**: A place matches if it satisfies ANY active filter across ALL categories combined, AND matches the search query. If no filters are active in a category, that category is ignored (show all).

**Sorting**:
- Featured first: curated places first
- Rating: descending
- Most reviewed: descending by review count
- Name A–Z: alphabetical

---

## Assets & Icons

All icons are inline SVG. Sizes and paths:

| Icon | Size | Usage |
|---|---|---|
| Sparkle/star polygon | 13px | Search prefix, banner, curated badge |
| Heart | 15px | Save button |
| Star polygon | 10px | Rating |
| Chevron down | 13px | Dropdowns, collapse |
| × close | 9px | Dismiss chips/sheet |
| Search circle | 15px | Search suffix |
| Filter lines | 15px | Mobile filter button |
| Map polygon | 14px | Map toggle |
| Compass circle | 20px | Bottom tab: Discover |
| Bookmark | 20px | Bottom tab: Saved |
| Plus cross | 20px | Bottom tab: Submit |

No external icon library required — all drawn inline.

**Place imagery**: Currently uses CSS gradient placeholders. Replace with real `<img>` tags or your existing image pipeline. The hover scale effect (`transform: scale(1.05)`) should be applied to the `<img>` element inside an `overflow: hidden` container.

---

## Files in This Package

| File | Purpose |
|---|---|
| `Vibe_Index_Prototype.html` | Full interactive prototype — open in browser to review |
| `README.md` | This document |

---

## Claude Code Prompt

See the bottom of this README for the exact prompt to paste into Claude Code.

---

## Prompt for Claude Code

Paste this into Claude Code to begin the refactor:

```
I have a design handoff package for a Vibe Index UI redesign. Please read the README.md in the `design_handoff_vibe_index/` folder thoroughly before doing anything else. Then open `design_handoff_vibe_index/Vibe_Index_Prototype.html` in a browser to review the visual target.

Your task is to refactor the existing Vibe Index UI to match this new design. Here is the approach I want you to take:

1. **Read the README first** — all design tokens, component specs, interactions, and responsive rules are documented there.
2. **Audit the existing codebase** — identify which existing components map to the new design (search bar, place cards, filter sidebar, etc.) and understand the current data flow.
3. **Implement the design system tokens first** — add the CSS custom properties (colors, typography, spacing, radius, shadows) to the global stylesheet or theme file.
4. **Refactor component by component** — start with the smallest leaf components (FilterPill, PlaceCard, Tag), then compose into larger ones (Sidebar, Header, FilterSheet), then wire up the full layout.
5. **Implement responsive behaviour last** — add the mobile bottom tab bar, filter bottom sheet, and breakpoint switching once desktop is solid.
6. **Preserve all existing functionality** — routing, data fetching, authentication, and any other business logic must remain intact. This is a visual and UX refactor only.

Key design decisions to preserve from the prototype:
- Cards are photo-first (image on top, info below) by default — not dark overlay
- Filters use a three-category system: Vibe, Intent, Moment — each independently toggleable
- Active filters show as dismissible chips in a banner (desktop) or horizontal scroll row (mobile)
- The heart/save button has a spring-bounce animation on activation
- Mobile hides the sidebar entirely and uses a bottom sheet for filters
- The accent color is `oklch(0.58 0.14 32)` (warm coral/terracotta)
- Font is Plus Jakarta Sans (import from Google Fonts if not already present)

Please start by reading the README and auditing the existing component structure, then propose a refactor plan before writing any code.
```
