import type { PointerEvent as ReactPointerEvent, PointerEventHandler, RefObject } from 'react'

import { LOUD_DISHES, type LoudDish } from './landing-data'

export interface DraggedDishState {
  dish: LoudDish
  x: number
  y: number
  readyToDrop: boolean
}

interface EscalatorHeroProps {
  containerRef: RefObject<HTMLDivElement | null>
  dishRefs: RefObject<(HTMLDivElement | null)[]>
  pickedDish: string | null
  draggedDish: DraggedDishState | null
  onPointerDown: PointerEventHandler<HTMLDivElement>
  onPointerMove: PointerEventHandler<HTMLDivElement>
  onPointerUp: PointerEventHandler<HTMLDivElement>
  onDishPointerDown: (e: ReactPointerEvent<HTMLDivElement>, dish: LoudDish) => void
}

export function EscalatorHero({
  containerRef,
  dishRefs,
  pickedDish,
  draggedDish,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onDishPointerDown,
}: EscalatorHeroProps) {
  return (
    <section id="hero-escalator" className="relative w-full overflow-hidden pt-8 pb-6">
      {/* Hero Headline */}
      <div className="relative z-20 mx-auto mb-2 max-w-7xl px-4 text-center sm:px-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[var(--lp-primary)] bg-[var(--lp-surface-muted)] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[var(--lp-ink)] shadow-[2px_2px_0px_var(--lp-shadow-hard)]">
          🍣 Revolving Cravings Belt • 10-Min Magic
        </span>
        <h1 className="lp-display mt-3 text-4xl font-bold leading-[1.08] tracking-tight text-[var(--lp-ink)] sm:text-5xl md:text-6xl">
          Wish It. Scroll It. <span className="text-[var(--lp-primary)]">Eat in 10 Mins.</span>
        </h1>
        <p className="mx-auto mt-2.5 max-w-xl text-sm font-medium text-[var(--lp-ink-soft)] sm:text-base">
          Drag the belt forward or backward, hover to zoom, or grab a dish right off the elevator to order it.
        </p>
      </div>

      {/* Diagonal Escalator Stage */}
      <div className="relative mt-2 h-[380px] w-full overflow-hidden sm:h-[440px] md:h-[480px]">
        {/* Floating Blue Genie (Upper-Left, Conjuring the Food Belt) */}
        <div className="lp-animate-float pointer-events-none absolute top-2 left-3 z-20 w-28 select-none sm:left-10 sm:w-36 md:left-16 md:w-44">
          <svg viewBox="0 0 180 180" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-auto w-full drop-shadow-md">
            <path className="lp-animate-sparkle" d="M138 56L141 47L144 56L153 59L144 62L141 71L138 62L129 59L138 56Z" fill="#F59E0B" />
            <path className="lp-animate-sparkle" style={{ animationDelay: '0.45s' }} d="M156 96L158 90L160 96L166 98L160 100L158 106L156 100L150 98L156 96Z" fill="#10B981" />
            <path className="lp-animate-sparkle" style={{ animationDelay: '0.85s' }} d="M126 112L128 106L130 112L136 114L130 116L128 122L126 116L120 114L126 112Z" fill="#38BDF8" />
            <path d="M88 158 C 76 144, 52 138, 56 116 C 58 102, 74 98, 76 86" stroke="#1B2240" strokeWidth="3" fill="#7DD3FC" strokeLinecap="round" />
            <path d="M56 76 C 46 96, 56 124, 82 126 C 108 128, 120 104, 114 78 C 110 62, 96 54, 80 54 C 66 54, 60 64, 56 76 Z" fill="#7DD3FC" stroke="#1B2240" strokeWidth="3" />
            <path d="M62 114 C 76 124, 96 122, 108 110 L 102 126 C 88 134, 70 132, 60 124 Z" fill="#16543F" stroke="#1B2240" strokeWidth="2.5" />
            <path d="M104 74 C 118 68, 130 76, 136 86 C 138 90, 132 94, 126 92 C 118 88, 110 86, 102 88" fill="#7DD3FC" stroke="#1B2240" strokeWidth="3" strokeLinecap="round" />
            <circle cx="84" cy="42" r="20" fill="#7DD3FC" stroke="#1B2240" strokeWidth="3" />
            <path d="M64 36 C 62 20, 76 10, 92 12 C 106 14, 112 26, 106 38 C 96 32, 76 32, 64 36 Z" fill="#FFFFFF" stroke="#1B2240" strokeWidth="2.8" />
            <ellipse cx="86" cy="22" rx="4.5" ry="6.5" fill="#F59E0B" stroke="#1B2240" strokeWidth="2.2" />
            <circle cx="80" cy="39" r="3.5" fill="#FFFFFF" stroke="#1B2240" strokeWidth="1.8" />
            <circle cx="91" cy="39" r="3.5" fill="#FFFFFF" stroke="#1B2240" strokeWidth="1.8" />
            <circle cx="81" cy="39" r="1.5" fill="#1B2240" />
            <circle cx="92" cy="39" r="1.5" fill="#1B2240" />
            <path d="M76 49 C 82 54, 92 53, 96 47" stroke="#1B2240" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </div>

        {/* Bold Sweeping Diagonal Escalator Track SVG */}
        <svg viewBox="0 0 1200 460" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
          <path d="M -60 315 Q 564 297, 1260 2 L 1260 126 Q 564 421, -60 439 Z" fill="var(--lp-ribbon)" />
          <path d="M -60 315 Q 564 297, 1260 2" fill="none" stroke="var(--lp-primary)" strokeWidth="4" strokeLinecap="round" />
          <path d="M -60 439 Q 564 421, 1260 126" fill="none" stroke="var(--lp-primary)" strokeWidth="4" strokeLinecap="round" />
          <path
            d="M -60 377 Q 564 359, 1260 64"
            fill="none"
            stroke="var(--lp-accent)"
            strokeWidth="4"
            strokeLinecap="round"
            className="lp-escalator-chevrons"
            opacity="0.85"
          />
        </svg>

        {/* Interactive Draggable & Pickable Revolving Dishes Container */}
        <div
          ref={containerRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="absolute inset-0 cursor-grab select-none touch-pan-y active:cursor-grabbing"
        >
          {LOUD_DISHES.map((dish, idx) => {
            const isPicked = pickedDish === dish.name
            const isBeingDragged = draggedDish?.dish.name === dish.name
            return (
              <div
                key={dish.name}
                ref={(el) => {
                  if (dishRefs.current) dishRefs.current[idx] = el
                }}
                onPointerDown={(e) => onDishPointerDown(e, dish)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onDishPointerDown(e as unknown as ReactPointerEvent<HTMLDivElement>, dish)
                  }
                }}
                aria-label={`Drag or click ${dish.name} to pick`}
                className="group absolute flex cursor-grab flex-col items-center justify-center will-change-transform active:cursor-grabbing focus:outline-none"
                style={{ width: '126px', height: '126px' }}
              >
                <div
                  className={`flex flex-col items-center transition-all duration-200 ease-out group-hover:scale-115 group-focus-visible:scale-115 ${
                    isBeingDragged ? 'scale-90 opacity-25' : ''
                  }`}
                >
                  <div
                    className="h-24 w-24 sm:h-28 sm:w-28 md:h-32 md:w-32"
                    dangerouslySetInnerHTML={{ __html: dish.svg }}
                  />
                  <span
                    className={
                      isPicked
                        ? 'mt-0.5 whitespace-nowrap rounded-full border-2 border-[var(--lp-accent)] bg-[var(--lp-primary)] px-3 py-0.5 text-[11px] font-extrabold text-[var(--lp-primary-fg)] shadow-md'
                        : 'mt-0.5 whitespace-nowrap rounded-full border-2 border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3 py-0.5 text-[11px] font-extrabold text-[var(--lp-ink)] shadow-sm transition-colors group-hover:border-[var(--lp-primary)]'
                    }
                  >
                    {isPicked ? `✓ ${dish.name}` : dish.name}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Floating Dish Dragged Out of Elevator */}
      {draggedDish && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed top-0 left-0 z-50 flex flex-col items-center"
          style={{
            transform: `translate3d(${draggedDish.x - 64}px, ${draggedDish.y - 64}px, 0) scale(1.22) rotate(${
              draggedDish.readyToDrop ? '-4deg' : '2deg'
            })`,
          }}
        >
          <div
            className="h-28 w-28 drop-shadow-2xl sm:h-32 sm:w-32"
            dangerouslySetInnerHTML={{ __html: draggedDish.dish.svg }}
          />
          <span
            className={
              draggedDish.readyToDrop
                ? 'mt-1 whitespace-nowrap rounded-full border-2 border-[var(--lp-accent)] bg-[var(--lp-primary)] px-3.5 py-1 text-xs font-extrabold text-[var(--lp-primary-fg)] shadow-lg'
                : 'mt-1 whitespace-nowrap rounded-full border-2 border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3.5 py-1 text-xs font-extrabold text-[var(--lp-ink)] shadow-lg'
            }
          >
            {draggedDish.readyToDrop ? `Drop to add ${draggedDish.dish.name} ✓` : 'Pull out to pick...'}
          </span>
        </div>
      )}

      {/* Interactive Hint / Picked Dish Pill */}
      <div className="relative z-20 mx-auto mt-1 flex max-w-7xl items-center justify-center gap-2 px-4 text-xs font-semibold text-[var(--lp-ink-soft)]">
        {pickedDish ? (
          <a
            href="#order-section"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--lp-primary)] bg-[var(--lp-surface-muted)] px-3.5 py-1 text-[var(--lp-ink)] shadow-sm transition-colors hover:bg-[var(--lp-primary)] hover:text-[var(--lp-primary-fg)]"
          >
            <span>Picked: <strong>{pickedDish}</strong></span>
            <span>→ Order now ↓</span>
          </a>
        ) : (
          <span>↔ Drag belt to rewind · Grab &amp; pull any dish off the belt to order</span>
        )}
      </div>
    </section>
  )
}
