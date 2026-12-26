'use client'

import { cn } from '@/lib/utils'

interface FilterPillProps {
  label: string
  active: boolean
  onClick: () => void
  className?: string
}

export default function FilterPill({ label, active, onClick, className }: FilterPillProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'min-h-11 whitespace-nowrap rounded-full border px-4 text-sm transition-colors lg:min-h-[34px] lg:px-3.5 lg:text-[13px]',
        active
          ? 'border-accent bg-accent/10 font-semibold text-accent-ink'
          : 'border-border bg-white text-foreground hover:border-foreground/40',
        className
      )}
    >
      {label}
    </button>
  )
}
