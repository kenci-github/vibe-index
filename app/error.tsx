'use client'

import { useEffect } from 'react'

interface ErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function GlobalError({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="mx-auto max-w-xl px-4 pb-28 pt-24">
      <h1 className="font-display text-[42px] font-semibold leading-tight">Something went wrong</h1>
      <p className="mt-3 text-lg text-warm-gray-mid">We hit a snag loading this page.</p>
      <button
        onClick={reset}
        className="mt-8 inline-flex min-h-[52px] items-center rounded-full bg-accent-ink px-7 text-base font-semibold text-white transition-colors hover:bg-foreground"
      >
        Try again
      </button>
    </div>
  )
}
