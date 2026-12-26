'use client'

import { Suspense } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import TopNavSearch from './TopNavSearch'

const links = [
  { href: '/', label: 'Discover' },
  { href: '/saved', label: 'Saved' },
  { href: '/submit', label: 'Submit a place' },
]

export default function TopNav() {
  const pathname = usePathname()

  return (
    <nav aria-label="Main" className="sticky top-0 z-[60] hidden h-[var(--header-h)] border-b border-border bg-white lg:block">
      <div className="flex h-full items-center gap-8 px-8">
        <Link href="/" className="shrink-0 font-display text-[26px] font-semibold leading-none tracking-tight">
          Vibe Index
        </Link>

        <div className="mx-auto w-full max-w-[480px]">
          <Suspense fallback={<div className="h-11 rounded-full bg-design-surface" />}>
            <TopNavSearch />
          </Suspense>
        </div>

        <div className="flex shrink-0 items-center gap-6">
          {links.map(({ href, label }) => {
            const isActive = pathname === href
            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'border-b-2 py-2 text-[15px] font-medium transition-colors',
                  isActive ? 'border-accent text-foreground' : 'border-transparent text-warm-gray-mid hover:text-foreground'
                )}
              >
                {label}
              </Link>
            )
          })}
        </div>
      </div>
    </nav>
  )
}
