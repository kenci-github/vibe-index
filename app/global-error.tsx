'use client'

import { useEffect } from 'react'
import { fontVariables } from './fonts'
import './globals.css'

/** Replaces the root layout when the layout itself crashes, so it brings its own html, styles and fonts. */
export default function RootError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <html lang="en" className={fontVariables}>
      <body className="min-h-screen bg-background font-sans antialiased">
        <title>Something went wrong | Vibe Index</title>
        <main className="mx-auto max-w-xl px-4 pb-28 pt-24">
          <h1 className="font-display text-[42px] font-semibold leading-tight">Something went wrong</h1>
          <p className="mt-3 text-lg text-warm-gray-mid">We hit a snag loading Vibe Index.</p>
          <button
            onClick={retry}
            className="mt-8 inline-flex min-h-[52px] items-center rounded-full bg-accent-ink px-7 text-base font-semibold text-white transition-colors hover:bg-foreground"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  )
}
