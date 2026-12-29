import { notFound } from 'next/navigation'
import Link from 'next/link'
import { MapPin } from 'lucide-react'
import { getPlaceById, getRelatedPlaces, getSameVibePlaces, getTasteAffinityPlaces } from '@/lib/db/supabase'
import BackLink from '@/components/actions/BackLink'
import BookmarkButton from '@/components/actions/BookmarkButton'
import ShareButton from '@/components/actions/ShareButton'
import PlaceImage from '@/components/places/PlaceImage'
import VideoEmbed from '@/components/VideoEmbed'
import BookingCTA from '@/components/places/BookingCTA'
import CreatorAttribution from '@/components/places/CreatorAttribution'
import PlaceRow from '@/components/places/PlaceRow'
import PlaceViewTracker from '@/components/places/PlaceViewTracker'
import { categoryLabel } from '@/lib/constants/categories'
import { tagLabel } from '@/lib/constants/tags'
import type { Metadata } from 'next'

// Each page is built on its first visit, then reused for an hour
export const revalidate = 3600
export const generateStaticParams = () => []

interface PlacePageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: PlacePageProps): Promise<Metadata> {
  const { id } = await params
  const place = await getPlaceById(id)
  if (!place) return {}

  const title = `${place.name} — Vibe Index`
  const description =
    place.description ??
    `Discover ${place.name} in ${place.city_name}. Find your vibe.`

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      ...(place.thumbnail_url && {
        images: [{ url: place.thumbnail_url, width: 800, height: 600, alt: place.name }],
      }),
    },
    twitter: {
      card: place.thumbnail_url ? 'summary_large_image' : 'summary',
      title,
      description,
      ...(place.thumbnail_url && { images: [place.thumbnail_url] }),
    },
  }
}

export default async function PlacePage({ params }: PlacePageProps) {
  const { id } = await params
  const place = await getPlaceById(id)
  if (!place) notFound()
  const [related, affinity, sameVibe] = await Promise.all([
    getRelatedPlaces(place),
    getTasteAffinityPlaces(place.id),
    getSameVibePlaces(place),
  ])

  const location = [place.neighbourhood, place.city_name, place.country_name].filter(Boolean).join(', ')
  const category = categoryLabel(place.category)
  const hasBooking = !!place.booking_url && !!place.cta_type

  const tagGroups = [
    { label: 'Vibe', param: 'taste', tags: place.taste_tags ?? [] },
    { label: 'Good for', param: 'intent', tags: place.intent_tags ?? [] },
    { label: 'Best', param: 'moment', tags: place.moment_tags ?? [] },
  ].filter((g) => g.tags.length > 0)

  return (
    <div className="mx-auto max-w-6xl pb-28 lg:px-8 lg:pb-20 lg:pt-6">
      <PlaceViewTracker placeId={place.id} cityId={place.city_id} category={place.category} />
      <BackLink className="mb-4 hidden min-h-11 items-center gap-2 text-[15px] font-medium text-warm-gray-mid hover:text-foreground lg:inline-flex">
        Back
      </BackLink>

      <div className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start lg:gap-14">
        <div className="relative h-[52svh] min-h-[320px] overflow-hidden bg-accent/10 lg:h-auto lg:aspect-[4/5] lg:rounded-2xl">
          <PlaceImage
            src={place.thumbnail_url}
            alt=""
            name={place.name}
            priority
            sizes="(min-width: 1024px) 45vw, 100vw"
            className="object-cover"
          />
          <BackLink className="absolute left-3 top-[max(env(safe-area-inset-top),12px)] flex h-11 w-11 items-center justify-center rounded-full bg-white text-foreground shadow-[0_1px_6px_rgba(26,24,20,0.18)] lg:hidden" />
        </div>

        <div className="min-w-0 px-4 pt-6 lg:px-0 lg:pt-2">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-balance break-words font-display text-[42px] font-semibold leading-[1.02] tracking-[-0.02em] lg:text-[64px]">
                {place.name}
              </h1>
              <p className="mt-2.5 text-[15px] text-warm-gray-mid lg:text-base">
                {category ? `${category} in ${location}` : location}
              </p>
            </div>
            <div className="-mr-1 flex shrink-0 lg:pt-3">
              <ShareButton placeId={place.id} />
              <BookmarkButton id={place.id} name={place.name} />
            </div>
          </div>

          {place.description && (
            <p className="mt-6 max-w-[60ch] text-pretty text-lg leading-relaxed lg:text-xl lg:leading-relaxed">{place.description}</p>
          )}

          {place.creator_handle && place.creator_platform && (
            <div className="mt-4">
              <CreatorAttribution handle={place.creator_handle} platform={place.creator_platform} videoUrl={place.tiktok_url} variant="detail" />
            </div>
          )}

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <BookingCTA bookingUrl={place.booking_url} ctaType={place.cta_type} placeId={place.id} placeName={place.name} />
            {place.google_maps_url && (
              <a
                href={place.google_maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-full px-7 text-base font-semibold transition-colors ${
                  hasBooking ? 'border border-foreground/25 hover:border-foreground' : 'bg-accent-ink text-white hover:bg-foreground'
                }`}
              >
                <MapPin className="h-[18px] w-[18px]" aria-hidden="true" />
                Open in Maps
              </a>
            )}
          </div>

          {tagGroups.length > 0 && (
            <dl className="mt-9 space-y-3 border-t border-border pt-6">
              {tagGroups.map(({ label, param, tags }) => (
                <div key={param} className="flex gap-4">
                  <dt className="w-[72px] shrink-0 pt-2.5 text-[15px] text-warm-gray-mid">{label}</dt>
                  <dd className="flex flex-wrap gap-2">
                    {tags.map((tag) => (
                      <Link
                        key={tag}
                        href={`/?${param}=${tag}`}
                        aria-label={`See more ${tagLabel(tag)} places`}
                        className="inline-flex min-h-10 items-center rounded-full bg-accent/10 px-4 text-sm font-medium text-accent-ink transition-colors hover:bg-accent/20"
                      >
                        {tagLabel(tag)}
                      </Link>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {category && (
            <Link
              href={`/?category=${place.category}`}
              className="mt-5 inline-flex min-h-11 items-center text-[15px] font-medium text-accent-ink underline underline-offset-4 hover:text-foreground"
            >
              See more {category} places
            </Link>
          )}

          {place.tiktok_url && (
            <div className="mt-8">
              <VideoEmbed url={place.tiktok_url} thumbnail={place.thumbnail_url} placeId={place.id} placeName={place.name} />
            </div>
          )}
        </div>
      </div>

      <div className="px-4 lg:px-0">
        <PlaceRow title={`More like this in ${place.city_name}`} places={related} />
        <PlaceRow title="Same vibe, other cities" places={sameVibe} />
        <PlaceRow title="Others also loved" places={affinity} />
      </div>
    </div>
  )
}
