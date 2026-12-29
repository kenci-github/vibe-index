'use client'

import { useEffect, useState } from 'react'
import { Heart } from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import VibeSearch from '@/components/filters/VibeSearch'
import CategoryChips from '@/components/filters/CategoryChips'
import FilterSheet, { TagSections } from '@/components/filters/FilterSheet'
import InterpretationStrip from '@/components/filters/InterpretationStrip'
import MoodSentence from '@/components/filters/MoodSentence'
import ActiveTags from '@/components/filters/ActiveTags'
import CitySelector from '@/components/filters/CitySelector'
import CityHero from '@/components/filters/CityHero'
import PlaceGrid from '@/components/places/PlaceGrid'
import FeedMessage from '@/components/places/FeedMessage'
import { rememberReturnUrl } from '@/components/actions/BackLink'
import { getPlaces, type PlacesPage } from '@/lib/db/supabase'
import { saveCityId, useSavedCityId } from '@/lib/storage/bookmarks'
import { PAGE_SIZE, clearedFilters, countTags, filtersHref, parseFilters } from '@/lib/filters'
import { logEvent } from '@/lib/analytics/events'
import type { Place, ActiveFilters, City, Country } from '@/types'
import type { ParsedQuery } from '@/lib/search/keywords'

interface HomeClientProps {
  cities: (City & { country: Country })[]
  /** First page for `initialHref`, across all cities. */
  initial: PlacesPage
  /** Filters `initial` answers. Browser Back can restore it under a URL with other filters. */
  initialHref: string
}

type SearchState = {
  key: string
  results: Place[]
  interpretedAs: string | null
  extracted: ParsedQuery | null
  failed: boolean
}

// history.replaceState keeps useSearchParams in sync without a server round trip
function setUrl(href: string) {
  window.history.replaceState(null, '', href)
}

