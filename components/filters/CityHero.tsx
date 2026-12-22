import Image from 'next/image'
import type { City, Country } from '@/types'

interface CityHeroProps {
  city: (City & { country: Country }) | null
}

export default function CityHero({ city }: CityHeroProps) {
  // Nothing editorial to add beyond the name already in the city picker
  if (!city || (!city.hero_image_url && !city.tagline)) return null

  if (!city.hero_image_url) {
    return (
      <div className="mt-4 rounded-2xl bg-accent/10 px-5 py-4 lg:mt-8">
        <p className="font-display text-[22px] font-semibold leading-tight">{city.name}</p>
        <p className="mt-0.5 text-[15px] text-warm-gray-mid">{city.tagline}</p>
      </div>
    )
  }

  return (
    <div className="relative mt-4 overflow-hidden rounded-2xl lg:mt-8">
      <Image src={city.hero_image_url} alt="" fill className="object-cover" sizes="(min-width: 1024px) 80vw, 100vw" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
      <div className="relative px-5 pb-5 pt-28 text-white lg:pt-48">
        <p className="font-display text-4xl font-semibold leading-tight">{city.name}</p>
        {city.tagline && <p className="mt-1 text-[15px]">{city.tagline}</p>}
      </div>
    </div>
  )
}
