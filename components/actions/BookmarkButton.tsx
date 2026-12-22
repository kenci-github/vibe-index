'use client'

import { useState } from 'react'
import { Heart } from 'lucide-react'
import { cn } from '@/lib/utils'
import { toggleBookmark, useBookmarkIds } from '@/lib/storage/bookmarks'
import { logEvent } from '@/lib/analytics/events'

interface BookmarkButtonProps {
  id: string
  name: string
  className?: string
}

export default function BookmarkButton({ id, name, className }: BookmarkButtonProps) {
  const saved = useBookmarkIds().includes(id)
  const [justSaved, setJustSaved] = useState(false)

  function handleClick() {
    const next = toggleBookmark(id)
    setJustSaved(next)
    logEvent({ event_type: 'bookmark_tapped', place_id: id, metadata: { saved: next } })
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={saved ? `Remove bookmark: ${name}` : `Save ${name}`}
      // 44px target around a 36px disc
      className={cn('flex h-11 w-11 items-center justify-center rounded-full', className)}
    >
      <span
        className={cn(
          'flex h-9 w-9 items-center justify-center rounded-full shadow-[0_1px_6px_rgba(26,24,20,0.18)] transition-colors',
          saved ? 'bg-accent text-white' : 'bg-white text-foreground',
          saved && justSaved && 'animate-spring'
        )}
      >
        <Heart className={cn('h-4 w-4', saved && 'fill-current')} strokeWidth={2} aria-hidden="true" />
      </span>
    </button>
  )
}
