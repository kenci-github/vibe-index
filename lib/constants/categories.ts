export const CATEGORIES = [
  { value: 'food',       label: 'Food' },
  { value: 'drink',      label: 'Drinks' },
  { value: 'cafe',       label: 'Café' },
  { value: 'spa',        label: 'Spa' },
  { value: 'wellness',   label: 'Wellness' },
  { value: 'hair',       label: 'Hair' },
  { value: 'nails',      label: 'Nails' },
  { value: 'dental',     label: 'Dental' },
  { value: 'fitness',    label: 'Fitness' },
  { value: 'nightlife',  label: 'Nightlife' },
  { value: 'shopping',   label: 'Shopping' },
  { value: 'experience', label: 'Experience' },
] as const

export function categoryLabel(value: string | null): string | null {
  return CATEGORIES.find((c) => c.value === value)?.label ?? null
}
