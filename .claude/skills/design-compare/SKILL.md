---
name: design-compare
description: "Compare the built UI against a reference design image and drive the fix loop to convergence. Use this whenever a reference screenshot or mockup is provided and the goal is to match it, after making any frontend/UI change that should look a specific way, or when the user says things like 'does this match the design', 'compare against the mockup', 'pixel-check this', or 'make it look like the screenshot'. Captures the page at 390/768/1280px, produces a structured mismatch report against the Vibe Index design system, and iterates at least twice. Invoke it instead of taking ad-hoc one-off screenshots."
disable-model-invocation: true
---

# Design Compare

This skill operationalizes the **Reference Images** workflow from CLAUDE.md: build → screenshot → compare against the reference → fix mismatches → re-screenshot, for at least two rounds, stopping only when no visible differences remain or the user says stop. Doing this by hand tends to produce a litter of throwaway `*.png` and `screenshot-*.mjs` files and inconsistent viewports; this skill makes the loop repeatable and the comparison honest.

The point is not "take a screenshot." The point is to **close the gap to the reference** through disciplined iteration. A single screenshot with a vague "looks close" is the failure mode this skill exists to prevent.

## Inputs to confirm before starting

Get these straight first — guessing wastes a whole iteration:

- **Reference**: path to the reference image (or a clear statement that there's no reference, in which case this skill doesn't apply — that's a design-from-scratch task for `impeccable`).
- **Target**: the route to compare (e.g. `/`, `/place/[id]`, `/saved`, `/submit`) and the local URL (default `http://localhost:3000`).
- **Scope**: the whole page or a specific component/section. Narrow scope = sharper comparison.

## Step 1 — Get a clean render

UI changes don't reliably show up against a stale Next.js cache. Before the first capture, make sure the dev server is serving current code:

```bash
rm -rf .next && npm run dev
```

Then confirm it responds: `curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/` should return `200`.

If the server is already running current code, skip the rebuild — just confirm the 200.

## Step 2 — Capture the viewport matrix

Vibe Index is **mobile-first; 390px is the primary target** and the others scale up from it. Always capture all three so a fix at one width doesn't silently break another:

| Width | Why |
|-------|-----|
| **390px** | Primary — iPhone-class mobile. This is the one that must be right. |
| 768px | Tablet / breakpoint transition. |
| 1280px | Desktop layout (TopNav, sidebar pills, card grid). |

**Preferred capture method — Playwright MCP browser tools** (already wired and permissioned in this repo, and reliable on this WSL setup):

For each width: `browser_resize` → `browser_navigate` to the URL → `browser_take_screenshot` (save with a width-tagged filename like `dc-390.png`). Resize before navigating so the first paint is at the right width.

**Fallback — bundled script** (for headless runs or when the MCP browser isn't available):

```bash
node .claude/skills/design-compare/scripts/screenshot.mjs http://localhost:3000/ .design-compare 390,768,1280
```

Outputs `.design-compare/390px.png`, `768px.png`, `1280px.png`. On WSL the project uses a Playwright lib shim; if the script errors on a missing shared library, prefix it with the same `LD_LIBRARY_PATH=...` the repo uses for `npx playwright`, or fall back to the MCP browser tools.

## Step 3 — Compare honestly against the reference

Read both the reference image and your captures, then walk this checklist top-down. Earlier items dominate perception, so fix them first — getting the color right while the layout is wrong is wasted motion.

1. **Layout & structure** — section order, presence/absence of elements, grid columns, what's above the fold. Biggest perceptual impact.
2. **Spacing & alignment** — padding, gaps, margins, vertical rhythm, edge alignment. The most common source of "feels off but I can't say why."
3. **Typography** — family, weight, size, line-height, letter-spacing, casing. Display type is **Cormorant Garamond** (`--font-cormorant`); body/UI is **DM Sans** (`--font-dm-sans`). A heading rendered in the body font is an instant tell.
4. **Color & theme tokens** — accent `#C4622D` (burnt terracotta), background `#FAF9F7` (warm off-white), foreground `#1A1814`. Tag pills are `bg-accent/10 text-accent`, not outlined. Flag any stray hex that isn't a token.
5. **Imagery & media** — aspect ratios, object-fit/crop, placeholder vs real content, the editorial mixed grid (hero `col-span-2` 16/9, two-column 3/4, wide every 5th 21/9).
6. **Interactive & state details** — focus rings, active pills, hover/press affordances, the search bar's accent ring and ✦ icon, bottom tab nav.

When matching a reference, **match it — don't improve it**. Swap in placeholder content (`https://placehold.co/`, generic copy) rather than inventing new design. Adding "polish" the reference doesn't have is a mismatch, not a bonus.

## Step 4 — Report mismatches, prioritized

Produce a concrete, ordered list — each item should be fixable without re-deriving it:

```
## Design comparison — <route> vs <reference>, round <N>

### Mismatches (by impact)
1. [Layout] <what differs> → <the change to make>
2. [Spacing] ...
3. [Typography] ...

### Matches (verified)
- <what already lines up, per viewport>
```

If a difference is genuinely ambiguous (the reference is unclear, or it's a judgment call), say so and ask rather than guessing — one clarifying question is cheaper than an iteration spent on the wrong reading.

## Step 5 — Fix, then re-run the loop

Apply the fixes, then **return to Step 2** and re-capture. Do **at least two full comparison rounds**. Stop only when:

- no visible differences remain across all three viewports, or
- the user says it's good enough.

Reporting "done" after one round, or without a second screenshot proving the fixes landed, defeats the purpose. Show the after-capture as evidence.

## Guardrails (from CLAUDE.md — never violate while fixing)

- Mobile-first; **390px is primary**. Scale up, never down.
- **Tailwind only** — no inline styles. Match via classes/tokens.
- **No stars, ratings, or review UI**, ever — if the reference somehow implies them, stop and ask.
- Bottom tab nav only; no hamburger menus.
- Server components by default; `'use client'` only for state/browser APIs.
