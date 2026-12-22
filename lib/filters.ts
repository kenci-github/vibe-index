import { TASTE_TAGS, INTENT_TAGS, MOMENT_TAGS } from '@/lib/constants/tags'
import { CATEGORIES } from '@/lib/constants/categories'
import type { ActiveFilters, TagType } from '@/types'

export const PAGE_SIZE = 20

function pick<T extends string>(raw: string | null, allowed: readonly T[]): T[] {
  const wanted = (raw ?? '').split(',')
  return allowed.filter((t) => wanted.includes(t))
}

/** Reads ?taste=&intent=&moment=&category=, dropping anything that isn't a known tag. */
export function parseFilters(params: URLSearchParams, cityId: string | null): ActiveFilters {
  return {
    cityId,
    tasteTags: pick(params.get('taste'), TASTE_TAGS),
    intentTags: pick(params.get('intent'), INTENT_TAGS),
    momentTags: pick(params.get('moment'), MOMENT_TAGS),
    category: CATEGORIES.find((c) => c.value === params.get('category'))?.value ?? 'all',
  }
}

/** URL for the feed with these filters. City is left out: it lives in localStorage. */
export function filtersHref(f: ActiveFilters): string {
  const parts = [
    f.category !== 'all' && `category=${f.category}`,
    f.tasteTags.length && `taste=${f.tasteTags.join(',')}`,
    f.intentTags.length && `intent=${f.intentTags.join(',')}`,
    f.momentTags.length && `moment=${f.momentTags.join(',')}`,
  ].filter(Boolean)
  return parts.length ? `/?${parts.join('&')}` : '/'
}

export function clearedFilters(f: ActiveFilters): ActiveFilters {
  return { ...f, category: 'all', tasteTags: [], intentTags: [], momentTags: [] }
}

export function toggleTag(f: ActiveFilters, type: TagType, tag: string): ActiveFilters {
  const flip = <T extends string>(tags: T[]) =>
    tags.includes(tag as T) ? tags.filter((t) => t !== tag) : [...tags, tag as T]
  if (type === 'taste') return { ...f, tasteTags: flip(f.tasteTags) }
  if (type === 'intent') return { ...f, intentTags: flip(f.intentTags) }
  return { ...f, momentTags: flip(f.momentTags) }
}

export function countTags(f: ActiveFilters): number {
  return f.tasteTags.length + f.intentTags.length + f.momentTags.length
}
