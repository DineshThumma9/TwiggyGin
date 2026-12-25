import type { RefObject } from 'react'

import type { ParsedOrderItem } from './landing-data'

interface ReceiptSectionProps {
  sectionRef: RefObject<HTMLElement | null>
  isPrinted: boolean
  isDispatched: boolean
  orderId: string
  activeCity: string
  timestamp: string
  items: ParsedOrderItem[]
  subtotal: number
  gst: number
  total: number
  onCopyReceipt: () => void
  onEditOrder: () => void
}

export function ReceiptSection({
  sectionRef,
  isPrinted,
  isDispatched,
  orderId,
  activeCity,
  timestamp,
  items,
  subtotal,
  gst,
  total,
  onCopyReceipt,
  onEditOrder,
}: ReceiptSectionProps) {
  return (
    <section
      ref={sectionRef}
      id="inline-receipt-section"
      className="relative w-full border-t border-[var(--lp-border-soft)] bg-gradient-to-b from-[var(--lp-bg)] via-[var(--lp-surface-muted)]/35 to-[var(--lp-bg)] px-4 py-16 sm:py-24"
    >
      <div className="mx-auto flex max-w-md flex-col items-center">
        <div className="mb-6 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[var(--lp-border)] bg-[var(--lp-surface)] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[var(--lp-ink)] shadow-sm">
            🧾 Instant Thermal Receipt
          </span>
          <p className="mt-2 text-xs font-medium text-[var(--lp-ink-soft)] sm:text-sm">
            Auto-printed as you scroll — zero clicks needed.
          </p>
        </div>

        {/* Sleek Receipt Printer Slot */}
        <div className="relative z-20 flex h-6 w-full max-w-[390px] items-center justify-center rounded-full border border-[var(--lp-border)] bg-[var(--lp-slot-bg)] px-4 shadow-lg">
          <div className="h-1.5 w-full rounded-full border-b border-white/15 bg-black/50" />
        </div>

        {/* Unrolling Thermal Paper Receipt */}
        <div className="relative z-10 -mt-2 w-full max-w-[356px] overflow-hidden pt-2 pb-6">
          <div
            className={`lp-receipt-notched lp-receipt-paper-unroll border-x border-[var(--lp-border-soft)] px-6 py-7 text-[var(--lp-ink)] shadow-2xl ${
              isPrinted ? 'is-printed' : ''
            }`}
          >
            <div className="border-b-2 border-[var(--lp-border)] pb-4 text-center">
              <div className="mb-1 flex items-center justify-center gap-2">
                <span className="lp-display text-lg font-bold text-[var(--lp-primary)]">
                  twiggy
                </span>
              </div>
              <h3 className="lp-display text-3xl font-bold uppercase tracking-widest text-[var(--lp-ink)]">
                RECEIPT
              </h3>
              <div
                className={
                  isDispatched
                    ? 'mt-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--lp-emerald-border)] bg-[var(--lp-emerald-bg)] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[var(--lp-emerald-text)]'
                    : 'mt-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--lp-accent)] bg-[var(--lp-accent)]/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[var(--lp-ink)]'
                }
              >
                {isDispatched ? '✓ PAID & DISPATCHED • 10 MIN EXPRESS' : '⚡ LIVE ORDER PREVIEW • 10 MIN EXPRESS'}
              </div>
              <div className="mt-3 flex justify-between font-mono text-xs text-[var(--lp-ink-soft)]">
                <span>{orderId}</span>
                <span>{activeCity.toUpperCase()}</span>
              </div>
              <div className="mt-1 flex justify-between font-mono text-[11px] text-[var(--lp-ink-faint)]">
                <span>Today, {timestamp}</span>
                <span>UPI / Instant Pay •••• 4012</span>
              </div>
            </div>

            <div className="space-y-2.5 border-b-2 border-dashed border-[var(--lp-border-soft)] py-4 text-sm">
              {items.map((item, idx) => (
                <div key={`${item.name}-${idx}`} className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-bold text-[var(--lp-ink)]">{item.qty}x</span>{' '}
                    <span className="text-[var(--lp-ink)]">{item.name}</span>
                  </div>
                  <span className="whitespace-nowrap font-mono font-semibold text-[var(--lp-ink)]">
                    ₹{item.total}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 border-b-2 border-[var(--lp-border)] py-4 text-sm">
              <div className="flex justify-between text-[var(--lp-ink-soft)]">
                <span>Subtotal</span>
                <span className="font-mono font-semibold">₹{subtotal}</span>
              </div>
              <div className="flex justify-between text-[var(--lp-ink-soft)]">
                <span>GST (5%)</span>
                <span className="font-mono font-semibold">₹{gst}</span>
              </div>
              <div className="flex justify-between font-semibold text-[var(--lp-emerald-text)]">
                <span>10-Min Express Delivery</span>
                <span className="font-mono">₹0 (FREE)</span>
              </div>
              <div className="flex justify-between pt-2 text-lg font-extrabold text-[var(--lp-ink)]">
                <span>TOTAL PAID</span>
                <span className="font-mono">₹{total}</span>
              </div>
            </div>

            {/* Crisp Vertical Barcode SVG */}
            <div className="flex flex-col items-center pt-5 pb-2">
              <svg viewBox="0 0 220 44" className="h-11 w-full max-w-[220px]" fill="var(--lp-ink)">
                <rect x="4" y="0" width="4" height="44" />
                <rect x="12" y="0" width="2" height="44" />
                <rect x="18" y="0" width="6" height="44" />
                <rect x="28" y="0" width="3" height="44" />
                <rect x="36" y="0" width="7" height="44" />
                <rect x="47" y="0" width="2" height="44" />
                <rect x="53" y="0" width="4" height="44" />
                <rect x="62" y="0" width="6" height="44" />
                <rect x="72" y="0" width="2" height="44" />
                <rect x="78" y="0" width="5" height="44" />
                <rect x="88" y="0" width="3" height="44" />
                <rect x="95" y="0" width="7" height="44" />
                <rect x="106" y="0" width="2" height="44" />
                <rect x="112" y="0" width="4" height="44" />
                <rect x="120" y="0" width="6" height="44" />
                <rect x="130" y="0" width="2" height="44" />
                <rect x="136" y="0" width="5" height="44" />
                <rect x="146" y="0" width="3" height="44" />
                <rect x="154" y="0" width="6" height="44" />
                <rect x="164" y="0" width="2" height="44" />
                <rect x="170" y="0" width="4" height="44" />
                <rect x="179" y="0" width="7" height="44" />
                <rect x="190" y="0" width="2" height="44" />
                <rect x="196" y="0" width="5" height="44" />
                <rect x="206" y="0" width="3" height="44" />
                <rect x="212" y="0" width="4" height="44" />
              </svg>
              <span className="mt-1 font-mono text-[10px] tracking-widest text-[var(--lp-ink-faint)]">
                TWIGGY • STAY LAZY
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onCopyReceipt}
                className="rounded-xl border-2 border-[var(--lp-primary)] bg-[var(--lp-surface-muted)] px-3 py-2 text-xs font-bold text-[var(--lp-ink)] transition-colors hover:bg-[var(--lp-primary)] hover:text-[var(--lp-primary-fg)]"
              >
                📋 Copy Receipt
              </button>
              <button
                type="button"
                onClick={onEditOrder}
                className="rounded-xl border-2 border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3 py-2 text-xs font-bold text-[var(--lp-ink)] transition-colors hover:border-[var(--lp-primary)]"
              >
                ✏️ Edit Order
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
