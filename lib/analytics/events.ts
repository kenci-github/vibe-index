import { getSessionId } from './session'
import type { PlaceCategory, TasteTag, IntentTag, MomentTag } from '@/types'

export const EVENT_TYPES = [
  'city_selected',
  'tag_applied',
  'search_submitted',
  'listing_viewed',
  'video_played',
  'bookmark_tapped',
  'share_tapped',
  'booking_cta_tapped',
] as const

export type EventType = (typeof EVENT_TYPES)[number]

export interface EventPayload {
  event_type: EventType
  place_id?: string
  city_id?: string
  category?: PlaceCategory | null
  taste_tags?: TasteTag[]
  intent_tags?: IntentTag[]
  moment_tags?: MomentTag[]
  search_query?: string
  cta_type?: string
  metadata?: Record<string, unknown>
}

/** Fire-and-forget: saves the event through /api/events and ignores failures. */
export function logEvent(payload: EventPayload): void {
  // Automated browsers, like Playwright, would fill the live data with test events
  if (typeof window === 'undefined' || navigator.webdriver) return

  fetch('/api/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, session_id: getSessionId() }),
    keepalive: true,
  }).catch(() => {
    // fire-and-forget — silently ignore failures
  })
}
