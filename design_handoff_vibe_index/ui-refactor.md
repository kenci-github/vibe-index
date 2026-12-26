# Prompt for Claude Code

```
I have a design handoff package for a Vibe Index UI redesign located at `design_handoff_vibe_index/`. Your job is to orchestrate a parallel refactor using subagents.

## Step 1 — Orchestrator: Read & Audit (do this yourself first)

Before spawning any subagents:
1. Read `design_handoff_vibe_index/README.md` in full.
2. Audit the existing codebase — map every existing component to its counterpart in the design spec (Header, Sidebar, PlaceCard, FilterPill, FilterSheet, etc.).
3. Identify the global stylesheet / theme file where design tokens will live.
4. Produce a written component map and dependency tree so subagents understand what they own and what they depend on.

Do NOT write any code yet. Complete the audit, then proceed to Step 2.

---

## Step 2 — Spawn four subagents in parallel

Once the audit is done, launch these four subagents simultaneously. Each receives the full README and your component map as context.

---

### Subagent 1 — Design Tokens & Global Styles

**Goal:** Implement the complete design token layer.

**Tasks:**
- Add all CSS custom properties to the global stylesheet or theme file:
  ```
  --accent, --accent-light, --accent-mid
  --border, --muted, --dim, --surface, --bg, --card, --text
  ```
- Import Plus Jakarta Sans from Google Fonts (weights 300–800) if not already present.
- Define spacing, radius, and shadow constants as documented in the README.
- Define the three accent color variants (coral, sage, indigo) as switchable token sets.
- Do NOT touch any component files — tokens only.
- Output: updated global CSS/theme file. Report the file path when done.

---

### Subagent 2 — Leaf Components

**Goal:** Refactor all small, stateless UI components to match the new design. Depends on Subagent 1's token layer being committed first.

**Tasks (implement each to spec using the README):**
- `FilterPill` — pill button, active/inactive states, 0.14s ease transition
- `Tag` / vibe badge — accent-light bg, accent text, 10px, radius 20px
- `HeartButton` — circle button, spring-bounce save animation (`cubic-bezier(0.34,1.56,0.64,1)` 0.25s), filled/unfilled states
- `CuratedBadge` — dark blur backdrop, UPPERCASE label, sparkle icon
- `StarRating` — star icon + numeric rating, 10px/11.5px
- `Dropdown` — dark overlay to dismiss, hover states, active item in accent-light
- All inline SVG icons as listed in the README Assets section

Preserve all existing prop interfaces. This is styling only — no logic changes.
Output: list of modified component files when done.

---

### Subagent 3 — Composite Components & Layout

**Goal:** Refactor page-level composed components. Depends on Subagent 2's leaf components.

**Tasks:**
- `Header` — sticky, blur backdrop, centered search pill (max-width 460px), nav links with active border-bottom state, height 68px
- `Sidebar` — 252px, sticky, collapsible filter sections with active-count badges, city dropdown, "Clear all" link
- `PlaceCard` (photo-first) — image top (195px), info below: name + rating row, location, tags + type
- `PlaceCard` (overlay variant) — full-bleed image, gradient overlay, text anchored to bottom
- `ActiveFilterBanner` — accent-light bg, left border accent, dismissible chips, sparkle icon prefix
- `ResultsBar` — place count, active filter names, map toggle button, sort dropdown
- `MapStrip` — 200px, grid-line SVG, absolute-positioned place pins with hover scale

Wire leaf components from Subagent 2 into each composite. Do not modify routing or data fetching.
Output: list of modified component files when done.

---

### Subagent 4 — Responsive & Mobile Layer

**Goal:** Implement all mobile and tablet responsive behaviour. Can work in parallel with Subagent 3 but must merge cleanly after.

**Tasks:**
- Breakpoints: mobile < 768px, tablet 768–1023px, desktop ≥ 1024px
- **Mobile header** (height 58px, padding 16px): logo + full-width search only, no nav
- **Mobile bottom tab bar** (fixed, bottom 0): Discover / Saved / Submit with icons; `padding-bottom: env(safe-area-inset-bottom)`; backdrop blur
- **Mobile filter bottom sheet**: slide-up animation (`translateY`, 0.3s `cubic-bezier(0.32,0.72,0,1)`), drag handle, all three filter sections, full-width CTA button; backdrop tap to dismiss
- **Mobile filter strip**: horizontal scroll row with Filters button (showing active count badge) + quick-access vibe pills; `scrollbar-width: none`
- **Mobile active chips**: horizontal scroll row (not banner)
- **Card grid**: 1 column on mobile, 2 on tablet, auto-fill on desktop
- **Sidebar**: hidden on mobile, 220px on tablet, 252px on desktop
- Ensure safe-area insets are respected throughout (notch devices)

Output: list of modified files and any new responsive utility classes when done.

---

## Step 3 — Orchestrator: Integration & QA

Once all four subagents report completion:

1. **Merge** subagent outputs — resolve any naming conflicts or import mismatches.
2. **Verify design tokens** are applied consistently — no hardcoded hex values remaining in component files.
3. **Smoke-test** each breakpoint (375px mobile, 768px tablet, 1280px desktop).
4. **Check interactions** — filter toggle, heart save spring animation, sidebar collapse, bottom sheet slide-up, search focus ring.
5. **Confirm** no existing functionality was broken: routing, data fetching, authentication, saved state persistence.
6. Produce a short **completion report** listing: files changed, any deviations from the spec, and any TODOs requiring designer input (e.g. real photography pipeline to replace gradient placeholders).

---

## Key design constraints to enforce across all subagents

- Cards are **photo-first** by default (image top, info below) — not dark overlay
- Filter system has **three independent categories**: Vibe, Intent, Moment
- Accent color: `oklch(0.58 0.14 32)` (warm coral/terracotta)
- Font: **Plus Jakarta Sans** — never fall back to system fonts
- Heart button must use **spring-bounce** on save: `cubic-bezier(0.34, 1.56, 0.64, 1)`
- All hover transitions: `0.22s ease` on cards, `0.14s ease` on pills
- No hardcoded colours in component files — **tokens only**
- This is a **visual refactor only** — preserve all business logic, routing, and data contracts
```
