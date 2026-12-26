export default function PlaceLoading() {
  return (
    <div role="status" aria-label="Loading" className="mx-auto max-w-6xl animate-pulse lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14 lg:px-8 lg:pt-[84px]">
      <div className="h-[52svh] min-h-[320px] bg-border lg:aspect-[4/5] lg:h-auto lg:rounded-2xl" />
      <div className="px-4 pt-6 lg:px-0 lg:pt-2">
        <div className="h-11 w-3/4 rounded bg-border" />
        <div className="mt-4 h-4 w-1/2 rounded bg-border" />
        <div className="mt-8 h-24 rounded bg-border" />
        <div className="mt-7 h-[52px] rounded-full bg-border" />
      </div>
    </div>
  )
}
