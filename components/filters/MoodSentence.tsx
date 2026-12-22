'use client'

import { ChevronDown } from 'lucide-react'
import { TASTE_TAGS, INTENT_TAGS, MOMENT_TAGS, tagLabel } from '@/lib/constants/tags'
import { cn } from '@/lib/utils'
import type { ActiveFilters, IntentTag, MomentTag } from '@/types'

const INTENT_PHRASES: Record<IntentTag, string> = {
  date: 'a date',
  solo: 'just me',
  group: 'a group',
  chill: 'taking it easy',
  brunch: 'brunch',
  spa: 'a spa day',
  manicure: 'a manicure',
  dessert: 'dessert',
  'late-night': 'a late one',
  'girls-night': 'girls’ night',
  'solo-reset': 'a solo reset',
}

const MOMENT_PHRASES: Record<MomentTag, string> = {
  'before-dinner': 'before dinner',
  'rainy-day': 'on a rainy day',
  'late-night': 'late at night',
  'sunday-morning': 'on a Sunday morning',
  'after-shopping': 'after shopping',
}

interface SlotProps<T extends string> {
  label: string
  anyLabel: string
  options: readonly T[]
  selected: T[]
  phrase: (tag: T) => string
  onSelect: (tags: T[]) => void
}

/** A phrase in the sentence with a native select laid over it, so phones open their own picker. */
function Slot<T extends string>({ label, anyLabel, options, selected, phrase, onSelect }: SlotProps<T>) {
  const isSet = selected.length > 0
  const text = isSet ? selected.map(phrase).join(' + ') : anyLabel

  return (
    <span className="relative inline-block max-w-full rounded-sm focus-within:outline focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-accent-ink">
      <span
        aria-hidden="true"
        className={cn(
          'border-b-2 pb-0.5 italic transition-colors',
          isSet ? 'border-accent text-accent-ink' : 'border-foreground/25 text-foreground'
        )}
      >
        {text}
        <ChevronDown className="ml-1 inline h-[0.5em] w-[0.5em] text-accent" strokeWidth={2.5} />
      </span>
      <select
        aria-label={label}
        value={selected.length > 1 ? 'several' : (selected[0] ?? '')}
        onChange={(e) => onSelect(options.filter((o) => o === e.target.value))}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none font-sans text-base not-italic opacity-0"
      >
        <option value="">{anyLabel}</option>
        {selected.length > 1 && <option value="several" disabled>{text}</option>}
        {options.map((o) => (
          <option key={o} value={o}>{phrase(o)}</option>
        ))}
      </select>
    </span>
  )
}

interface MoodSentenceProps {
  filters: ActiveFilters
  onChange: (filters: ActiveFilters) => void
}

export default function MoodSentence({ filters, onChange }: MoodSentenceProps) {
  return (
    <div
      role="group"
      aria-label="Describe what you’re after"
      className="max-w-[19ch] pb-5 pt-4 font-display text-[36px] font-medium leading-[1.22] tracking-[-0.015em] sm:max-w-none lg:pb-7 lg:pt-9 lg:text-[43px] min-[1440px]:text-[52px]"
    >
      Somewhere{' '}
      <Slot
        label="Vibe"
        anyLabel="that feels right"
        options={TASTE_TAGS}
        selected={filters.tasteTags}
        phrase={tagLabel}
        onSelect={(tasteTags) => onChange({ ...filters, tasteTags })}
      />{' '}
      for{' '}
      <Slot
        label="Occasion"
        anyLabel="anything"
        options={INTENT_TAGS}
        selected={filters.intentTags}
        phrase={(t) => INTENT_PHRASES[t]}
        onSelect={(intentTags) => onChange({ ...filters, intentTags })}
      />
      ,{' '}
      <Slot
        label="Moment"
        anyLabel="any time"
        options={MOMENT_TAGS}
        selected={filters.momentTags}
        phrase={(t) => MOMENT_PHRASES[t]}
        onSelect={(momentTags) => onChange({ ...filters, momentTags })}
      />
    </div>
  )
}
