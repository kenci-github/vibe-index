import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 pb-28 pt-24">
      <h1 className="font-display text-[42px] font-semibold leading-tight">Place not found</h1>
      <p className="mt-3 text-lg text-warm-gray-mid">This place may have moved or no longer exists.</p>
      <Link
        href="/"
        className="mt-8 inline-flex min-h-[52px] items-center rounded-full bg-accent-ink px-7 text-base font-semibold text-white transition-colors hover:bg-foreground"
      >
        Back to Discover
      </Link>
    </div>
  )
}
