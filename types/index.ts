import type { CATEGORIES } from '@/lib/constants/categories'
import type { INTENT_TAGS, MOMENT_TAGS, TASTE_TAGS } from '@/lib/constants/tags'

export type Country = {
  id: string
  name: string
  code: string
}

export type City = {
  id: string
  name: string
  country_id: string
  tagline: string | null
  hero_image_url: string | null
  country?: Country
}

export type TasteTag = (typeof TASTE_TAGS)[number]
export type IntentTag = (typeof INTENT_TAGS)[number]
export type MomentTag = (typeof MOMENT_TAGS)[number]
export type PlaceCategory = (typeof CATEGORIES)[number]['value']
export type CategoryFilter = PlaceCategory | 'all'

export type TagType = 'taste' | 'intent' | 'moment'

export type CreatorPlatform = 'tiktok' | 'instagram' | 'youtube'

export type Place = {
  id: string
  name: string
  city: string
  city_id: string
  city_name: string
  country_name: string
  country_code: string
  neighbourhood: string | null
  description: string | null
  thumbnail_url: string | null
  taste_tags: TasteTag[]
  intent_tags: IntentTag[]
  moment_tags: MomentTag[]
  category: PlaceCategory | null
  tiktok_url: string | null
  google_maps_url: string | null
  booking_url: string | null
  cta_type: string | null
  featured: boolean
  active: boolean
  created_at: string
  creator_handle: string | null
  creator_platform: CreatorPlatform | null
}

export type ActiveFilters = {
  cityId: string | null
  tasteTags: TasteTag[]
  intentTags: IntentTag[]
  momentTags: MomentTag[]
  category: CategoryFilter
}
