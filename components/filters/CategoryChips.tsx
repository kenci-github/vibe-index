'use client'

import { cn } from '@/lib/utils'
import { countTags } from '@/lib/filters'
import type { ActiveFilters, TasteTag, IntentTag, MomentTag } from '@/types'

interface ChipDef {
  label: string
  tasteTags?: TasteTag[]
  intentTags?: IntentTag[]
  momentTags?: MomentTag[]
}

const CHIPS: ChipDef[] = [
  { label: 'Date night',     intentTags: ['date'] },
  { label: 'Brunch',         intentTags: ['brunch'] },
  { label: 'Cozy',           tasteTags: ['cozy'] },
  { label: 'Chic',           tasteTags: ['chic'] },
  { label: 'Elegant',        tasteTags: ['elegant'] },
  { label: 'Playful',        tasteTags: ['playful'] },
  { label: 'Late night',     intentTags: ['late-night'], momentTags: ['late-night'] },
  { label: 'Spa',            intentTags: ['spa'] },
  { label: 'Manicure',       intentTags: ['manicure'] },
  { label: 'Solo',           intentTags: ['solo'] },
  { label: "Girls' night",   intentTags: ['girls-night'] },
  { label: 'Dessert',        intentTags: ['dessert'] },
  { label: 'Rainy day',      momentTags: ['rainy-day'] },
  { label: 'Sunday a.m.',    momentTags: ['sunday-morning'] },
]

interface CategoryChipsProps {
  activeTags: ActiveFilters
  onChange: (filters: ActiveFilters) => void
}

function isChipActive(chip: ChipDef, activeTags: ActiveFilters): boolean {
  const taste = chip.tasteTags ?? []
  const intent = chip.intentTags ?? []
  const moment = chip.momentTags ?? []
  return (
    taste.every((t) => activeTags.tasteTags.includes(t)) &&
    intent.every((t) => activeTags.intentTags.includes(t)) &&
    moment.every((t) => activeTags.momentTags.includes(t)) &&
    (taste.length + intent.length + moment.length) > 0
  )
}

function toggleChip(chip: ChipDef, activeTags: ActiveFilters): ActiveFilters {
  const active = isChipActive(chip, activeTags)
  const taste = chip.tasteTags ?? []
  const intent = chip.intentTags ?? []
  const moment = chip.momentTags ?? []

  if (active) {
    return {
      ...activeTags,
      tasteTags: activeTags.tasteTags.filter((t) => !taste.includes(t)),
      intentTags: activeTags.intentTags.filter((t) => !intent.includes(t)),
      momentTags: activeTags.momentTags.filter((t) => !moment.includes(t)),
    }
  } else {
    return {
      ...activeTags,
      tasteTags: [...new Set([...activeTags.tasteTags, ...taste])],
      intentTags: [...new Set([...activeTags.intentTags, ...intent])],
      momentTags: [...new Set([...activeTags.momentTags, ...moment])],
    }
  }
}

const chipClass = (active: boolean) =>
  cn(
    'min-h-11 shrink-0 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors',
    active ? 'border-foreground bg-foreground text-background' : 'border-border bg-white text-foreground hover:border-foreground/40'
  )

export default function CategoryChips({ activeTags, onChange }: CategoryChipsProps) {
  const noneActive = countTags(activeTags) === 0

  return (
    <>
      <button
        type="button"
        onClick={() => onChange({ ...activeTags, tasteTags: [], intentTags: [], momentTags: [] })}
        aria-label="All places"
        aria-current={noneActive ? 'true' : undefined}
        className={chipClass(noneActive)}
      >
        All
      </button>
      {CHIPS.map((chip) => {
        const active = isChipActive(chip, activeTags)
        return (
          <button
            key={chip.label}
            type="button"
            onClick={() => onChange(toggleChip(chip, activeTags))}
            aria-pressed={active}
            className={chipClass(active)}
          >
            {chip.label}
          </button>
        )
      })}
    </>
  )
}
