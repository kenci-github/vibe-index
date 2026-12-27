import { test, expect } from '@playwright/test'

// Every request here is rejected before it reaches the database or Claude
test('events API rejects unknown and oversized events', async ({ request }) => {
  const post = async (data: unknown) => (await request.post('/api/events', { data })).status()
  expect(await post({ session_id: 'test', event_type: 'made_up' })).toBe(400)
  expect(await post({ event_type: 'listing_viewed' })).toBe(400)
  expect(await post('null')).toBe(400)
  expect(await post({ session_id: 'test', event_type: 'listing_viewed', metadata: { x: 'x'.repeat(5000) } })).toBe(413)
})

test('search API rejects bad input', async ({ request }) => {
  const get = async (qs: string) => (await request.get(`/api/search${qs}`)).status()
  expect(await get('')).toBe(400)
  expect(await get(`?q=${'x'.repeat(201)}`)).toBe(400)
  expect(await get('?q=cozy&city_id=nope')).toBe(400)
  expect((await request.post('/api/search', { data: { query: 'cozy' } })).status()).toBe(405)
})
