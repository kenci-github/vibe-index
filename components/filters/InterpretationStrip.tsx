interface InterpretationStripProps {
  query: string
  interpretedAs: string | null
  resultCount: number
  isSearching: boolean
  failed: boolean
  onClear: () => void
}

export default function InterpretationStrip({ query, interpretedAs, resultCount, isSearching, failed, onClear }: InterpretationStripProps) {
  return (
    <div aria-live="polite" className="flex items-end justify-between gap-6 pb-5 pt-4 lg:pb-7 lg:pt-9">
      <div className="min-w-0">
        <h2 className="break-words font-display text-[32px] font-medium italic leading-[1.1] tracking-[-0.015em] lg:text-[46px]">
          “{query}”
        </h2>
        <p className="mt-2.5 text-[15px] text-warm-gray-mid">
          <span aria-hidden="true" className="mr-1.5 text-accent">✦</span>
          {isSearching ? (
            'Finding your vibe…'
          ) : failed ? (
            'No results loaded'
          ) : (
            <>
              <span className="font-semibold text-foreground">{resultCount} {resultCount === 1 ? 'place' : 'places'}</span>
              {interpretedAs && <> for {interpretedAs.toLowerCase()}</>}
            </>
          )}
        </p>
      </div>
      <button
        type="button"
        onClick={onClear}
        className="min-h-11 shrink-0 text-[15px] font-medium text-accent-ink underline underline-offset-4 hover:text-foreground"
      >
        Clear
      </button>
    </div>
  )
}