export default function HomeClient({ cities, initial, initialHref }: HomeClientProps) {
  const searchParams = useSearchParams()
  const savedCityId = useSavedCityId()
  const selectedCity = cities.find((c) => c.id === savedCityId) ?? null
  const cityId = selectedCity?.id ?? null

  const filters = parseFilters(searchParams, cityId)
  const feedKey = `${cityId ?? ''}|${filtersHref(filters)}`

  // Each result remembers the request it answers, so "loading" is simply a key mismatch
  // and a slow response for old filters can never overwrite newer ones.
  const [feed, setFeed] = useState(() => ({ key: `|${initialHref}`, ...initial }))
  const [attempt, setAttempt] = useState(0)
  const [loadingMore, setLoadingMore] = useState(false)
  const [moreFailed, setMoreFailed] = useState(false)
  const isLoading = feed.key !== feedKey

  const query = (searchParams.get('q') ?? '').trim().slice(0, 200)
  const isSearchMode = query.length >= 2
  const searchKey = `${cityId ?? ''}|${query}`
  const [search, setSearch] = useState<SearchState | null>(null)
  const isSearching = isSearchMode && search?.key !== searchKey

  const feedStale = isLoading || attempt > 0
  useEffect(() => {
    if (!feedStale) return
    let cancelled = false
    getPlaces(filters, 0, PAGE_SIZE).then((page) => {
      if (cancelled) return
      setFeed({ key: feedKey, ...page })
      setMoreFailed(false)
      setAttempt(0)
    })
    return () => { cancelled = true }
    // feedKey stands in for `filters`, which is a new object on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedKey, feedStale, attempt])

  useEffect(() => {
    if (!isSearching) return
    const controller = new AbortController()
    const params = new URLSearchParams({ q: query, ...(cityId && { city_id: cityId }) })
    fetch(`/api/search?${params}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`Search failed: ${res.status}`)
        const data = await res.json()
        setSearch({
          key: searchKey,
          results: data.results ?? [],
          interpretedAs: data.interpreted_as || null,
          extracted: data.extracted ?? null,
          failed: false,
        })
      })
      .catch(() => {
        if (controller.signal.aborted) return
        setSearch({ key: searchKey, results: [], interpretedAs: null, extracted: null, failed: true })
      })
    return () => controller.abort()
  }, [isSearching, searchKey, query, cityId])

  // Lets the place page's Back link return to this exact view
  useEffect(() => {
    const qs = searchParams.toString()
    rememberReturnUrl(qs ? `/?${qs}` : '/')
  }, [searchParams])

  async function loadMore() {
    setLoadingMore(true)
    const page = await getPlaces(filters, feed.places.length, PAGE_SIZE)
    setLoadingMore(false)
    setMoreFailed(page.failed)
    if (page.failed) return
    setFeed((prev) => {
      if (prev.key !== feedKey) return prev
      const seen = new Set(prev.places.map((p) => p.id))
      return { ...prev, places: [...prev.places, ...page.places.filter((p) => !seen.has(p.id))], total: page.total }
    })
  }

  // Changing a filter while searching leaves the search: the two don't combine
  function applyFilters(next: ActiveFilters) {
    const addsTag =
      next.tasteTags.some((t) => !filters.tasteTags.includes(t)) ||
      next.intentTags.some((t) => !filters.intentTags.includes(t)) ||
      next.momentTags.some((t) => !filters.momentTags.includes(t))
    if (addsTag) {
      logEvent({
        event_type: 'tag_applied',
        city_id: cityId ?? undefined,
        taste_tags: next.tasteTags,
        intent_tags: next.intentTags,
        moment_tags: next.momentTags,
      })
    }
    setUrl(filtersHref(next))
  }

  // Logged here, not where the search runs: Back, a reload or a new city runs it again
  function runSearch(q: string) {
    logEvent({ event_type: 'search_submitted', search_query: q, city_id: cityId ?? undefined })
    setUrl(`/?q=${encodeURIComponent(q)}`)
  }
  const clearSearch = () => setUrl('/')
  const clearFilters = () => applyFilters(clearedFilters(filters))

  const hasFilters = countTags(filters) > 0 || filters.category !== 'all'
  const remaining = feed.total - feed.places.length

  return (
    <div className="min-h-screen">
      <h1 className="sr-only max-lg:hidden">Discover places by feel</h1>

      <header className="flex items-center justify-between gap-3 px-4 pb-1 pt-[max(env(safe-area-inset-top),14px)] lg:hidden">
        <div className="min-w-0">
          <h1 className="font-display text-[28px] font-semibold leading-none tracking-tight">Vibe Index</h1>
          <p className="mt-1 text-[13px] leading-none text-warm-gray-mid">Find places by feel</p>
        </div>
        <div className="flex items-center gap-2">
          <CitySelector cities={cities} selectedCityId={cityId} onSelect={saveCityId} compact />
          <Link
            href="/saved"
            aria-label="Saved places"
            className="flex h-11 w-11 shrink-0 items-center max-[359px]:hidden justify-center rounded-full border border-border bg-white"
          >
            <Heart className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </Link>
        </div>
      </header>

      <div className="sticky top-0 z-40 bg-background pt-2 lg:hidden">
        <VibeSearch key={query} initialValue={query} onSearch={runSearch} onClear={clearSearch} isSearching={isSearching} />
        {!isSearchMode && (
          <div className="flex gap-2 overflow-x-auto px-4 py-2.5 scrollbar-none">
            <FilterSheet activeTags={filters} onChange={applyFilters} resultCount={isLoading ? null : feed.total} />
            <CategoryChips activeTags={filters} onChange={applyFilters} />
          </div>
        )}
      </div>

      <div className="flex">
        <aside
          aria-label="Filters"
          className="sticky top-[var(--header-h)] hidden h-[calc(100vh-var(--header-h))] w-[var(--sidebar-w)] shrink-0 overflow-y-auto border-r border-border bg-white px-5 py-6 lg:block"
        >
          <h2 className="mb-2.5 text-sm font-semibold">City</h2>
          <CitySelector cities={cities} selectedCityId={cityId} onSelect={saveCityId} />
          <div className="mt-7">
            <TagSections activeTags={filters} onChange={applyFilters} />
          </div>
        </aside>

        <div className="min-w-0 flex-1 px-4 pb-28 lg:px-8 lg:pb-16">
          {isSearchMode ? (
            <InterpretationStrip
              query={query}
              interpretedAs={isSearching ? null : (search?.interpretedAs ?? null)}
              resultCount={search?.results.length ?? 0}
              isSearching={isSearching}
              failed={!isSearching && !!search?.failed}
              onClear={clearSearch}
            />
          ) : (
            <>
              <CityHero city={selectedCity} />
              <MoodSentence filters={filters} onChange={applyFilters} />
              <div className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-2 pb-3">
                <p aria-live="polite" className="text-[15px] font-semibold tabular-nums">
                  {isLoading ? 'Looking…' : feed.failed ? '' : `${feed.total} ${feed.total === 1 ? 'place' : 'places'}`}
                </p>
                <ActiveTags filters={filters} onChange={applyFilters} onClear={clearFilters} />
              </div>
            </>
          )}

          {isSearchMode ? (
            isSearching || !search ? (
              <PlaceGrid places={null} />
            ) : search.failed ? (
              <FeedMessage
                title="That search didn’t go through"
                body="Check your connection, then try again."
                actions={[{ label: 'Try again', onClick: () => setSearch(null) }]}
              />
            ) : search.results.length === 0 ? (
              <FeedMessage
                title="Nothing here yet for that vibe"
                body={selectedCity ? `Try other words, or look beyond ${selectedCity.name}.` : 'Try other words, or browse everything.'}
                actions={[
                  ...(selectedCity ? [{ label: 'Search every city', onClick: () => saveCityId(null) }] : []),
                  { label: 'Back to browse', onClick: clearSearch },
                ]}
              />
            ) : (
              <PlaceGrid places={search.results} extracted={search.extracted} />
            )
          ) : feed.failed && !isLoading ? (
            <FeedMessage
              title="We couldn’t load the places"
              body="Check your connection, then try again."
              actions={[{ label: 'Try again', onClick: () => setAttempt((n) => n + 1) }]}
            />
          ) : !isLoading && feed.places.length === 0 ? (
            <FeedMessage
              title="Try a different city or loosen the filters"
              body="No places match your current selection"
              actions={[
                ...(hasFilters ? [{ label: 'Clear filters', onClick: clearFilters }] : []),
                ...(selectedCity ? [{ label: 'Look in every city', onClick: () => saveCityId(null) }] : []),
              ]}
            />
          ) : (
            <>
              <PlaceGrid places={feed.places} dimmed={isLoading} />
              {!isLoading && remaining > 0 && (
                <div className="mt-10 text-center">
                  <button
                    type="button"
                    onClick={loadMore}
                    disabled={loadingMore}
                    className="min-h-12 w-full rounded-full border border-foreground/25 px-8 text-[15px] font-semibold transition-colors hover:border-foreground disabled:opacity-60 sm:w-auto"
                  >
                    {loadingMore ? 'Loading…' : 'Load more places'}
                  </button>
                  {moreFailed && (
                    <p role="alert" className="mt-3 text-sm text-warm-gray-mid">
                      Those didn’t load. Check your connection and try again.
                    </p>
                  )}
                </div>
              )}
            </>
          )}

          <section className="mt-14 flex flex-col items-start gap-5 rounded-2xl bg-accent/10 px-6 py-8 sm:flex-row sm:items-center sm:justify-between lg:px-10">
            <div>
              <h2 className="font-display text-[26px] font-semibold leading-tight">Know a place with the right vibe?</h2>
              <p className="mt-1 text-[15px] text-warm-gray-mid">Submit it to the Vibe Index.</p>
            </div>
            <Link
              href="/submit"
              className="inline-flex min-h-12 shrink-0 items-center rounded-full bg-accent-ink px-7 text-[15px] font-semibold text-white transition-colors hover:bg-foreground"
            >
              Submit a place
            </Link>
          </section>
        </div>
      </div>
    </div>
  )
}
