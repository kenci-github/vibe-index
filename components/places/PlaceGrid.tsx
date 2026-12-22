import PlaceCard from '@/components/places/PlaceCard'
import SkeletonCard from '@/components/places/SkeletonCard'
import { cn } from '@/lib/utils'
import type { ParsedQuery } from '@/lib/search/keywords'
import type { Place } from '@/types'

function matchedTags(place: Place, extracted?: ParsedQuery | null): string[] {
  if (!extracted) return []
  const { taste_tags, intent_tags, moment_tags } = extracted
  return [
    ...new Set<string>([
      ...(place.taste_tags ?? []).filter((t) => taste_tags.includes(t)),
      ...(place.intent_tags ?? []).filter((t) => intent_tags.includes(t)),
      ...(place.moment_tags ?? []).filter((t) => moment_tags.includes(t)),
    ]),
  ]
}

// On phones every fifth card runs full width, so each block of five fills its rows exactly
const isWide = (i: number) => i % 5 === 0

interface PlaceGridProps {
  /** null renders skeletons */
  places: Place[] | null
  extracted?: ParsedQuery | null
  dimmed?: boolean
  className?: string
}

export default function PlaceGrid({ places, extracted, dimmed = false, className }: PlaceGridProps) {
  return (
    <div
      aria-busy={dimmed || places === null}
      className={cn(
        'grid grid-cols-2 gap-x-4 gap-y-8 transition-opacity duration-200 md:grid-cols-3 lg:gap-x-6 lg:gap-y-10 xl:grid-cols-4',
        dimmed && 'pointer-events-none opacity-50',
        className
      )}
    >
      {places === null
        ? Array.from({ length: 8 }, (_, i) => <SkeletonCard key={i} wide={isWide(i)} />)
        : places.map((place, i) => (
            <PlaceCard
              key={place.id}
              place={place}
              wide={isWide(i)}
              priority={i < 2}
              matchedTags={matchedTags(place, extracted)}
            />
          ))}
    </div>
  )
}
