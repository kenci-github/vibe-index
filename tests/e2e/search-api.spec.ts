import { test, expect } from '@playwright/test'

test('search finds places by name, survives a wrong category guess, and admits no match', async ({ request }) => {
  const search = async (query: string) => {
    const res = await request.get('/api/search', { params: { q: query } })
    expect(res.ok()).toBe(true)
    return (await res.json()).results as { name: string }[]
  }
  expect((await search('Bar Basso'))[0].name).toBe('Bar Basso')
  expect((await search('claerchens'.replace('ae', 'a')))[0].name).toBe('Clärchens Ballhaus')
  // Keywords guess category "wellness", which has no places
  expect((await search('spa wellness solo')).length).toBeGreaterThan(0)
  expect(await search('zzqx')).toHaveLength(0)
})
