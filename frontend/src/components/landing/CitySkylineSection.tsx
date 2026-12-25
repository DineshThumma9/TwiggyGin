import type { RefObject } from 'react'

import { CITIES_DATA } from './landing-data'

interface CitySkylineSectionProps {
  pinSectionRef: RefObject<HTMLElement | null>
  trackRef: RefObject<HTMLDivElement | null>
  cardRefs: RefObject<(HTMLDivElement | null)[]>
  progressBarRef: RefObject<HTMLDivElement | null>
  scrollHintRef: RefObject<HTMLParagraphElement | null>
  activeCityIndex: number
}

export function CitySkylineSection({
  pinSectionRef,
  trackRef,
  cardRefs,
  progressBarRef,
  scrollHintRef,
  activeCityIndex,
}: CitySkylineSectionProps) {
  const activeCity = CITIES_DATA[activeCityIndex] ?? CITIES_DATA[0]

  return (
    <section
      ref={pinSectionRef}
      id="cities-pin-wrapper"
      className="relative h-[calc(100vh-4rem)] w-full overflow-hidden border-y border-[var(--lp-border-soft)] bg-gradient-to-b from-[var(--lp-bg)] via-[var(--lp-surface-muted)]/40 to-[var(--lp-bg)]"
    >
      <div className="flex h-full w-full flex-col justify-between py-6 sm:py-10">
        {/* Top City Spotlight Header & Breadcrumbs */}
        <div className="z-20 mx-auto max-w-5xl px-4 text-center">
          <div className="mb-3 flex items-center justify-center gap-3 text-xs font-extrabold uppercase tracking-wider sm:gap-5 sm:text-sm">
            {CITIES_DATA.map((city, idx) => (
              <span key={city.name} className="inline-flex items-center gap-3 sm:gap-5">
                <span
                  className={
                    idx === activeCityIndex
                      ? 'scale-110 text-[var(--lp-ink)] transition-all'
                      : 'text-[var(--lp-ink-faint)] transition-all'
                  }
                >
                  {city.name}
                </span>
                {idx < CITIES_DATA.length - 1 && <span className="text-[var(--lp-ink-faint)]">•</span>}
              </span>
            ))}
          </div>

          <h2 className="lp-display text-3xl font-bold tracking-tight text-[var(--lp-ink)] sm:text-5xl">
            {activeCity.name}
          </h2>
          <p className="mt-1 text-xs font-semibold text-[var(--lp-primary)] sm:text-sm">
            {activeCity.sub}
          </p>
        </div>

        {/* Convex Horizontal Rotating City Silhouettes Stage */}
        <div className="relative my-2 flex w-full flex-1 items-center overflow-hidden">
          <svg
            viewBox="0 0 1200 260"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-40"
          >
            <path
              d="M 0 235 Q 600 175, 1200 235"
              fill="none"
              stroke="var(--lp-primary)"
              strokeWidth="2.5"
              strokeDasharray="8 8"
            />
          </svg>

          <div ref={trackRef} className="flex items-center will-change-transform">
            {CITIES_DATA.map((city, idx) => (
              <div
                key={city.name}
                ref={(el) => {
                  if (cardRefs.current) cardRefs.current[idx] = el
                }}
                className="flex flex-shrink-0 flex-col items-center justify-center px-6 transition-colors duration-200 will-change-transform"
                style={{ width: '440px' }}
              >
                <div
                  className="h-[145px] w-full text-[var(--lp-ink)] sm:h-[175px]"
                  dangerouslySetInnerHTML={{ __html: city.svg }}
                />
                <span className="lp-display mt-2 text-lg font-bold tracking-wide text-[var(--lp-ink)]">
                  {city.name}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Horizontal Scroll Progress Bar & Hint */}
        <div className="z-20 mx-auto w-full max-w-md px-6">
          <div className="h-2.5 w-full overflow-hidden rounded-full border border-[var(--lp-border-soft)] bg-[var(--lp-surface-muted)]">
            <div
              ref={progressBarRef}
              className="h-full rounded-full bg-gradient-to-r from-[var(--lp-primary)] via-[var(--lp-sky)] to-[var(--lp-accent)]"
              style={{ width: '0%' }}
            />
          </div>
          <p ref={scrollHintRef} className="mt-2 text-center text-xs font-bold text-[var(--lp-ink-soft)]">
            Keep scrolling to explore all cities →
          </p>
        </div>
      </div>
    </section>
  )
}
