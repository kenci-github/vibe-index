'use client'

import { useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { X } from 'lucide-react'
import { logEvent } from '@/lib/analytics/events'
import { useSavedCityId } from '@/lib/storage/bookmarks'

function SearchField({ query }: { query: string }) {
  const [value, setValue] = useState(query)
  const pathname = usePathname()
  const router = useRouter()
  const cityId = useSavedCityId()

  // On home the feed reads ?q= itself, so skip the server round trip
  function go(href: string) {
    if (pathname === '/') window.history.replaceState(null, '', href)
    else router.push(href)
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const q = value.trim()
    if (q.length < 2) return
    logEvent({ event_type: 'search_submitted', search_query: q, city_id: cityId ?? undefined })
    go(`/?q=${encodeURIComponent(q)}`)
  }

  function handleClear() {
    setValue('')
    if (query) go('/')
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="flex h-11 items-center gap-3 rounded-full bg-design-surface pl-5 pr-1 ring-1 ring-transparent transition-shadow focus-within:ring-2 focus-within:ring-accent"
    >
      <span aria-hidden="true" className="text-[15px] text-accent">✦</span>
      <input
        type="text"
        value={value}
        maxLength={200}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Try “dim cozy bar”"
        aria-label="Search places by vibe"
        className="min-w-0 flex-1 bg-transparent text-[15px] placeholder:text-warm-gray-mid focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className="flex h-9 w-9 items-center justify-center rounded-full text-warm-gray-mid hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </form>
  )
}

export default function TopNavSearch() {
  const query = useSearchParams().get('q') ?? ''
  return <SearchField key={query} query={query} />
}
