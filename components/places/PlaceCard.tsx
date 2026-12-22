import Link from 'next/link'
import BookmarkButton from '@/components/actions/BookmarkButton'
import PlaceImage from '@/components/places/PlaceImage'
import CreatorAttribution from '@/components/places/CreatorAttribution'
import CuratedBadge from '@/components/ui/CuratedBadge'
import { categoryLabel } from '@/lib/constants/categories'
import { tagLabel } from '@/lib/constants/tags'
import { cn } from '@/lib/utils'
import type { Place } from '@/types'

interface PlaceCardProps {
  place: Place
  matchedTags?: string[]
  /** Spans the full row on phones. */
  wide?: boolean
  priority?: boolean
  /** Leaves out the description, for narrow carousels. */
  brief?: boolean
}

export default function PlaceCard({ place, matchedTags = [], wide = false, priority = false, brief = false }: PlaceCardProps) {
  const where = [place.neighbourhood, place.city_name].filter(Boolean).join(', ')
  const category = categoryLabel(place.category)

  return (
    <article className={cn('relative min-w-0', wide && 'col-span-2 md:col-span-1')}>
      <Link href={`/place/${place.id}`} className="group block rounded-2xl focus-visible:outline-offset-4">
        <div className={cn('relative overflow-hidden rounded-2xl bg-accent/10', wide ? 'aspect-[4/3] md:aspect-[4/5]' : 'aspect-[4/5]')}>
          <PlaceImage
            src={place.thumbnail_url}
            alt=""
            name={place.name}
            priority={priority}
            sizes={wide ? '(min-width: 768px) 33vw, 100vw' : '(min-width: 768px) 33vw, 50vw'}
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
          {place.featured && <CuratedBadge className="absolute left-3 top-3" />}
        </div>

        <h3 className={cn('mt-3 text-balance font-display font-semibold', wide ? 'text-[26px] md:text-[23px]' : 'text-[21px] md:text-[23px]', 'leading-[1.1]')}>
          {place.name}
        </h3>
        <p className="mt-1 text-[13px] leading-snug text-warm-gray-mid">
          {category ? `${category} in ${where}` : where}
        </p>
        {!brief && place.description && (
          <p className={cn('mt-2 line-clamp-2 text-[15px] leading-snug', !wide && 'hidden md:[display:-webkit-box]')}>
            {place.description}
          </p>
        )}
        {place.creator_handle && place.creator_platform && (
          <CreatorAttribution handle={place.creator_handle} platform={place.creator_platform} variant="card" />
        )}
        {matchedTags.length > 0 ? (
          <p className="mt-2 text-[13px] font-medium leading-snug text-accent-ink">
            ✦ Matched for: {matchedTags.map(tagLabel).join(', ')}
          </p>
        ) : (
          <ul className="mt-2.5 flex flex-wrap gap-1.5">
            {(place.taste_tags ?? []).slice(0, 2).map((tag) => (
              <li key={tag} className="rounded-full bg-accent/10 px-2.5 py-1 text-xs font-medium leading-none text-accent-ink">
                {tagLabel(tag)}
              </li>
            ))}
          </ul>
        )}
      </Link>
      <BookmarkButton id={place.id} name={place.name} className="absolute right-1.5 top-1.5" />
    </article>
  )
}
