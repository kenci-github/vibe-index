import { createClient } from '@supabase/supabase-js'
import type { Place, City, Country, ActiveFilters } from '@/types'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const key =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(url, key)

export type PlacesPage = { places: Place[]; total: number; failed: boolean }

export async function getPlaces(filters: ActiveFilters, offset: number = 0, limit: number = 20): Promise<PlacesPage> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let query: any = supabase
    .from('places_with_location')
    .select('*', { count: 'exact' })
    .eq('active', true)

  if (filters.cityId) query = query.eq('city_id', filters.cityId)
  if (filters.category && filters.category !== 'all') query = query.eq('category', filters.category)
  if (filters.tasteTags.length) query = query.contains('taste_tags', filters.tasteTags)
  if (filters.intentTags.length) query = query.contains('intent_tags', filters.intentTags)
  if (filters.momentTags.length) query = query.contains('moment_tags', filters.momentTags)

  const { data, error, count } = await query
    .order('featured', { ascending: false })
    .order('created_at', { ascending: false })
    .order('id') // many rows share a created_at; without this, pages overlap
    .range(offset, offset + limit - 1)
  if (error) { console.error('getPlaces error:', error); return { places: [], total: 0, failed: true } }
  return { places: (data as Place[]) ?? [], total: count ?? 0, failed: false }
}

export async function getCities(): Promise<(City & { country: Country })[]> {
  const { data, error } = await supabase
    .from('cities')
    .select('*, country:countries(*)')
    .eq('active', true)
    .order('name')
  // Throws so callers never cache an outage as "no cities"
  if (error) throw new Error(`getCities failed: ${error.message}`)
  return (data as (City & { country: Country })[]) ?? []
}

export async function getCountries(): Promise<Country[]> {
  const { data, error } = await supabase
    .from('countries')
    .select('*')
    .order('name')
  if (error) { console.error('getCountries error:', error); return [] }
  return (data as Country[]) ?? []
}

export async function getPlaceById(id: string): Promise<Place | null> {
  const { data, error } = await supabase
    .from('places_with_location')
    .select('*')
    .eq('id', id)
    .eq('active', true)
    .single()
  if (error || !data) return null
  return data as Place
}

export async function getRelatedPlaces(
  src: Pick<Place, 'id' | 'city_id'>,
  limit = 8
): Promise<Place[]> {
  if (!src.city_id) return []

  const { data, error } = await supabase
    .from('places_with_location')
    .select('*')
    .eq('city_id', src.city_id)
    .eq('active', true)
    .neq('id', src.id)
    .order('featured', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error || !data) return []
  return data as Place[]
}

/** Places in other cities that share the most taste tags with the source place. */
export async function getSameVibePlaces(
  src: Pick<Place, 'id' | 'city_id' | 'taste_tags'>,
  limit = 8
): Promise<Place[]> {
  const tags = src.taste_tags ?? []
  if (!tags.length) return []

  // shortcut: ranks the newest 60 overlapping places in memory; move to an RPC when the index outgrows that
  const { data, error } = await supabase
    .from('places_with_location')
    .select('*')
    .eq('active', true)
    .neq('city_id', src.city_id)
    .overlaps('taste_tags', tags)
    .order('created_at', { ascending: false })
    .limit(60)
  if (error || !data) return []

  const shared = (p: Place) => p.taste_tags.filter((t) => tags.includes(t)).length
  return (data as Place[]).sort((a, b) => shared(b) - shared(a)).slice(0, limit)
}

export async function getWaitlistCount(cityId: string): Promise<number> {
  const { count } = await supabase
    .from('waitlist')
    .select('id', { count: 'exact', head: true })
    .eq('city_id', cityId)
  return count ?? 0
}

export async function getTasteAffinityPlaces(
  sourcePlaceId: string,
  limit = 6
): Promise<Place[]> {
  // 1. Get scored place IDs from RPC
  const { data: scored, error: rpcError } = await supabase.rpc('get_taste_affinity', {
    source_place_id: sourcePlaceId,
    result_limit: limit,
  })
  if (rpcError || !scored || scored.length === 0) return []

  const ids = scored.map((r: { id: string }) => r.id)

  // 2. Fetch full place rows
  const { data, error } = await supabase
    .from('places_with_location')
    .select('*')
    .in('id', ids)
    .eq('active', true)

  if (error || !data) return []

  // Preserve score ordering from RPC
  const idOrder = new Map<string, number>(ids.map((id: string, i: number) => [id, i]))
  return (data as Place[]).sort((a, b) => (idOrder.get(a.id) ?? 0) - (idOrder.get(b.id) ?? 0))
}

/** Throws on failure so the saved page can tell an outage from an empty list. */
export async function getSavedPlaces(ids: string[]): Promise<Place[]> {
  if (!ids.length) return []
  const { data, error } = await supabase
    .from('places_with_location')
    .select('*')
    .in('id', ids)
    .eq('active', true)
  if (error) throw error
  return (data as Place[]) ?? []
}
