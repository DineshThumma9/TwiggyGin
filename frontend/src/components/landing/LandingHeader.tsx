import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { navigate } from '@/lib/navigation'

interface LandingHeaderProps {
  activeCity: string
}

export function LandingHeader({ activeCity }: LandingHeaderProps) {
  return (
    <header className="sticky top-0 z-40 bg-[var(--lp-bg)]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-2.5 text-left"
          title="Open Twiggy App"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-[var(--lp-primary)] text-base font-semibold text-[var(--lp-primary-fg)] shadow-sm">
            t
          </span>
          <span className="lp-display text-xl font-bold tracking-tight text-[var(--lp-ink)]">
            twiggy
          </span>
        </button>

        <div className="flex items-center gap-2.5 sm:gap-4 text-sm font-medium">
          <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[var(--lp-border-soft)] bg-[var(--lp-surface-muted)] px-3 py-1 text-xs font-semibold text-[var(--lp-ink)]">
            <span className="size-2 animate-pulse rounded-full bg-[var(--lp-sky)]" />
            Active City: <span>{activeCity}</span>
          </span>

          <ThemeToggle className="size-9 border border-[var(--lp-border-soft)] bg-[var(--lp-surface)] text-[var(--lp-ink)] hover:bg-[var(--lp-surface-muted)]" />

          <button
            type="button"
            onClick={() => navigate('/')}
            className="hidden sm:inline-flex rounded-full border border-[var(--lp-border-soft)] bg-[var(--lp-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--lp-ink)] transition-colors hover:border-[var(--lp-primary)]"
          >
            Open App
          </button>

          <a
            href="#order-section"
            className="rounded-full bg-[var(--lp-primary)] px-4 py-2 text-xs font-semibold text-[var(--lp-primary-fg)] shadow-sm transition-colors hover:bg-[var(--lp-primary-hover)] sm:text-sm"
          >
            Order in 10m
          </a>
        </div>
      </div>
    </header>
  )
}
