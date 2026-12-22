import { X } from 'lucide-react'
import { categoryLabel } from '@/lib/constants/categories'
import { tagLabel } from '@/lib/constants/tags'
import { toggleTag } from '@/lib/filters'
import type { ActiveFilters } from '@/types'

interface ActiveTagsProps {
  filters: ActiveFilters
  onChange: (filters: ActiveFilters) => void
  onClear: () => void
}

export default function ActiveTags({ filters, onChange, onClear }: ActiveTagsProps) {
  const tags = [
    ...filters.tasteTags.map((tag) => ({ type: 'taste' as const, tag })),
    ...filters.intentTags.map((tag) => ({ type: 'intent' as const, tag })),
    ...filters.momentTags.map((tag) => ({ type: 'moment' as const, tag })),
  ].map(({ type, tag }) => ({
    key: `${type}-${tag}`,
    label: tagLabel(tag),
    remove: () => onChange(toggleTag(filters, type, tag)),
  }))
  if (filters.category !== 'all') {
    tags.unshift({
      key: 'category',
      label: categoryLabel(filters.category) ?? filters.category,
      remove: () => onChange({ ...filters, category: 'all' }),
    })
  }
  if (tags.length === 0) return null

  return (
    <>
      {tags.map(({ key, label, remove }) => (
        <button
          key={key}
          type="button"
          onClick={remove}
          aria-label={`Remove ${label} filter`}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-accent/10 px-3.5 text-[13px] font-medium text-accent-ink transition-colors hover:bg-accent/20"
        >
          {label}
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      ))}
      <button
        type="button"
        onClick={onClear}
        className="min-h-9 px-1 text-[13px] font-medium text-warm-gray-mid underline underline-offset-4 hover:text-foreground"
      >
        Clear all
      </button>
    </>
  )
}
