export const TASTE_TAGS = [
  'sexy',
  'cozy',
  'chic',
  'loud',
  'dim',
  'kinetic',
  'earthy',
  'elegant',
  'stylish',
  'playful',
  'intimate',
] as const

export const INTENT_TAGS = [
  'date',
  'solo',
  'group',
  'chill',
  'brunch',
  'spa',
  'manicure',
  'dessert',
  'late-night',
  'girls-night',
  'solo-reset',
] as const

export const MOMENT_TAGS = [
  'before-dinner',
  'rainy-day',
  'late-night',
  'sunday-morning',
  'after-shopping',
] as const

/** "late-night" → "late night" */
export function tagLabel(tag: string): string {
  return tag.replace(/-/g, ' ')
}
