'use client'

import { useState } from 'react'
import { X } from 'lucide-react'

interface VibeSearchProps {
  /** Remount with a new key when the query changes from outside. */
  initialValue: string
  onSearch: (v: string) => void
  onClear: () => void
  isSearching: boolean
}

export default function VibeSearch({ initialValue, onSearch, onClear, isSearching }: VibeSearchProps) {
  const [value, setValue] = useState(initialValue)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (value.trim().length < 2) return
    // Drop the phone keyboard so the results are visible
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    onSearch(value.trim())
  }

  function handleClear() {
    setValue('')
    if (initialValue) onClear()
  }

  return (
    <form role="search" onSubmit={handleSubmit} className="px-4">
      <div className="relative flex items-center rounded-full bg-white shadow-[0_2px_12px_rgba(60,35,20,0.10)] ring-1 ring-transparent transition-shadow focus-within:ring-2 focus-within:ring-accent">
        <span aria-hidden="true" className="pointer-events-none absolute left-5 text-[15px] text-accent">✦</span>
        <input
          type="text"
          enterKeyHint="search"
          maxLength={200}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-label="Search places by vibe"
          aria-busy={isSearching}
          placeholder="Try “dim cocktails, second date”"
          className="min-h-[52px] w-full rounded-full bg-transparent pl-11 pr-12 text-base text-foreground placeholder:text-warm-gray-mid focus:outline-none"
        />
        {value && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            className="absolute right-1 flex h-11 w-11 items-center justify-center rounded-full text-warm-gray-mid hover:text-foreground"
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        )}
      </div>
    </form>
  )
}
