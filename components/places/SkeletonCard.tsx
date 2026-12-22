import { cn } from '@/lib/utils'

export default function SkeletonCard({ wide = false }: { wide?: boolean }) {
  return (
    <div aria-hidden="true" className={cn('animate-pulse', wide && 'col-span-2 md:col-span-1')}>
      <div className={cn('rounded-2xl bg-border', wide ? 'aspect-[4/3] md:aspect-[4/5]' : 'aspect-[4/5]')} />
      <div className="mt-3 h-5 w-3/4 rounded bg-border" />
      <div className="mt-2 h-3.5 w-1/2 rounded bg-border" />
    </div>
  )
}
