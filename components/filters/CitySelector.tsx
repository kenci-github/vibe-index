'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Check, ChevronDown, MapPin } from 'lucide-react'
import { Sheet, SheetContent, SheetTitle, SheetDescription, SheetTrigger } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { FLAG_MAP } from '@/lib/constants/flags'
import { logEvent } from '@/lib/analytics/events'
import type { City, Country } from '@/types'

interface CitySelectorProps {
  cities: (City & { country: Country })[]
  selectedCityId: string | null
  onSelect: (cityId: string | null) => void
  /** Pill trigger for the mobile header. */
  compact?: boolean
  /** Shown when nothing is selected. Setting it also removes the "Explore Everywhere" option. */
  placeholder?: string
  id?: string
  describedBy?: string
}

const DESKTOP = '(min-width: 1024px)'

function subscribeDesktop(onChange: () => void) {
  const mq = window.matchMedia(DESKTOP)
  mq.addEventListener('change', onChange)
  return () => mq.removeEventListener('change', onChange)
}

export default function CitySelector({ cities, selectedCityId, onSelect, compact = false, placeholder, id, describedBy }: CitySelectorProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const isDesktop = useSyncExternalStore(subscribeDesktop, () => window.matchMedia(DESKTOP).matches, () => false)

  const menuRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open || !isDesktop) return
    const closeIfOutside = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeIfOutside)
    return () => document.removeEventListener('pointerdown', closeIfOutside)
  }, [open, isDesktop])

  const selectedCity = cities.find((c) => c.id === selectedCityId)
  const label = selectedCity?.name ?? placeholder ?? 'Explore Everywhere'

  const needle = search.trim().toLowerCase()
  const options: { id: string | null; name: string; hint: string }[] = [
    ...(placeholder || needle ? [] : [{ id: null, name: 'Explore Everywhere', hint: '' }]),
    ...cities
      .filter((c) => `${c.name} ${c.country.name}`.toLowerCase().includes(needle))
      .map((c) => ({ id: c.id, name: c.name, hint: `${FLAG_MAP[c.country.code] ?? ''} ${c.country.name}`.trim() })),
  ]

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (!next) setSearch('')
  }

  function handleSelect(cityId: string | null) {
    logEvent({ event_type: 'city_selected', city_id: cityId ?? undefined })
    onSelect(cityId)
    handleOpenChange(false)
  }

  const triggerProps = {
    id,
    type: 'button' as const,
    'aria-describedby': describedBy,
    className: cn(
      'flex min-h-11 items-center gap-2 border border-border bg-white text-left font-medium transition-colors hover:border-foreground/40',
      compact ? 'min-w-0 rounded-full px-3.5 text-sm' : 'w-full rounded-xl px-3.5 text-base lg:text-sm'
    ),
  }
  const triggerContent = (
    <>
      <MapPin className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
      <span className={cn('min-w-0 flex-1 truncate', !selectedCity && placeholder && 'text-warm-gray-mid')}>
        {compact && !selectedCity ? (
          <>
            <span className="sr-only">Explore </span>Everywhere
          </>
        ) : (
          label
        )}
      </span>
      <ChevronDown className="h-4 w-4 shrink-0 text-warm-gray-mid" aria-hidden="true" />
    </>
  )

  const list = (
    <ul>
      {options.map((option) => {
        const active = option.id === selectedCityId && !(placeholder && !option.id)
        return (
          <li key={option.id ?? 'everywhere'}>
            <button
              type="button"
              onClick={() => handleSelect(option.id)}
              aria-label={option.name}
              aria-current={active ? 'true' : undefined}
              className={cn(
                'flex min-h-[52px] w-full items-center gap-3 px-5 text-left transition-colors hover:bg-accent/5 focus-visible:-outline-offset-2 lg:min-h-11 lg:px-3.5',
                active && 'font-semibold text-accent-ink'
              )}
            >
              <span className="flex-1 text-base lg:text-[15px]">{option.name}</span>
              <span className="text-[13px] font-normal text-warm-gray-mid lg:hidden">{option.hint}</span>
              {active && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
            </button>
          </li>
        )
      })}
      {options.length === 0 && (
        <li className="px-5 py-8 text-[15px] text-warm-gray-mid">No city called “{search.trim()}” yet.</li>
      )}
    </ul>
  )

  if (isDesktop) {
    return (
      <div
        ref={menuRef}
        className="relative"
        onKeyDown={(e) => { if (e.key === 'Escape') handleOpenChange(false) }}
        // Keyboard only. Safari doesn't focus clicked buttons, so a null target can mean a click inside the menu
        onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) handleOpenChange(false) }}
      >
        <button {...triggerProps} onClick={() => handleOpenChange(!open)} aria-expanded={open}>
          {triggerContent}
        </button>
        {open && (
          <div className="absolute inset-x-0 top-[calc(100%+6px)] z-50 max-h-80 overflow-y-auto rounded-xl bg-white py-1.5 shadow-[0_10px_32px_rgba(60,35,20,0.18)]">
            {list}
          </div>
        )}
      </div>
    )
  }

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetTrigger asChild>
        <button {...triggerProps}>{triggerContent}</button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        // Focus the sheet, not the search field: the phone keyboard would cover the list
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          if (e.currentTarget instanceof HTMLElement) e.currentTarget.focus()
        }}
        className="filter-sheet-content flex h-[85dvh] flex-col rounded-t-[20px] border-0 p-0 focus:outline-none"
      >
        <SheetTitle className="px-5 pb-3 pt-5 font-display text-2xl font-semibold">Choose a city</SheetTitle>
        <SheetDescription className="sr-only">Pick a city to see its places.</SheetDescription>
        <div className="px-5 pb-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search cities"
            placeholder="Search cities..."
            className="min-h-12 w-full rounded-full border border-border bg-white px-5 text-base placeholder:text-warm-gray-mid"
          />
        </div>
        <div className="flex-1 overflow-y-auto pb-[max(env(safe-area-inset-bottom),16px)]">{list}</div>
      </SheetContent>
    </Sheet>
  )
}
