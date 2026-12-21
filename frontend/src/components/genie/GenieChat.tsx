import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Flame,
  Lock,
  Mic,
  Plus,
  ShieldCheck,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react'

import { FoodImage } from '@/components/food/FoodImage'
import { VegMark } from '@/components/food/VegMark'
import { RobotAvatar } from '@/components/genie/RobotAvatar'
import { useGenieStore, type GenieMessage, type GenieRecommendation } from '@/stores/genie-store'
import { useProfileStore } from '@/stores/profile-store'
import { useUiStore } from '@/stores/ui-store'
import { cn } from '@/lib/utils'

const suggestionPrompts = [
  'Order me something spicy and vegetarian under ₹300 — no peanuts.',
  'Something sweet under ₹200',
  'Quick veg noodles under 30 min',
  'Chicken kathi roll under ₹150',
]

const quickSuggestions = suggestionPrompts.slice(0, 2)

function parseDuration(duration: string) {
  const match = duration.match(/(\d+)/)
  return match ? Number(match[1]) : 0
}

function ToolCallsCard({ calls }: { calls: GenieMessage['toolCalls'] }) {
  const [open, setOpen] = useState(true)
  if (!calls || calls.length === 0) return null
  const totalMs = calls.reduce((sum, call) => sum + parseDuration(call.duration), 0)

  return (
    <div className="mt-3 overflow-hidden rounded-[20px] border border-line bg-card">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between gap-3 border-b border-line-soft bg-paper/60 px-3.5 py-2.5 text-left transition hover:bg-paper"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 text-xs font-semibold text-ink-soft">
          <Terminal size={13} className="text-pine" />
          Tool calls
        </span>
        <span className="flex items-center gap-1.5 text-[10.5px] text-ink-soft/80">
          <span className="font-mono">
            {calls.length} completed · {totalMs}ms
          </span>
          <ChevronDown
            size={13}
            className={cn('transition-transform', open && 'rotate-180')}
          />
        </span>
      </button>
      {open && (
        <div className="divide-y divide-line-soft">
          {calls.map((call, index) => (
            <div
              key={`${call.name}-${index}`}
              className="flex items-center gap-2.5 px-3.5 py-2 text-[11px]"
            >
              <CheckCircle2 size={13} className="shrink-0 text-pine" />
              <span className="w-[112px] shrink-0 truncate font-mono font-medium text-ink sm:w-[132px]">
                {call.name}
              </span>
              <span className="min-w-0 flex-1 truncate font-mono text-ink-soft" title={call.detail}>
                {call.detail}
              </span>
              <span className="w-10 shrink-0 text-right font-mono text-ink-soft/70">
                {call.duration}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function RecommendationCard({
  message,
  recommendation,
}: {
  message: GenieMessage
  recommendation: GenieRecommendation
}) {
  const confirmRecommendation = useGenieStore((state) => state.confirmRecommendation)
  const addRecommendationToCart = useGenieStore((state) => state.addRecommendationToCart)
  const setActivePage = useUiStore((state) => state.setActivePage)
  const setGenieWindowOpen = useUiStore((state) => state.setGenieWindowOpen)

  const placed = Boolean(recommendation.placedOrderId)

  return (
    <div className="mt-3 rounded-[22px] border border-line bg-paper/65 p-2.5">
      <div className="flex items-center gap-3 rounded-[17px] border border-line-soft bg-card p-2.5">
        <FoodImage
          dish={{ id: recommendation.dishId, name: recommendation.dishName }}
          cuisine={recommendation.cuisine}
          className="size-16 shrink-0 rounded-[14px] object-cover"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            {recommendation.vegType === 'veg' && (
              <span className="shrink-0">
                <VegMark />
              </span>
            )}
            <p className="line-clamp-2 text-sm leading-snug font-semibold text-ink">
              {recommendation.dishName}
            </p>
          </div>
          <p className="mt-0.5 truncate text-xs text-ink-soft">
            {recommendation.restaurantName} · {recommendation.cuisine}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10.5px] font-medium text-ink-soft">
            <span className="inline-flex items-center gap-1 rounded-full bg-paper px-2 py-0.5">
              <Flame size={10} className="text-amber" />
              Spice {recommendation.spiceLevel}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-paper px-2 py-0.5">
              <Clock size={10} className="text-pine" />
              {recommendation.etaMins} min
            </span>
            <span className="rounded-full bg-paper px-2 py-0.5">
              Qty {recommendation.quantity}
            </span>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-display text-[19px] leading-none font-bold tracking-[-0.02em] text-ink tabular-nums">
            ₹{recommendation.lineTotal}
          </p>
          <p className="mt-1 text-[10px] text-ink-soft">₹{recommendation.unitPrice} each</p>
        </div>
      </div>

      {placed && recommendation.placedOrderId ? (
        <div className="mt-2.5 flex items-center justify-between gap-3 rounded-[17px] border border-mist-deep bg-mist px-3.5 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-pine text-paper">
              <CheckCircle2 size={16} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-pine">Order placed</p>
              <p className="truncate font-mono text-[10.5px] text-ink-soft">
                #{recommendation.placedOrderId.slice(0, 8)} · {recommendation.restaurantName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setActivePage('orders')
              setGenieWindowOpen(false)
            }}
            className="inline-flex h-9 shrink-0 items-center rounded-full bg-pine px-3.5 text-xs font-semibold text-paper transition hover:bg-pine-soft"
          >
            Track order
          </button>
        </div>
      ) : (
        <>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => confirmRecommendation(message.id)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-pine px-4 text-xs font-semibold text-paper transition hover:bg-pine-soft"
            >
              <Check size={14} strokeWidth={2.5} />
              Place order · ₹{recommendation.lineTotal}
            </button>
            <button
              type="button"
              onClick={() => addRecommendationToCart(message.id)}
              disabled={recommendation.addedToCart}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-card px-4 text-xs font-semibold text-pine transition hover:bg-mist disabled:cursor-default disabled:border-mist-deep disabled:bg-mist"
            >
              {recommendation.addedToCart ? <Check size={14} /> : <Plus size={14} />}
              {recommendation.addedToCart ? 'In cart' : 'Add to cart'}
            </button>
          </div>
          <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-[10.5px] text-ink-soft/85">
            <span className="inline-flex items-center gap-1">
              <Lock size={10} />
              Confirmation held for 5 min
            </span>
            <span className="text-ink-soft/50">·</span>
            <span className="font-mono">{recommendation.confirmationId}</span>
          </p>
        </>
      )}
    </div>
  )
}

function EmptyState({ floating }: { floating: boolean }) {
  const name = useProfileStore((state) => state.name)
  const sendPrompt = useGenieStore((state) => state.sendPrompt)
  const isThinking = useGenieStore((state) => state.isThinking)
  const prompts = floating ? quickSuggestions : suggestionPrompts
  const capabilities = [
    'Searches open menus',
    'Checks diet & allergens',
    'Compares budget & ETA',
    'Asks before ordering',
  ]

  return (
    <div className="flex min-h-full flex-col items-center justify-center px-2 py-6 text-center">
      <span className="relative flex size-14 items-center justify-center rounded-[22px] bg-mist ring-1 ring-mist-deep">
        {!floating && (
          <span
            className="genie-pulse absolute inset-0 rounded-[22px] bg-mist-deep blur-[2px]"
            aria-hidden="true"
          />
        )}
        <span className="relative flex">
          <RobotAvatar size={38} />
        </span>
      </span>
      <h2
        className={cn(
          'mt-3.5 font-display font-bold tracking-[-0.03em] text-ink',
          floating ? 'text-[22px] leading-tight' : 'text-[30px] leading-tight sm:text-[34px]',
        )}
      >
        Hey {name}, what are you craving?
      </h2>
      <p
        className={cn(
          'mt-2 text-ink-soft',
          floating ? 'max-w-[30ch] text-xs leading-relaxed' : 'max-w-[46ch] text-sm leading-relaxed',
        )}
      >
        Tell Genie your budget, diet and timing. It checks allergens, spice and ETA before
        anything lands in your basket.
      </p>
      {!floating && (
        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
          {capabilities.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-2.5 py-1 text-[11px] font-medium text-ink-soft"
            >
              <Check size={10} strokeWidth={2.8} className="text-pine" />
              {item}
            </span>
          ))}
        </div>
      )}
      <div
        className={cn(
          'mt-5 grid w-full gap-2',
          floating ? 'max-w-[480px] grid-cols-1' : 'max-w-[640px] sm:grid-cols-2',
        )}
      >
        {prompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={isThinking}
            onClick={() => sendPrompt(prompt)}
            className="group flex items-start gap-2.5 rounded-2xl border border-line bg-card px-3.5 py-3 text-left text-xs leading-relaxed font-medium text-ink-soft transition duration-200 hover:-translate-y-0.5 hover:border-pine/30 hover:bg-mist hover:text-pine hover:shadow-[0_14px_28px_-24px_rgba(22,84,63,0.6)] disabled:opacity-60"
          >
            <Sparkles size={14} className="mt-0.5 shrink-0 text-amber" />
            <span className="flex-1">{prompt}</span>
            <ArrowRight
              size={13}
              className="mt-0.5 shrink-0 -translate-x-1 text-pine opacity-0 transition duration-200 group-hover:translate-x-0 group-hover:opacity-100"
            />
          </button>
        ))}
      </div>
    </div>
  )
}

