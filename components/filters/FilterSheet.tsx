'use client'

import { SlidersHorizontal } from 'lucide-react'
import { Sheet, SheetContent, SheetTrigger, SheetClose, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import FilterPill from '@/components/ui/FilterPill'
import { TASTE_TAGS, INTENT_TAGS, MOMENT_TAGS, tagLabel } from '@/lib/constants/tags'
import { clearedFilters, countTags, toggleTag } from '@/lib/filters'
import { cn } from '@/lib/utils'
import type { ActiveFilters } from '@/types'

interface TagSectionsProps {
  activeTags: ActiveFilters
  onChange: (filters: ActiveFilters) => void
}

/** Vibe / Intent / Moment pills, shared by the desktop sidebar and the mobile sheet. */
export function TagSections({ activeTags, onChange }: TagSectionsProps) {
  const sections = [
    { label: 'Vibe', type: 'taste', tags: TASTE_TAGS, selected: activeTags.tasteTags },
    { label: 'Intent', type: 'intent', tags: INTENT_TAGS, selected: activeTags.intentTags },
    { label: 'Moment', type: 'moment', tags: MOMENT_TAGS, selected: activeTags.momentTags },
  ] as const

  return (
    <div className="space-y-7">
      {sections.map(({ label, type, tags, selected }) => (
        <div key={type} role="group" aria-label={label}>
          <h3 className="mb-2.5 text-sm font-semibold">{label}</h3>
          <div className="flex flex-wrap gap-2 lg:gap-1.5">
            {tags.map((tag) => (
              <FilterPill
                key={tag}
                label={tagLabel(tag)}
                active={(selected as readonly string[]).includes(tag)}
                onClick={() => onChange(toggleTag(activeTags, type, tag))}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

interface FilterSheetProps extends TagSectionsProps {
  /** null while the count is loading */
  resultCount: number | null
}

export default function FilterSheet({ activeTags, onChange, resultCount }: FilterSheetProps) {
  const count = countTags(activeTags)

  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          type="button"
          className={cn(
            'flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors',
            count > 0 ? 'border-accent bg-accent/10 text-accent-ink' : 'border-border bg-white'
          )}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          Filters
          {count > 0 && <span className="tabular-nums">({count})</span>}
        </button>
      </SheetTrigger>

      <SheetContent side="bottom" className="filter-sheet-content flex max-h-[85dvh] flex-col rounded-t-[20px] border-0 p-0">
        <div className="flex items-center gap-4 px-5 pb-3 pt-5">
          <SheetTitle className="font-display text-2xl font-semibold">Filters</SheetTitle>
          {count > 0 && (
            <button
              type="button"
              onClick={() => onChange(clearedFilters(activeTags))}
              className="min-h-9 text-sm font-medium text-accent-ink underline underline-offset-4"
            >
              Clear all
            </button>
          )}
        </div>
        <SheetDescription className="sr-only">Places must match every tag you pick.</SheetDescription>

        <div className="overflow-y-auto px-5 pb-6">
          <TagSections activeTags={activeTags} onChange={onChange} />
        </div>

        <div className="border-t border-border px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-4">
          <SheetClose asChild>
            <button type="button" className="min-h-[52px] w-full rounded-full bg-accent-ink text-base font-semibold text-white">
              {resultCount === null
                ? 'Show places'
                : resultCount === 0
                  ? 'No places match'
                  : `Show ${resultCount} ${resultCount === 1 ? 'place' : 'places'}`}
            </button>
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  )
}
