interface FeedMessageProps {
  title: string
  body: string
  actions: { label: string; onClick: () => void }[]
}

/** Empty and error states inside the feed. The first action is the primary one. */
export default function FeedMessage({ title, body, actions }: FeedMessageProps) {
  return (
    <div className="max-w-xl py-10 lg:py-16">
      <p className="text-balance font-display text-[30px] font-semibold leading-tight">{title}</p>
      <p className="mt-2 text-base text-warm-gray-mid">{body}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        {actions.map(({ label, onClick }, i) => (
          <button
            key={label}
            type="button"
            onClick={onClick}
            className={
              i === 0
                ? 'min-h-12 rounded-full bg-accent-ink px-6 text-[15px] font-semibold text-white transition-colors hover:bg-foreground'
                : 'min-h-12 rounded-full border border-foreground/25 px-6 text-[15px] font-semibold transition-colors hover:border-foreground'
            }
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
