import PlaceGrid from '@/components/places/PlaceGrid'

export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="mx-auto max-w-6xl px-4 pb-28 pt-8 lg:px-8 lg:pt-14">
      <div className="mb-9 h-10 w-2/3 max-w-md animate-pulse rounded bg-border" />
      <PlaceGrid places={null} />
    </div>
  )
}
