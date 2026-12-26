'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getSavedPlaces } from '@/lib/db/supabase'
import { getBookmarkIds, useBookmarkIds } from '@/lib/storage/bookmarks'
import { rememberReturnUrl } from '@/components/actions/BackLink'
import FeedMessage from '@/components/places/FeedMessage'
import PlaceGrid from '@/components/places/PlaceGrid'
import type { Place } from '@/types'

// On desktop a city takes only as many of the four columns as it has places, so small groups sit side by side
const GROUP_COLS = [
  { section: 'lg:col-span-1', grid: 'lg:grid-cols-1 xl:grid-cols-1' },
  { section: 'lg:col-span-2', grid: 'lg:grid-cols-2 xl:grid-cols-2' },
  { section: 'lg:col-span-3', grid: 'lg:grid-cols-3 xl:grid-cols-3' },
  { section: 'lg:col-span-4', grid: 'lg:grid-cols-4 xl:grid-cols-4' },
]

export default function SavedPlaces() {
  // Loaded once per visit: a place you un-save stays on screen so a mis-tap can be undone
  const [state, setState] = useState<Place[] | 'loading' | 'failed'>('loading')
  const [attempt, setAttempt] = useState(0)
  const savedIds = useBookmarkIds()

  useEffect(() => rememberReturnUrl('/saved'), [])

  useEffect(() => {
    let cancelled = false
    getSavedPlaces(getBookmarkIds())
      .then((places) => { if (!cancelled) setState(places) })
      .catch(() => { if (!cancelled) setState('failed') })
    return () => { cancelled = true }
  }, [attempt])

  const places = Array.isArray(state) ? state : []
  const count = places.filter((p) => savedIds.includes(p.id)).length
  const cityNames = [...new Set(places.map((p) => p.city_name))].sort((a, b) => a.localeCompare(b))

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-8 lg:px-8 lg:pb-20 lg:pt-14">
      <h1 className="font-display text-[42px] font-semibold leading-none tracking-[-0.02em] lg:text-[56px]">Saved places</h1>

      {state === 'loading' ? (
        <div className="mt-9"><PlaceGrid places={null} /></div>
      ) : state === 'failed' ? (
        <FeedMessage
          title="We couldn’t load your places"
          body="They’re still saved on this device. Check your connection, then try again."
          actions={[{ label: 'Try again', onClick: () => { setState('loading'); setAttempt((n) => n + 1) } }]}
        />
      ) : places.length === 0 ? (
        <div className="max-w-md pt-4">
          <p className="text-lg text-warm-gray-mid">
            Nothing saved yet. Tap the heart on any place and it waits for you here, sorted by city.
          </p>
          <Link
            href="/"
            className="mt-7 inline-flex min-h-[52px] items-center rounded-full bg-accent-ink px-7 text-base font-semibold text-white transition-colors hover:bg-foreground"
          >
            Find a place
          </Link>
        </div>
      ) : (
        <>
          <p className="mt-3 text-base tabular-nums text-warm-gray-mid">{count} {count === 1 ? 'place' : 'places'}, kept on this device</p>
          <div className="mt-10 space-y-10 lg:grid lg:grid-cols-4 lg:gap-x-6 lg:gap-y-12 lg:space-y-0">
          {cityNames.map((city) => {
            const group = places.filter((p) => p.city_name === city)
            const cols = GROUP_COLS[Math.min(group.length, 4) - 1]
            return (
            <section key={city} className={cols.section}>
              <h2 className="mb-5 font-display text-[28px] font-semibold leading-tight">{city}</h2>
              <PlaceGrid places={group} className={cols.grid} />
            </section>
            )
          })}
          </div>
        </>
      )}
    </div>
  )
}
