import type { FormEvent, RefObject } from 'react'

import { QUICK_CHIPS, type ParsedOrderItem } from './landing-data'

interface GenieOrderSectionProps {
  inputRef: RefObject<HTMLTextAreaElement | null>
  cravingText: string
  parsedItems: ParsedOrderItem[]
  isWriting: boolean
  isDispatched: boolean
  isDispatching: boolean
  dispatchProgress: number
  deliveryStepLabel: string
  deliveryCountdown: string
  activeCity: string
  onCravingChange: (val: string) => void
  onSelectChip: (chip: string) => void
  onSubmit: (e: FormEvent<HTMLFormElement>) => void
}

export function GenieOrderSection({
  inputRef,
  cravingText,
  parsedItems,
  isWriting,
  isDispatched,
  isDispatching,
  dispatchProgress,
  deliveryStepLabel,
  deliveryCountdown,
  activeCity,
  onCravingChange,
  onSelectChip,
  onSubmit,
}: GenieOrderSectionProps) {
  const speechText = cravingText.trim()
    ? `"${cravingText.trim()}"`
    : '"Genie, get me 2 Masala Dosa + Filter Coffee!"'

  const notepadStatus = isDispatched
    ? 'Dispatched! ✅'
    : isWriting
      ? 'Writing... ✍️'
      : 'Listening...'

  return (
    <section
      id="order-section"
      className="relative mx-auto flex min-h-screen w-full max-w-[1440px] flex-col justify-between px-4 py-10 sm:px-8"
    >
      {/* Section Title */}
      <div className="mb-6 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--lp-primary)]/40 bg-[var(--lp-surface-muted)] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[var(--lp-primary)]">
          🧞 Genie Notes It Down ← Lazy Man Speaks
        </span>
        <h2 className="lp-display mt-2 text-3xl font-bold text-[var(--lp-ink)] sm:text-4xl">
          Don't Move a Muscle. Just Say It.
        </h2>
      </div>

      {/* MAIN HORIZONTAL FRAME */}
      <div className="grid flex-1 grid-cols-1 items-end gap-6 lg:grid-cols-12">
        {/* FAR LEFT EXTREME: GENIE NOTING IT DOWN + LIVE GENIE'S NOTEPAD CARD */}
        <div className="order-2 flex flex-col items-start justify-end lg:order-1 lg:col-span-4">
          <div className="relative mb-4 w-full max-w-sm overflow-hidden rounded-2xl border-2 border-[var(--lp-border)] bg-[var(--lp-surface)] shadow-[4px_4px_0px_var(--lp-shadow-hard)]">
            {isDispatched && (
              <div className="lp-animate-stamp lp-display absolute top-12 right-3 z-20 rounded-lg border-[3px] border-[var(--lp-emerald-border)] bg-[var(--lp-emerald-bg)] px-3 py-1 text-xs font-bold uppercase tracking-widest text-[var(--lp-emerald-text)] shadow-sm">
                DISPATCHED!
              </div>
            )}

            <div className="flex items-center justify-between bg-[var(--lp-primary)] px-4 py-2 text-[var(--lp-primary-fg)]">
              <span className="lp-display flex items-center gap-1.5 text-sm font-bold tracking-wide">
                <span>📝</span> Genie's Notepad
              </span>
              <span className="text-[11px] font-bold text-[var(--lp-accent)]">{notepadStatus}</span>
            </div>

            <div className="lp-notepad-paper lp-hand min-h-[116px] px-5 py-3 text-xl text-[var(--lp-ink)]">
              {parsedItems.map((item, idx) => (
                <div key={`${item.name}-${idx}`} className="flex items-center justify-between">
                  <span>
                    {isDispatched ? '✅' : '•'} {item.qty}x {item.name}
                  </span>
                  <span className="text-lg text-[var(--lp-ink-soft)]">₹{item.total}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lp-animate-float relative w-full max-w-[270px]">
            <svg viewBox="0 0 210 230" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-auto w-full drop-shadow-md">
              <g transform="translate(210, 0) scale(-1, 1)">
                <g opacity={isWriting || isDispatched ? 1 : 0.45}>
                  <path className="lp-animate-sparkle" d="M28 84L31 75L34 84L43 87L34 90L31 99L28 90L19 87L28 84Z" fill="#F59E0B" />
                  <path className="lp-animate-sparkle" style={{ animationDelay: '0.4s' }} d="M18 130L20 124L22 130L28 132L22 134L20 140L18 134L12 132L18 130Z" fill="#38BDF8" />
                  <path className="lp-animate-sparkle" style={{ animationDelay: '0.8s' }} d="M174 42L177 34L180 42L188 45L180 48L177 56L174 48L166 45L174 42Z" fill="#10B981" />
                </g>

                <g transform="translate(86, 186)">
                  <ellipse cx="42" cy="30" rx="34" ry="6" fill="#1B2240" opacity="0.14" />
                  <path d="M16 22C16 14 28 10 42 10C56 10 66 15 68 22C68 26 56 28 42 28C28 28 16 26 16 22Z" fill="#F59E0B" stroke="#1B2240" strokeWidth="2.6" />
                  <path d="M16 20L2 14L14 24Z" fill="#F59E0B" stroke="#1B2240" strokeWidth="2.6" strokeLinejoin="round" />
                  <path d="M66 18C74 12 78 18 72 24" stroke="#1B2240" strokeWidth="2.6" strokeLinecap="round" />
                  <ellipse cx="42" cy="10" rx="9" ry="3" fill="#FDE68A" stroke="#1B2240" strokeWidth="2" />
                  <circle cx="42" cy="6" r="3.2" fill="#F59E0B" stroke="#1B2240" strokeWidth="2" />
                </g>

                <path d="M100 194 C 104 172, 138 166, 138 142 C 138 124, 114 120, 112 104" stroke="#1B2240" strokeWidth="3.2" fill="#7DD3FC" strokeLinecap="round" />
                <path d="M98 92 C 90 112, 98 142, 124 146 C 154 150, 170 124, 166 96 C 162 76, 146 68, 128 68 C 112 68, 102 78, 98 92 Z" fill="#7DD3FC" stroke="#1B2240" strokeWidth="3.2" />
                <path d="M142 72 C 156 78, 166 92, 162 112 L 144 114 C 148 98, 146 84, 142 72 Z" fill="#16543F" stroke="#1B2240" strokeWidth="2.5" />
                <circle cx="126" cy="54" r="24" fill="#7DD3FC" stroke="#1B2240" strokeWidth="3.2" />
                <path d="M102 46 C 100 28, 114 16, 132 18 C 150 20, 158 34, 152 48 C 140 42, 116 42, 102 46 Z" fill="#FFFFFF" stroke="#1B2240" strokeWidth="3" />
                <path d="M132 18 C 144 14, 154 22, 154 32" stroke="#16543F" strokeWidth="5" strokeLinecap="round" />
                <ellipse cx="120" cy="29" rx="5.5" ry="7.5" fill="#F59E0B" stroke="#1B2240" strokeWidth="2.5" />
                <circle cx="116" cy="50" r="4.8" fill="#FFFFFF" stroke="#1B2240" strokeWidth="2" />
                <circle cx="128" cy="50" r="4.8" fill="#FFFFFF" stroke="#1B2240" strokeWidth="2" />
                <circle cx="114.5" cy="50" r="1.9" fill="#1B2240" />
                <circle cx="126.5" cy="50" r="1.9" fill="#1B2240" />
                <path d="M112 62 C 118 68, 130 67, 136 60" stroke="#1B2240" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M112 73 C 109 78, 104 79, 102 75" stroke="#1B2240" strokeWidth="2.5" strokeLinecap="round" />

                <g transform="translate(46, 86)">
                  <rect x="0" y="18" width="38" height="44" rx="4" transform="rotate(-14 0 18)" fill="#1B2240" stroke="#1B2240" strokeWidth="2" />
                  <rect x="4" y="20" width="31" height="37" rx="2" transform="rotate(-14 4 20)" fill="#FFFFFF" />
                  <line x1="10" y1="29" x2="28" y2="24" stroke="#94A3B8" strokeWidth="2.2" strokeLinecap="round" />
                  <line x1="12" y1="37" x2="30" y2="32" stroke="#94A3B8" strokeWidth="2.2" strokeLinecap="round" />
                  <line x1="14" y1="45" x2="26" y2="41" stroke="#94A3B8" strokeWidth="2.2" strokeLinecap="round" />
                  <g className={isWriting ? 'lp-pen-writing' : undefined}>
                    <rect x="24" y="-4" width="9" height="32" rx="3" transform="rotate(24 24 -4)" fill="#F59E0B" stroke="#1B2240" strokeWidth="2.4" />
                    <polygon points="12,24 17,26 11,31" fill="#1B2240" />
                  </g>
                </g>
              </g>
            </svg>
          </div>
        </div>

        {/* CENTER COLUMN: DISPATCH STATUS BANNER + INTERACTIVE INPUT BAR */}
        <div className="order-3 flex flex-col items-center justify-end gap-5 lg:order-2 lg:col-span-4">
          {isDispatched && (
            <div className="w-full rounded-2xl border-2 border-[var(--lp-emerald-border)] bg-[var(--lp-emerald-bg)] p-4 text-center shadow-sm">
              <div className="lp-display inline-flex items-center gap-1.5 text-base font-bold text-[var(--lp-emerald-text)]">
                <span>✨</span> Order Dispatched from <span>{activeCity}</span>!
              </div>
              <p className="mt-1 text-xs font-semibold text-[var(--lp-emerald-text)]">
                Your payment receipt is printing below — scroll down ↓
              </p>
            </div>
          )}

          {(isDispatching || isDispatched) && (
            <div className="w-full rounded-2xl border-2 border-[var(--lp-border)] bg-[var(--lp-surface)] p-4 shadow-md">
              <div className="mb-2 flex items-center justify-between text-xs font-bold">
                <span className="text-[var(--lp-ink)]">{deliveryStepLabel}</span>
                <span className="rounded-full bg-[var(--lp-accent)]/20 px-2.5 py-0.5 font-mono text-[var(--lp-ink)]">
                  {deliveryCountdown}
                </span>
              </div>
              <div className="relative h-3 w-full overflow-hidden rounded-full border border-[var(--lp-border-soft)] bg-[var(--lp-bg)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[var(--lp-primary)] via-[var(--lp-sky)] to-[var(--lp-accent)] transition-all duration-100"
                  style={{ width: `${dispatchProgress}%` }}
                />
              </div>
              <div className="mt-1.5 flex justify-between text-[11px] font-semibold text-[var(--lp-ink-soft)]">
                <span>{activeCity} Kitchen</span>
                <span>🛵 → Armchair</span>
              </div>
            </div>
          )}

          {/* Interactive Craving Input Bar */}
          <div className="w-full rounded-3xl border-2 border-[var(--lp-border)] bg-[var(--lp-surface)] p-5 shadow-[5px_5px_0px_var(--lp-shadow-hard)]">
            <form onSubmit={onSubmit} className="space-y-3">
              <label htmlFor="craving-input" className="block text-xs font-extrabold uppercase tracking-wider text-[var(--lp-ink-soft)]">
                Tell the Genie what you're craving...
              </label>
              <textarea
                ref={inputRef}
                id="craving-input"
                rows={2}
                value={cravingText}
                onChange={(e) => onCravingChange(e.target.value)}
                placeholder="e.g., 2 Masala Dosa + Filter Coffee"
                className="w-full resize-none rounded-2xl border-2 border-[var(--lp-border-soft)] bg-[var(--lp-bg)] px-3.5 py-2.5 text-sm text-[var(--lp-ink)] placeholder:text-[var(--lp-ink-faint)] transition-colors focus:border-[var(--lp-primary)] focus:outline-none sm:text-base"
              />

              <div className="flex flex-wrap gap-1.5">
                {QUICK_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => onSelectChip(chip)}
                    className="rounded-full border border-[var(--lp-border-soft)] bg-[var(--lp-surface-elevated)] px-2.5 py-1 text-[11px] font-bold text-[var(--lp-ink)] transition-colors hover:border-[var(--lp-primary)] hover:bg-[var(--lp-surface-muted)]"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={isDispatching}
                className="lp-display flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[var(--lp-primary)] bg-[var(--lp-primary)] px-5 py-3 text-base font-bold tracking-wide text-[var(--lp-primary-fg)] shadow-[3px_3px_0px_var(--lp-accent)] transition-all hover:bg-[var(--lp-primary-hover)] active:translate-y-0.5 active:shadow-none disabled:cursor-not-allowed disabled:opacity-60 sm:text-lg"
              >
                <span>Dispatch Order</span>
                <span>⚡</span>
              </button>
            </form>
          </div>
        </div>

        {/* FAR RIGHT EXTREME: LAZY MAN IN YELLOW ARMCHAIR + SPEECH BUBBLE */}
        <div className="order-1 flex flex-col items-end justify-end lg:order-3 lg:col-span-4">
          <div className="lp-speech-bubble-right relative mb-5 w-full max-w-sm rounded-3xl border-2 border-[var(--lp-border)] bg-[var(--lp-surface)] px-5 py-4 shadow-[4px_4px_0px_var(--lp-shadow-hard)]">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--lp-primary)]">
                Lazy Man says:
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--lp-ink-soft)]">
                <span className="size-2 animate-pulse rounded-full bg-emerald-500" /> Speaking
              </span>
            </div>
            <p className="lp-display min-h-[30px] text-lg leading-snug text-[var(--lp-ink)] sm:text-xl">
              {speechText}
            </p>
          </div>

          <div className="w-full max-w-[320px]">
            <svg viewBox="0 0 360 300" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-auto w-full drop-shadow-sm">
              <ellipse cx="185" cy="284" rx="135" ry="12" fill="#1B2240" opacity="0.1" />
              <rect x="96" y="254" width="16" height="26" rx="4" fill="#D97706" stroke="#1B2240" strokeWidth="2.5" />
              <rect x="206" y="254" width="16" height="26" rx="4" fill="#D97706" stroke="#1B2240" strokeWidth="2.5" />
              <rect x="264" y="254" width="16" height="26" rx="4" fill="#D97706" stroke="#1B2240" strokeWidth="2.5" />
              <path d="M120 120 C 120 72, 272 72, 272 120 L 278 240 L 110 240 Z" fill="#FBBF24" stroke="#1B2240" strokeWidth="3" />
              <rect x="138" y="114" width="114" height="72" rx="12" fill="#F1F5F9" stroke="#1B2240" strokeWidth="2" />
              <path d="M174 86 L 146 38 C 142 30, 152 24, 160 30 L 194 56" fill="#64748B" stroke="#1B2240" strokeWidth="3" strokeLinejoin="round" />
              <path d="M226 86 L 258 46 C 264 38, 254 30, 244 36 L 212 58" fill="#64748B" stroke="#1B2240" strokeWidth="3" strokeLinejoin="round" />
              <circle cx="206" cy="54" r="22" fill="#FDBA74" stroke="#1B2240" strokeWidth="3" />
              <path d="M192 36 C 202 22, 224 26, 228 42 C 228 52, 222 58, 218 58 C 218 46, 206 40, 192 36 Z" fill="#581C47" stroke="#1B2240" strokeWidth="2.5" />
              <path d="M184 54 C 182 72, 198 80, 212 72 C 216 68, 214 60, 206 60 C 198 60, 192 56, 184 54 Z" fill="#581C47" stroke="#1B2240" strokeWidth="2.5" />
              <path d="M196 48 Q 200 52 204 48" stroke="#1B2240" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M210 46 Q 214 50 218 46" stroke="#1B2240" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M176 76 C 170 104, 152 134, 154 162 L 222 174 C 232 142, 232 104, 224 78 Z" fill="#64748B" stroke="#1B2240" strokeWidth="3" />
              <path d="M174 114 C 186 106, 208 116, 214 134 C 200 144, 178 136, 174 114 Z" fill="#E11D48" opacity="0.75" />
              <path d="M76 176 C 76 138, 128 138, 128 176 L 128 258 L 76 258 Z" fill="#F59E0B" stroke="#1B2240" strokeWidth="3" />
              <path d="M154 160 C 134 188, 92 224, 68 252 L 96 270 C 126 244, 168 206, 196 172 Z" fill="#701A45" stroke="#1B2240" strokeWidth="3" strokeLinejoin="round" />
              <path d="M68 252 L 42 236 C 36 238, 38 248, 48 258 L 74 272 Z" fill="#E11D48" stroke="#1B2240" strokeWidth="2.5" />
              <path d="M84 262 L 74 288 C 78 294, 92 292, 98 280 L 102 266 Z" fill="#E11D48" stroke="#1B2240" strokeWidth="2.5" />
              <rect x="116" y="198" width="168" height="60" rx="14" fill="#FBBF24" stroke="#1B2240" strokeWidth="3" />
              <path d="M214 176 C 214 138, 294 138, 294 176 L 294 258 L 214 258 Z" fill="#F59E0B" stroke="#1B2240" strokeWidth="3" />
              <path d="M236 144 C 254 140, 276 144, 286 164 L 296 238 C 276 252, 256 250, 246 240 L 246 166 Z" fill="#E11D48" stroke="#1B2240" strokeWidth="2.5" />
              <path d="M248 164 L 288 184 M248 188 L 292 210 M248 214 L 294 234" stroke="#FFE4E6" strokeWidth="2" />
              <path d="M276 154 L 248 186 M288 176 L 248 218 M292 204 L 260 242" stroke="#FFE4E6" strokeWidth="2" />
            </svg>
          </div>
        </div>
      </div>
    </section>
  )
}
