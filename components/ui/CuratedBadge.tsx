import { cn } from '@/lib/utils'

export default function CuratedBadge({ className }: { className?: string }) {
  return (
    <span className={cn('rounded-full bg-background px-2.5 py-1 text-xs font-semibold leading-none text-foreground', className)}>
      Curated
    </span>
  )
}
