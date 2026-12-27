import { test, expect } from '@playwright/test'
import { parseVibeQuery } from '../../lib/search/keywords'
import { isSocialUrl } from '../../lib/validation'

test('keyword search matches whole words only', () => {
  const nothing = { taste_tags: [], intent_tags: [], moment_tags: [], category: null }
  for (const q of ['spacious loft', 'comfy chair', 'hot chocolate', 'update my look', 'network event']) {
    expect(parseVibeQuery(q), q).toMatchObject(nothing)
  }
  expect(parseVibeQuery('spa day').category).toBe('spa')
  expect(parseVibeQuery('cute cafés, open late')).toMatchObject({ category: 'cafe', intent_tags: ['late-night'] })
  expect(parseVibeQuery('dimly lit bar').taste_tags).toContain('dim')
  expect(parseVibeQuery('relaxing').intent_tags).toEqual(['chill', 'solo-reset'])
  expect(parseVibeQuery('hairdressers').category).toBe('hair')
  expect(parseVibeQuery('brunches').intent_tags).toEqual(['brunch'])
  expect(parseVibeQuery('coffeeshop').category).toBe('cafe')
})

test('a quiet search never asks for loud places', () => {
  for (const q of ['not too loud bar', 'quiet bar']) {
    expect(parseVibeQuery(q), q).toMatchObject({ is_quiet: true, taste_tags: [], category: 'drink' })
  }
  expect(parseVibeQuery('loud bar').taste_tags).toContain('loud')
})

test('isSocialUrl accepts share links and rejects lookalikes', () => {
  for (const ok of ['https://vt.tiktok.com/ZS1/', 'https://vm.tiktok.com/ZM1/', 'https://www.instagram.com/reel/a/', 'https://youtu.be/a']) {
    expect(isSocialUrl(ok), ok).toBe(true)
  }
  for (const bad of ['https://eviltiktok.com/a', 'https://tiktok.com.evil.com/a', 'javascript://www.tiktok.com/%0aalert(1)', 'nope']) {
    expect(isSocialUrl(bad), bad).toBe(false)
  }
})

test('getPlaceById tells a missing place from an outage', async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL ??= 'http://localhost'
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ??= 'test'
  // The client reads the env when it loads, so a top-level import would be too early
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { getPlaceById } = require('../../lib/db/supabase') as typeof import('../../lib/db/supabase')
  const realFetch = globalThis.fetch
  const answer = (status: number, body: unknown) => {
    globalThis.fetch = async () => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
  }
  try {
    answer(200, [])
    expect(await getPlaceById('missing')).toBeNull()
    answer(400, { code: '22P02', message: 'invalid input syntax for type uuid' })
    expect(await getPlaceById('nope')).toBeNull()
    answer(500, { message: 'down' })
    await expect(getPlaceById('any')).rejects.toThrow('down')
  } finally {
    globalThis.fetch = realFetch
  }
})
