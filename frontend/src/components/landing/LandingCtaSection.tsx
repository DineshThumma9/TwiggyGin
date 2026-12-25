import { navigate } from '@/lib/navigation'

export function LandingCtaSection() {
  return (
    <section id="homepage-cta-section" className="relative w-full px-4 py-16 sm:py-24">
      <div className="mx-auto -mt-12 mb-8 h-12 w-0.5 border-l-2 border-dashed border-[var(--lp-border)]" />

      <div className="relative mx-auto max-w-3xl overflow-hidden rounded-[2rem] border-2 border-[var(--lp-border)] bg-[var(--lp-cta-bg)] p-8 text-center text-[var(--lp-cta-text)] shadow-[8px_8px_0px_var(--lp-cta-shadow)] sm:p-12 md:p-14">
        <div className="lp-animate-sparkle pointer-events-none absolute top-6 left-8 text-2xl opacity-80">✨</div>
        <div
          className="lp-animate-sparkle pointer-events-none absolute right-10 bottom-8 text-2xl opacity-80"
          style={{ animationDelay: '0.6s' }}
        >
          ✨
        </div>

        <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-extrabold uppercase tracking-widest text-[var(--lp-accent)]">
          🧞 Your wish is our command
        </span>

        <h2 className="lp-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl md:text-5xl">
          Ready to order for real in <span className="text-[var(--lp-accent)]">10 minutes?</span>
        </h2>

        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[var(--lp-cta-muted)] sm:text-base">
          Join Twiggy across Bangalore, Hyderabad, Chennai, and Mumbai. Zero delivery fees on your first 5 wishes, live scooty tracking, and instant one-tap checkout.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <button
            type="button"
            onClick={() => navigate('/signup')}
            className="lp-display w-full rounded-2xl border-2 border-[var(--lp-primary)] bg-[var(--lp-primary)] px-8 py-4 text-lg font-bold tracking-wide text-[var(--lp-primary-fg)] shadow-lg transition-all hover:bg-[var(--lp-primary-hover)] active:scale-95 sm:w-auto"
          >
            Sign Up Free ⚡
          </button>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="lp-display w-full rounded-2xl border-2 border-white/30 bg-white/10 px-8 py-4 text-lg font-bold tracking-wide text-white backdrop-blur-sm transition-all hover:bg-white hover:text-[#171715] active:scale-95 sm:w-auto"
          >
            Sign In
          </button>
        </div>

        <div className="mt-8 border-t border-white/15 pt-6">
          <a
            href="#hero-escalator"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--lp-cta-muted)] transition-colors hover:text-[var(--lp-accent)] sm:text-sm"
          >
            Start a New Wish ↑
          </a>
        </div>
      </div>
    </section>
  )
}
