import { Suspense } from 'react'
import { unstable_cache } from 'next/cache'
import HomeClient from '@/components/HomeClient'
import { getCities, getPlaces } from '@/lib/db/supabase'
import { PAGE_SIZE, filtersHref, parseFilters } from '@/lib/filters'

const getCachedCities = unstable_cache(getCities, ['cities'], { revalidate: 3600 })

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(await searchParams)) {
    if (typeof value === 'string') params.set(key, value)
  }
  const filters = parseFilters(params, null)
  const [cities, initial] = await Promise.all([
    getCachedCities().catch((error) => {
      console.error(error)
      return []
    }),
    getPlaces(filters, 0, PAGE_SIZE),
  ])

  return (
    <Suspense>
      <HomeClient cities={cities} initial={initial} initialHref={filtersHref(filters)} />
    </Suspense>
  )
}
