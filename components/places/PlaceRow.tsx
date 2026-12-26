import PlaceCard from '@/components/places/PlaceCard'
import type { Place } from '@/types'

/** Titled, horizontally scrolling row of places. Renders nothing when empty. */
export default function PlaceRow({ title, places }: { title: string; places: Place[] }) {
  if (places.length === 0) return null

  return (
    <section className="mt-14">
      <h2 className="mb-5 font-display text-[28px] font-semibold leading-tight lg:text-[34px]">{title}</h2>
      <div className="-mx-4 snap-x overflow-x-auto px-4 pb-2 scrollbar-none [scroll-padding-left:1rem] lg:mx-0 lg:px-0 lg:[scroll-padding-left:0px]">
        <div className="flex gap-3 lg:gap-6">
          {places.map((place) => (
            <div key={place.id} className="w-[44vw] max-w-[230px] shrink-0 snap-start">
              <PlaceCard place={place} brief />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
