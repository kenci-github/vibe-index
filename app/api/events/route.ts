import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/db/admin'
import { EVENT_TYPES } from '@/lib/analytics/events'
import { CATEGORIES } from '@/lib/constants/categories'
import { INTENT_TAGS, MOMENT_TAGS, TASTE_TAGS } from '@/lib/constants/tags'
import { UUID_RE } from '@/lib/validation'

const MAX_BODY = 4096

const text = (value: unknown, max: number) => (typeof value === 'string' && value ? value.slice(0, max) : null)
const uuid = (value: unknown) => (typeof value === 'string' && UUID_RE.test(value) ? value : null)
const known = (value: unknown, allowed: readonly string[]) =>
  Array.isArray(value) ? allowed.filter((tag) => value.includes(tag)) : null

export async function POST(req: Request) {
  const raw = await req.text()
  if (raw.length > MAX_BODY) {
    return NextResponse.json({ error: 'Event too large' }, { status: 413 })
  }

  let body: Record<string, unknown> | null
  try {
    body = JSON.parse(raw)
  } catch {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  }

  const session_id = text(body?.session_id, 64)
  const event_type = EVENT_TYPES.find((type) => type === body?.event_type)
  if (!body || !session_id || !event_type) {
    return NextResponse.json({ error: 'Invalid event' }, { status: 400 })
  }

  try {
    const { error } = await createAdminClient().from('events').insert({
      session_id,
      event_type,
      place_id: uuid(body.place_id),
      city_id: uuid(body.city_id),
      category: CATEGORIES.find((c) => c.value === body.category)?.value ?? null,
      taste_tags: known(body.taste_tags, TASTE_TAGS),
      intent_tags: known(body.intent_tags, INTENT_TAGS),
      moment_tags: known(body.moment_tags, MOMENT_TAGS),
      search_query: text(body.search_query, 200),
      cta_type: text(body.cta_type, 20),
      metadata: body.metadata ?? null,
    })
    if (error) throw error
  } catch (error) {
    console.error('event insert error:', error)
    return NextResponse.json({ error: 'Event not saved' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
