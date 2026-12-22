'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Compass, Heart, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'

const tabs = [
  { href: '/', label: 'Discover', Icon: Compass },
  { href: '/saved', label: 'Saved', Icon: Heart },
  { href: '/submit', label: 'Submit', Icon: Plus },
]

export default function BottomNav() {
  const pathname = usePathname()

  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white pb-safe lg:hidden">
      <div className="mx-auto flex h-[60px] max-w-md">
        {tabs.map(({ href, label, Icon }) => {
          const isActive = pathname === href
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'flex flex-1 flex-col items-center justify-center gap-1 text-xs transition-colors focus-visible:-outline-offset-4',
                isActive ? 'font-semibold text-accent-ink' : 'text-warm-gray-mid'
              )}
            >
              <Icon className="h-5 w-5" strokeWidth={isActive ? 2.25 : 1.75} aria-hidden="true" />
              {label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
