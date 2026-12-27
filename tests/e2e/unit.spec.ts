import { test, expect } from '@playwright/test'
import { parseVibeQuery } from '../../lib/search/keywords'
import { MAX_URL_LENGTH, instagramUrl, isSocialUrl, parseUrl } from '../../lib/validation'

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
  for (const q of ['cocktail', 'cocktails', 'drink with a friend', 'cosy pub']) {
    expect(parseVibeQuery(q).category, q).toBe('drink')
  }
  expect(parseVibeQuery('drink with a friend').intent_tags).toEqual(['group'])
  expect(parseVibeQuery('cosy pub').taste_tags).toContain('cozy')
  expect(parseVibeQuery('nail salon').category).toBe('nails')
  expect(parseVibeQuery('oyster').category).toBe('food')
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

test('links over the length limit are rejected', () => {
  const link = (length: number) => 'https://youtu.be/'.padEnd(length, 'x')
  expect(parseUrl(link(MAX_URL_LENGTH))).not.toBeNull()
  expect(isSocialUrl(link(MAX_URL_LENGTH))).toBe(true)
  expect(parseUrl(link(MAX_URL_LENGTH + 1))).toBeNull()
  expect(isSocialUrl(link(MAX_URL_LENGTH + 1))).toBe(false)
})

test('instagramUrl accepts a handle or a full link', () => {
  expect(instagramUrl('barbasso')).toBe('https://instagram.com/barbasso')
  expect(instagramUrl('@bar.basso')).toBe('https://instagram.com/bar.basso')
  expect(instagramUrl('https://www.instagram.com/barbasso')).toBe('https://www.instagram.com/barbasso')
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

/** Runs `run` with fake env values and a fake network, then restores both. */
async function withFakes(env: Record<string, string>, fakeFetch: typeof fetch, run: () => Promise<void>) {
  const realEnv = { ...process.env }
  const realFetch = globalThis.fetch
  Object.assign(process.env, { NEXT_PUBLIC_SUPABASE_URL: 'http://localhost', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY: 'test' }, env)
  globalThis.fetch = fakeFetch
  try {
    await run()
  } finally {
    globalThis.fetch = realFetch
    process.env = realEnv
  }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

test('events API stores the cleaned event with the service role key', async () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { POST } = require('../../app/api/events/route') as typeof import('../../app/api/events/route')
  const place_id = '0cdc7ae9-215c-448c-949e-0d470c1bd9ba'
  let stored: unknown
  let key: string | null = null
  const fakeFetch: typeof fetch = async (_url, init) => {
    stored = JSON.parse(String(init?.body))
    key = new Headers(init?.headers).get('apikey')
    return new Response(null, { status: 201 })
  }
  await withFakes({ SUPABASE_SERVICE_ROLE_KEY: 'service-test' }, fakeFetch, async () => {
    const res = await POST(new Request('http://localhost/api/events', {
      method: 'POST',
      body: JSON.stringify({
        session_id: 's1', event_type: 'listing_viewed', place_id, city_id: 'not-a-uuid', category: 'cafe',
        taste_tags: ['cozy', 'made-up'], search_query: 'x'.repeat(300), metadata: { saved: true }, id: 'ignored',
      }),
    }))
    expect(res.status).toBe(200)
  })
  expect(key).toBe('service-test')
  expect(stored).toEqual({
    session_id: 's1', event_type: 'listing_viewed', place_id, city_id: null, category: 'cafe',
    taste_tags: ['cozy'], intent_tags: null, moment_tags: null,
    search_query: 'x'.repeat(200), cta_type: null, metadata: { saved: true },
  })
})

test('a search is cached, unless Claude failed to answer it', async () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { NextRequest } = require('next/server') as typeof import('next/server')
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { GET } = require('../../app/api/search/route') as typeof import('../../app/api/search/route')
  const search = async (claude: () => Response) => {
    let result = { cache: '' as string | null, ai: false }
    await withFakes(
      { ANTHROPIC_API_KEY: 'test' },
      async (url) => (String(url instanceof Request ? url.url : url).includes('anthropic.com') ? claude() : json([])),
      async () => {
        const res = await GET(new NextRequest('http://localhost/api/search?q=cozy'))
        result = { cache: res.headers.get('cache-control'), ai: (await res.json()).extracted.used_ai }
      }
    )
    return result
  }
  const input = { taste_tags: ['cozy'], intent_tags: [], moment_tags: [], category: 'null', is_quiet: false }
  const answer = { type: 'message', role: 'assistant', content: [{ type: 'tool_use', id: 't', name: 'extract_vibe_tags', input }] }

  expect(await search(() => json(answer))).toEqual({ cache: expect.stringContaining('s-maxage'), ai: true })
  expect(await search(() => json({ error: { message: 'down' } }, 500))).toEqual({ cache: 'no-store', ai: false })
})

test('search understands place names and cities inside a longer query', async () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { NextRequest } = require('next/server') as typeof import('next/server')
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { GET } = require('../../app/api/search/route') as typeof import('../../app/api/search/route')
  const place = (name: string, city_name: string, category: string, taste_tags: string[]) =>
    ({ id: name, name, city_name, category, taste_tags, intent_tags: [], moment_tags: [], neighbourhood: null, description: null })
  const rows = [
    place('Bar Tausend', 'Berlin', 'drink', ['dim']),
    place('Ballhaus', 'Berlin', 'nightlife', ['kinetic']),
    place('Bar Basso', 'Milan', 'drink', ['cozy']),
    place('Sketch', 'London', 'food', ['loud']),
    place('Le Coucou', 'New York City', 'food', ['chic']),
  ]
  const search = async (query: string) => {
    let names: string[] = []
    // No Claude key, so keywords answer
    await withFakes({ ANTHROPIC_API_KEY: '' }, async () => json(rows), async () => {
      const res = await GET(new NextRequest(`http://localhost/api/search?q=${encodeURIComponent(query)}`))
      names = (await res.json()).results.map((p: { name: string }) => p.name)
    })
    return names
  }
  expect((await search('Bar Basso'))[0]).toBe('Bar Basso')
  expect((await search('Bar Basso Milan'))[0]).toBe('Bar Basso')
  expect((await search('dinner at bar basso, please'))[0]).toBe('Bar Basso')
  expect(await search('dim bar in Berlin')).toEqual(['Bar Tausend'])
  expect(await search('places in berlin')).toEqual(['Bar Tausend', 'Ballhaus'])
  expect(await search('chic food nyc')).toEqual(['Le Coucou'])
  // "sketchy" is not Sketch
  expect(await search('sketchy')).toEqual([])
})
