'use client'

import { useState } from 'react'
import { Share, Check } from 'lucide-react'
import { logEvent } from '@/lib/analytics/events'

export default function ShareButton({ placeId }: { placeId: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')

  async function handleShare() {
    const url = window.location.href
    logEvent({ event_type: 'share_tapped', place_id: placeId, metadata: { url } })

    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, url })
        return
      } catch (err) {
        // Closing the share sheet isn't a failure
        if (err instanceof DOMException && err.name === 'AbortError') return
      }
    }

    try {
      await navigator.clipboard.writeText(url)
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
    setTimeout(() => setStatus('idle'), 2500)
  }

  return (
    <div className="relative">
      <button type="button" onClick={handleShare} aria-label="Share this place" className="flex h-11 w-11 items-center justify-center rounded-full">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-foreground shadow-[0_1px_6px_rgba(26,24,20,0.18)]">
          {status === 'copied' ? <Check className="h-4 w-4" aria-hidden="true" /> : <Share className="h-4 w-4" aria-hidden="true" />}
        </span>
      </button>
      <span role="status">
        {status !== 'idle' && (
          <span className="absolute right-0 top-full z-10 whitespace-nowrap rounded-full bg-foreground px-3.5 py-2 text-[13px] font-medium text-background">
            {status === 'copied' ? 'Link copied' : 'Copy the link from your address bar'}
          </span>
        )}
      </span>
    </div>
  )
}
