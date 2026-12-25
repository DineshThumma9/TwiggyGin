import { useState } from 'react'
import {
  ArrowRight,
  Bot,
  MapPin,
  MessageSquare,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  Shield,
} from 'lucide-react'

import { GenieChat } from '@/components/genie/GenieChat'
import { cn, formatRupees } from '@/lib/utils'
import { cartCount, cartSubtotal, useCartStore } from '@/stores/cart-store'
import { dietOptions, useProfileStore } from '@/stores/profile-store'
import { useGenieStore } from '@/stores/genie-store'
import { useUiStore } from '@/stores/ui-store'

const panel = 'flex shrink-0 flex-col gap-2 rounded-[8px] bg-card p-4'
const heading = 'text-[15px] leading-5 font-semibold tracking-[-0.1px]'
const tag = 'rounded-[6px] bg-mist px-2 py-0.5 text-xs font-medium'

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
  const [panelOpen, setPanelOpen] = useState(() => window.matchMedia('(min-width: 64rem)').matches)
  const panelLabel = panelOpen ? 'Hide Genie panel' : 'Show Genie panel'
  const resetChat = useGenieStore((state) => state.resetChat)
  const messages = useGenieStore((state) => state.messages)
  const sendPrompt = useGenieStore((state) => state.sendPrompt)
  const isThinking = useGenieStore((state) => state.isThinking)
  const awaitingDecision = messages.some((message) => message.interrupts?.length && !message.interruptResolved)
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
    <div className="flex h-full min-w-0 flex-col overflow-hidden lg:flex-row">
      <section className={cn('flex min-h-0 min-w-0 flex-col', panelOpen ? 'lg:flex-1' : 'flex-1')}>
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-[6px] bg-mist text-online">
              <Bot size={16} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1 className={heading}>Genie</h1>
              <div className="flex items-center gap-1.5 text-ink-soft">
                <span className="size-1.5 shrink-0 rounded-full bg-online" />
                <span className="truncate font-mono text-xs font-medium">8 MCP tools · {locality}</span>
              </div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={resetChat}
              disabled={messages.length === 0}
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-card px-3 py-1 text-xs font-medium hover:bg-mist disabled:cursor-default disabled:text-ink-soft"
            >
              <RotateCcw size={14} aria-hidden="true" />
              New thread
            </button>
            <button
              type="button"
              aria-label={panelLabel}
              title={panelLabel}
              aria-expanded={panelOpen}
              aria-controls="genie-panel"
              onClick={() => setPanelOpen((open) => !open)}
              className="flex size-8 items-center justify-center rounded-[6px] text-ink-soft hover:bg-mist hover:text-ink focus-visible:ring-2 focus-visible:ring-pine"
            >
              {panelOpen ? <PanelRightClose size={17} /> : <PanelRightOpen size={17} />}
            </button>
          </div>
        </header>
        <div className={cn('min-h-0 flex-1', panelOpen && 'hidden lg:block')}>
          <GenieChat />
        </div>
      </section>

      <aside
        id="genie-panel"
        aria-label="Ordering rules and suggestions"
        className={cn(
          'min-h-0 flex-col gap-3 overflow-y-auto p-3 text-[13px] leading-[18px] app-scrollbar',
          'lg:w-[clamp(16rem,25%,19rem)] lg:shrink-0 lg:border-l lg:border-line',
          panelOpen ? 'flex' : 'hidden',
        )}
      >
        <section className={panel}>
          <div className="flex items-center justify-between">
            <h2 className={heading}>Ordering rules</h2>
            <button type="button" onClick={() => setActivePage('profile')} className="text-xs font-medium text-online hover:underline">
              Edit
            </button>
          </div>
          <p className="text-ink-soft">Genie reads these preferences before every search.</p>
          <div className="flex flex-wrap gap-1 pt-1">
            <span className={tag + ' text-online'}>{dietLabel}</span>
            {allergenLabels.map((label) => (
              <span key={label} className={tag + ' text-amber'}>No {label}</span>
            ))}
            <span className={tag + ' tabular-nums'}>Under {formatRupees(budget)}</span>
          </div>
          <p className="flex items-center gap-1.5 pt-1 text-xs font-medium text-ink-soft">
            <MapPin size={14} aria-hidden="true" />
            {locality}, {city}
          </p>
        </section>

        {items > 0 && (
          <section className={panel}>
            <h2 className={heading}>Live basket · {items} {items === 1 ? 'item' : 'items'}</h2>
            <p className="text-ink-soft">{lines[0]?.restaurantName}</p>
            {lines.slice(0, 3).map((line) => (
              <div key={line.dishId} className="flex justify-between gap-2">
                <span className="truncate">{line.quantity} × {line.name}</span>
                <span className="tabular-nums">{formatRupees(line.unitPrice * line.quantity)}</span>
              </div>
            ))}
            {lines.length > 3 && <p className="text-ink-soft">+ {lines.length - 3} more</p>}
            <button type="button" onClick={() => setActivePage('cart')} className="flex items-center gap-1 font-medium text-online hover:underline">
              Review basket · {formatRupees(total)} <ArrowRight size={14} />
            </button>
          </section>
        )}

        {activeOrder && (
          <section className={panel}>
            <h2 className={heading}>Live order{activeOrder.etaMins != null && ` · ${activeOrder.etaMins} min`}</h2>
            <p>{activeOrder.restaurantName}</p>
            <p className="text-ink-soft">
              {statusCopy[activeOrder.status] ?? activeOrder.status} · {formatRupees(activeOrder.totalAmount)}
            </p>
            <button type="button" onClick={() => setActivePage('orders')} className="flex items-center gap-1 font-medium text-online hover:underline">
              Track order <ArrowRight size={14} />
            </button>
          </section>
        )}

        <section className={panel}>
          <h2 className={heading + ' flex items-center gap-2'}>
            <Shield size={16} className="text-online" aria-hidden="true" />
            How ordering stays safe
          </h2>
          <ol className="mt-1 flex flex-col gap-3">
            {safetySteps.map((step, index) => (
              <li key={step.title} className="flex items-start gap-2">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-mist text-xs font-medium text-online">
                  {index + 1}
                </span>
                <div>
                  <p className="font-medium">{step.title}</p>
                  <p className="text-ink-soft">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className={panel}>
          <h2 className={heading + ' flex items-center gap-2'}>
            <MessageSquare size={16} className="text-ink-soft" aria-hidden="true" />
            Try asking
          </h2>
          <p className="text-ink-soft">Start a thread or add a follow-up like “Make it two” after a preview.</p>
          <div className="flex flex-col gap-1 pt-1">
            {followUpPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isThinking || awaitingDecision}
                onClick={() => {
                  if (!window.matchMedia('(min-width: 64rem)').matches) setPanelOpen(false)
                  void sendPrompt(prompt)
                }}
                className="rounded-[6px] bg-mist p-2 text-left transition-colors duration-100 hover:bg-paper dark:hover:bg-[#222228] disabled:opacity-60"
              >
                {prompt}
              </button>
            ))}
          </div>
        </section>
      </aside>
    </div>
  )
}