export function GenieChat({ variant = 'page' }: { variant?: 'page' | 'floating' }) {
  const messages = useGenieStore((state) => state.messages)
  const isThinking = useGenieStore((state) => state.isThinking)
  const sendPrompt = useGenieStore((state) => state.sendPrompt)
  const [input, setInput] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  const floating = variant === 'floating'

  useEffect(() => {
    const node = scrollRef.current
    if (!node) return
    node.scrollTo({ top: node.scrollHeight, behavior: 'smooth' })
  }, [messages, isThinking])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const text = input.trim()
    if (!text || isThinking) return
    sendPrompt(text)
    setInput('')
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-card">
      <div
        ref={scrollRef}
        className={cn(
          'min-h-0 flex-1 overflow-y-auto app-scrollbar',
          floating ? 'px-3.5 py-4' : 'px-5 py-6 sm:px-7',
        )}
      >
        {messages.length === 0 ? (
          <EmptyState floating={floating} />
        ) : (
          <div
            className={cn(
              'mx-auto flex flex-col gap-5',
              floating ? 'max-w-none' : 'max-w-[820px]',
            )}
          >
            {messages.map((message) =>
              message.role === 'user' ? (
                <div key={message.id} className="msg-in flex justify-end">
                  <div className="max-w-[86%] rounded-[22px] rounded-br-md bg-pine px-4 py-2.5 text-sm leading-relaxed text-paper shadow-[0_12px_24px_-18px_rgba(22,84,63,0.9)]">
                    {message.text}
                  </div>
                </div>
              ) : (
                <div key={message.id} className="msg-in flex gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-mist ring-1 ring-mist-deep">
                    <RobotAvatar size={22} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-sm font-bold tracking-[-0.01em] text-ink">
                        Genie
                      </span>
                      <span className="text-[11px] text-ink-soft/70">just now</span>
                    </div>
                    <p className="mt-1 text-sm leading-7 text-ink-soft">{message.text}</p>

                    <ToolCallsCard calls={message.toolCalls} />

                    {message.checks && message.checks.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {message.checks.map((check) => (
                          <span
                            key={check.label}
                            title={check.detail}
                            className={cn(
                              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold',
                              check.ok
                                ? 'border-mist-deep bg-mist text-pine'
                                : 'border-warn-border bg-warn-soft text-warn',
                            )}
                          >
                            {check.ok ? (
                              <Check size={11} strokeWidth={2.8} />
                            ) : (
                              <X size={11} strokeWidth={2.8} />
                            )}
                            {check.label}
                          </span>
                        ))}
                      </div>
                    )}

                    {message.recommendation && (
                      <RecommendationCard
                        message={message}
                        recommendation={message.recommendation}
                      />
                    )}
                  </div>
                </div>
              ),
            )}

            {isThinking && (
              <div className="msg-in flex gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-mist ring-1 ring-mist-deep">
                  <RobotAvatar size={22} />
                </span>
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-display text-sm font-bold tracking-[-0.01em] text-ink">
                      Genie
                    </span>
                    <span className="text-[11px] text-ink-soft/70">thinking</span>
                  </div>
                  <div className="mt-1.5 inline-flex items-center gap-2 rounded-2xl rounded-tl-md border border-line bg-paper px-3.5 py-2.5 text-xs text-ink-soft">
                    <span className="flex items-center gap-1">
                      <span className="size-1.5 animate-bounce rounded-full bg-pine [animation-delay:0ms]" />
                      <span className="size-1.5 animate-bounce rounded-full bg-pine [animation-delay:120ms]" />
                      <span className="size-1.5 animate-bounce rounded-full bg-pine [animation-delay:240ms]" />
                    </span>
                    Checking menus, allergens and ETA…
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div
        className={cn(
          'shrink-0 border-t border-line bg-card',
          floating ? 'px-3.5 py-3' : 'px-5 py-3.5 sm:px-7 sm:py-4',
        )}
      >
        <form
          onSubmit={handleSubmit}
          className={cn(
            'flex items-center gap-2 rounded-full border border-line bg-paper p-1.5 pl-4 transition focus-within:border-pine/35 focus-within:ring-2 focus-within:ring-mist',
            !floating && 'mx-auto max-w-[820px]',
          )}
        >
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Tell Genie what you're craving…"
            aria-label="Message Genie"
            className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft/55"
          />
          <button
            type="button"
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-soft transition hover:bg-card hover:text-pine"
            aria-label="Use voice input"
          >
            <Mic size={16} />
          </button>
          <button
            type="submit"
            disabled={!input.trim() || isThinking}
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-pine text-paper transition hover:bg-pine-soft disabled:bg-mist-deep disabled:text-pine/40"
            aria-label="Send message"
          >
            <ArrowUp size={16} strokeWidth={2.4} />
          </button>
        </form>
        {!floating && (
          <p className="mx-auto mt-2.5 flex max-w-[820px] items-center gap-1.5 px-2 text-[11px] text-ink-soft/80">
            <ShieldCheck size={12} className="text-pine" />
            Genie checks diet, allergens and budget before adding to cart.
          </p>
        )}
      </div>
    </div>
  )
}
