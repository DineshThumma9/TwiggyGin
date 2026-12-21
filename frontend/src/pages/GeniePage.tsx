import {
  ArrowRight,
  Clock,
  MapPin,
  MessageSquareText,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react'

import { RobotAvatar } from '@/components/genie/RobotAvatar'
import { GenieChat } from '@/components/genie/GenieChat'
import { formatRupees } from '@/data/demo-catalog'
import {
  cartCount,
  cartSubtotal,
  useCartStore,
} from '@/stores/cart-store'
import { dietOptions, useProfileStore } from '@/stores/profile-store'
import { useGenieStore } from '@/stores/genie-store'
import { useUiStore } from '@/stores/ui-store'

const safetySteps = [
  { title: 'Search open kitchens', detail: 'Only open restaurants in your city.' },
  { title: 'Check every dish rule', detail: 'Diet, allergens, spice, budget and ETA.' },
  { title: 'Preview the basket', detail: 'Holds a confirmation before ordering.' },
  { title: 'Place order on your yes', detail: 'Never places an order without you.' },
]

const followUpPrompts = [
  'Order me something spicy and vegetarian under ₹300 — no peanuts.',
  'Something sweet under ₹200',
  'Quick veg noodles under 30 min',
]

const statusCopy: Record<string, string> = {
  PLACED: 'Order placed',
  ACCEPTED: 'Accepted by kitchen',
  PREPARING: 'Preparing now',
  OUT_FOR_DELIVERY: 'On the way',
}

export function GeniePage() {
  const resetChat = useGenieStore((state) => state.resetChat)
  const messages = useGenieStore((state) => state.messages)
  const sendPrompt = useGenieStore((state) => state.sendPrompt)
  const isThinking = useGenieStore((state) => state.isThinking)
  const setActivePage = useUiStore((state) => state.setActivePage)

  const diet = useProfileStore((state) => state.diet)
  const allergens = useProfileStore((state) => state.allergens)
  const budget = useProfileStore((state) => state.defaultBudget)
  const locality = useProfileStore((state) => state.locality)
  const city = useProfileStore((state) => state.city)

  const lines = useCartStore((state) => state.lines)
  const orders = useCartStore((state) => state.orders)
  const items = cartCount(lines)
  const total = cartSubtotal(lines)
  const activeOrder = orders.find(
    (order) => order.status !== 'CANCELLED' && order.status !== 'DELIVERED',
  )

  const dietLabel = dietOptions.find((option) => option.id === diet)?.label ?? diet
  const allergenLabels = allergens.map((item) => item.replace('_', ' '))

  return (
    <div className="h-full overflow-hidden p-3 sm:p-6 lg:p-8">
      <div className="mx-auto flex h-full max-w-[1280px] gap-5">
        <section className="rise-in flex min-w-0 flex-1 flex-col overflow-hidden rounded-[28px] border border-line bg-card shadow-[0_24px_60px_-44px_rgba(22,84,63,0.5)] sm:rounded-[30px]">
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-mist ring-1 ring-mist-deep">
                <RobotAvatar size={31} />
              </span>
              <div className="min-w-0">
                <h1 className="font-display text-[20px] leading-tight font-bold tracking-[-0.025em] text-ink">
                  Genie
                </h1>
                <p className="flex items-center gap-1.5 truncate text-[11px] font-medium text-ink-soft">
                  <span className="size-1.5 shrink-0 rounded-full bg-online" />
                  <span className="truncate">
                    Ordering agent · 8 MCP tools connected · {locality}
                  </span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={resetChat}
              disabled={messages.length === 0}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-line bg-card px-3.5 text-xs font-semibold text-pine transition hover:bg-mist disabled:cursor-default disabled:opacity-45"
            >
              <RotateCcw size={13} />
              New chat
            </button>
          </div>
          <div className="min-h-0 flex-1">
            <GenieChat variant="page" />
          </div>
        </section>

        <aside className="hidden w-[304px] shrink-0 flex-col gap-4 overflow-y-auto pb-1 app-scrollbar xl:flex">
          <div
            className="rise-in rounded-[26px] border border-line bg-card p-5"
            style={{ animationDelay: '60ms' }}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-[17px] font-bold tracking-[-0.02em] text-ink">
                Ordering rules
              </h2>
              <button
                type="button"
                onClick={() => setActivePage('profile')}
                className="text-[11px] font-semibold text-pine transition hover:underline"
              >
                Edit
              </button>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-ink-soft">
              Genie reads these preferences before every search.
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              <span className="rounded-full bg-mist px-2.5 py-1 text-[11px] font-semibold text-pine">
                {dietLabel}
              </span>
              {allergenLabels.length > 0 ? (
                allergenLabels.map((label) => (
                  <span
                    key={label}
                    className="rounded-full bg-warn-soft px-2.5 py-1 text-[11px] font-semibold text-warn"
                  >
                    No {label}
                  </span>
                ))
              ) : (
                <span className="rounded-full bg-paper px-2.5 py-1 text-[11px] font-semibold text-ink-soft">
                  No allergen filters
                </span>
              )}
              <span className="rounded-full bg-paper px-2.5 py-1 text-[11px] font-semibold text-ink-soft">
                Under {formatRupees(budget)}
              </span>
            </div>
            <p className="mt-3.5 flex items-center gap-1.5 text-[11px] text-ink-soft">
              <MapPin size={12} className="text-pine" />
              {locality}, {city}
            </p>
          </div>

          {items > 0 ? (
            <div
              className="rise-in rounded-[26px] border border-line bg-card p-5"
              style={{ animationDelay: '110ms' }}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-1.5 font-display text-[17px] font-bold tracking-[-0.02em] text-ink">
                  <ShoppingBag size={15} className="text-pine" />
                  Live basket
                </h2>
                <span className="rounded-full bg-mist px-2 py-0.5 text-[10px] font-semibold text-pine">
                  {items} {items === 1 ? 'item' : 'items'}
                </span>
              </div>
              <p className="mt-2 truncate text-xs font-semibold text-ink-soft">
                {lines[0]?.restaurantName}
              </p>
              <div className="mt-3 space-y-1.5">
                {lines.slice(0, 3).map((line) => (
                  <div key={line.dishId} className="flex justify-between gap-2 text-[11px]">
                    <span className="truncate text-ink-soft">
                      {line.quantity} × {line.name}
                    </span>
                    <span className="shrink-0 font-medium text-ink tabular-nums">
                      {formatRupees(line.unitPrice * line.quantity)}
                    </span>
                  </div>
                ))}
                {lines.length > 3 && (
                  <p className="text-[11px] text-ink-soft">+ {lines.length - 3} more</p>
                )}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-line-soft pt-3">
                <span className="text-xs font-semibold text-ink">Total</span>
                <span className="font-display text-lg font-bold tracking-[-0.02em] text-ink tabular-nums">
                  {formatRupees(total)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActivePage('cart')}
                className="mt-3 flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-pine text-xs font-semibold text-paper transition hover:bg-pine-soft"
              >
                Review basket
                <ArrowRight size={13} />
              </button>
            </div>
          ) : null}

          {activeOrder ? (
            <div
              className="rise-in rounded-[26px] border border-line bg-card p-5"
              style={{ animationDelay: '150ms' }}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-1.5 font-display text-[17px] font-bold tracking-[-0.02em] text-ink">
                  <ReceiptText size={15} className="text-pine" />
                  Live order
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-mist px-2 py-0.5 text-[10px] font-semibold text-pine">
                  <Clock size={10} />
                  {activeOrder.etaMins} min
                </span>
              </div>
              <p className="mt-2 truncate text-sm font-semibold text-ink">
                {activeOrder.restaurantName}
              </p>
              <p className="mt-0.5 text-[11px] text-ink-soft">
                {statusCopy[activeOrder.status] ?? activeOrder.status} ·{' '}
                {formatRupees(activeOrder.totalAmount)}
              </p>
              <button
                type="button"
                onClick={() => setActivePage('orders')}
                className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-line bg-paper text-xs font-semibold text-pine transition hover:bg-mist"
              >
                Track order
                <ArrowRight size={13} />
              </button>
            </div>
          ) : null}

          <div
            className="rise-in rounded-[26px] border border-line bg-card p-5"
            style={{ animationDelay: '160ms' }}
          >
            <h2 className="flex items-center gap-1.5 font-display text-[17px] font-bold tracking-[-0.02em] text-ink">
              <ShieldCheck size={16} className="text-pine" />
              How ordering stays safe
            </h2>
            <div className="mt-4 space-y-3.5">
              {safetySteps.map((step, index) => (
                <div key={step.title} className="flex gap-2.5">
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-mist font-mono text-[10px] font-semibold text-pine">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink">{step.title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-ink-soft">
                      {step.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            className="rise-in rounded-[26px] border border-line bg-card p-5"
            style={{ animationDelay: '210ms' }}
          >
            <h2 className="flex items-center gap-1.5 font-display text-[17px] font-bold tracking-[-0.02em] text-ink">
              <MessageSquareText size={15} className="text-pine" />
              Try asking
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">
              Start a thread or add a follow-up like “Make it two” after a preview.
            </p>
            <div className="mt-3.5 space-y-2">
              {followUpPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isThinking}
                  onClick={() => sendPrompt(prompt)}
                  className="group flex w-full items-start gap-2 rounded-2xl border border-line bg-paper px-3 py-2.5 text-left text-[11px] leading-relaxed font-medium text-ink-soft transition hover:border-pine/25 hover:bg-mist hover:text-pine disabled:opacity-60"
                >
                  <Sparkles size={12} className="mt-0.5 shrink-0 text-amber" />
                  <span className="flex-1">{prompt}</span>
                  <ArrowRight
                    size={12}
                    className="mt-0.5 shrink-0 -translate-x-1 text-pine opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100"
                  />
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
