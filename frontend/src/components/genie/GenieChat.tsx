import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  ArrowUp,
  Bot,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react'

import { InterruptCard } from '@/components/genie/InterruptCard'
import { Markdown } from '@/components/genie/Markdown'
import { PreviewCard } from '@/components/genie/PreviewCard'
import { RobotAvatar } from '@/components/genie/RobotAvatar'
import { ToolCallsCard } from '@/components/genie/ToolCallsCard'
import { useGenieStore } from '@/stores/genie-store'
import { dietOptions, useProfileStore } from '@/stores/profile-store'
import { cn, formatRupees } from '@/lib/utils'
import { handleAppLinkClick } from '@/lib/navigation'

const suggestionPrompts = [
  'Order me something spicy and vegetarian under ₹300 — no peanuts.',
  'Something sweet under ₹200',
]

const pageStarterPrompts = [
  'Order me something spicy and vegetarian under ₹300 — no peanuts.',
  'Something sweet under ₹200',
  'Quick veg noodles under 30 min',
  'Best-rated dinner near me within my budget',
]

function GenieIcon() {
  return (
    <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-[6px] bg-mist text-online">
      <Bot size={15} aria-hidden="true" />
    </span>
  )
}

function EmptyState({ floating }: { floating: boolean }) {
  const name = useProfileStore((state) => state.name)
  const diet = useProfileStore((state) => state.diet)
  const allergens = useProfileStore((state) => state.allergens)
  const budget = useProfileStore((state) => state.defaultBudget)
  const locality = useProfileStore((state) => state.locality)
  const sendPrompt = useGenieStore((state) => state.sendPrompt)
  const isThinking = useGenieStore((state) => state.isThinking)

  if (!floating) {
    const dietLabel = dietOptions.find((option) => option.id === diet)?.label ?? diet
    return (
      <div className="flex min-h-full flex-col items-center justify-center px-4 py-10 text-center">
        <span className="flex size-14 items-center justify-center rounded-xl border border-line bg-card shadow-soft">
          <RobotAvatar size={34} />
        </span>
        <h2 className="mt-4 text-xl font-semibold tracking-[-0.025em] text-ink sm:text-2xl">
          What are you craving, {name}?
        </h2>
        <p className="mt-1.5 max-w-[44ch] text-sm leading-relaxed text-ink-soft">
          Tell Genie what you’d like to eat, your budget, or how soon you need it.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 text-xs font-medium">
          <span className="rounded-[6px] border border-line bg-card px-2.5 py-1 text-online">
            {dietLabel}
          </span>
          {allergens.map((item) => (
            <span
              key={item}
              className="rounded-[6px] border border-line bg-card px-2.5 py-1 text-amber"
            >
              No {item.replace('_', ' ')}
            </span>
          ))}
          <span className="rounded-[6px] border border-line bg-card px-2.5 py-1 text-ink tabular-nums">
            Under {formatRupees(budget)}
          </span>
          <span className="rounded-[6px] border border-line bg-card px-2.5 py-1 text-ink-soft">
            {locality}
          </span>
        </div>

        <div className="mt-6 grid w-full max-w-xl grid-cols-1 gap-2.5 sm:grid-cols-2">
          {pageStarterPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={isThinking}
              onClick={() => void sendPrompt(prompt)}
              className="group flex items-start gap-2.5 rounded-[8px] border border-line bg-card px-3.5 py-3 text-left text-[13px] leading-snug font-medium text-ink transition-colors hover:border-pine/50 hover:bg-mist disabled:opacity-60"
            >
              <Sparkles size={14} className="mt-0.5 shrink-0 text-amber" />
              <span className="flex-1">{prompt}</span>
              <ArrowRight
                size={13}
                className="mt-0.5 shrink-0 -translate-x-1 text-online opacity-0 transition duration-200 group-hover:translate-x-0 group-hover:opacity-100"
              />
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-full flex-col items-center justify-center px-2 py-6 text-center">
      <span className="flex size-12 items-center justify-center rounded-[8px] bg-paper">
        <RobotAvatar size={30} />
      </span>
      <h2 className="mt-3 text-lg leading-tight font-semibold tracking-[-0.025em] text-ink">
        What are you craving, {name}?
      </h2>
      <p className="mt-2 max-w-[30ch] text-xs leading-relaxed text-ink-soft">
        Tell Genie your budget, diet and timing. It checks allergens, spice and ETA before
        anything lands in your basket.
      </p>
      <div className="mt-5 grid w-full max-w-[480px] grid-cols-1 gap-2">
        {suggestionPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={isThinking}
            onClick={() => void sendPrompt(prompt)}
            className="group flex items-start gap-2.5 rounded-[8px] bg-paper px-3 py-2.5 text-left text-xs leading-relaxed font-medium text-ink-soft transition-colors hover:bg-mist hover:text-pine disabled:opacity-60"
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
  const budget = useProfileStore((state) => state.defaultBudget)
  const messages = useGenieStore((state) => state.messages)
  const isThinking = useGenieStore((state) => state.isThinking)
  const sendPrompt = useGenieStore((state) => state.sendPrompt)
  const [input, setInput] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  const floating = variant === 'floating'
  const hasPendingInterrupt = messages.some(
    (msg) => Boolean(msg.interrupts?.length) && !msg.interruptResolved,
  )

  useEffect(() => {
    const node = scrollRef.current
    if (!node) return
    node.scrollTo({ top: node.scrollHeight, behavior: 'smooth' })
  }, [messages, isThinking])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const text = input.trim()
    if (!text || isThinking || hasPendingInterrupt) return
    void sendPrompt(text)
    setInput('')
  }

  return (
    <div className={cn('flex h-full min-h-0 flex-col', floating ? 'bg-card' : 'bg-paper')}>
      <div
        ref={scrollRef}
        className={cn(
          'min-h-0 flex-1 overflow-y-auto app-scrollbar',
          floating ? 'px-3.5 py-4' : 'p-4 sm:p-6',
        )}
      >
        {messages.length === 0 ? (
          <EmptyState floating={floating} />
        ) : (
          <div
            className={cn(
              'flex flex-col',
              floating ? 'gap-5' : 'gap-4',
            )}
          >
            {messages.map((message) =>
              message.role === 'user' ? (
                <div key={message.id} className="msg-in flex justify-end">
                  <div className={cn(
                    'min-w-0 break-words bg-pine py-2 text-sm text-white',
                    floating
                      ? 'max-w-[86%] rounded-2xl rounded-br-sm px-3.5 leading-relaxed'
                      : 'max-w-lg rounded-[8px] px-4 leading-[21px]',
                  )}>
                    {message.text}
                  </div>
                </div>
              ) : (
                <div key={message.id} className="msg-in flex gap-3">
                  {floating ? <RobotAvatar size={24} /> : <GenieIcon />}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-[13px] leading-[18px] font-medium text-ink">
                        Genie
                      </span>
                      {message.streaming && <span className="text-xs text-ink-soft">streaming…</span>}
                    </div>

                    {message.preview ? (
                      <PreviewCard
                        messageId={message.id}
                        preview={message.preview}
                        resolved={message.previewResolved}
                      />
                    ) : message.text.trim() ? (
                      <div className={floating ? 'mt-1' : 'mt-3 text-pretty'}>
                        <Markdown className={floating ? undefined : 'genie-reply'}>{message.text}</Markdown>
                      </div>
                    ) : message.streaming && (!message.toolCalls || message.toolCalls.length === 0) ? (
                      <div className="mt-1.5 inline-flex items-center gap-2 rounded-[6px] bg-card px-3.5 py-2.5 text-xs text-ink-soft">
                        <span className="flex items-center gap-1">
                          <span className="size-1.5 animate-bounce rounded-full bg-pine [animation-delay:0ms]" />
                          <span className="size-1.5 animate-bounce rounded-full bg-pine [animation-delay:120ms]" />
                          <span className="size-1.5 animate-bounce rounded-full bg-pine [animation-delay:240ms]" />
                        </span>
                        Checking menus, allergens and ETA…
                      </div>
                    ) : null}

                    {message.error && (
                      <div
                        role="alert"
                        className="mt-3 flex items-center gap-2 rounded-[6px] bg-danger-soft px-3 py-2 text-xs text-danger"
                      >
                        <XCircle size={14} className="mt-0.5 shrink-0" />
                        <span className="min-w-0 flex-1 break-words">{message.error}</span>
                        {message.error === 'Authentication required' && (
                          <a href="/login" onClick={(event) => handleAppLinkClick(event, '/login')} className="shrink-0 font-medium underline">
                            Sign in
                          </a>
                        )}
                      </div>
                    )}

                    <ToolCallsCard calls={message.toolCalls} />

                    {message.interrupts && message.interrupts.length > 0 && (
                      <InterruptCard
                        messageId={message.id}
                        interrupts={message.interrupts}
                        resolved={message.interruptResolved}
                      />
                    )}
                  </div>
                </div>
              ),
            )}
          </div>
        )}
      </div>

      <div
        className={cn(
          'shrink-0',
          floating ? 'bg-card px-3.5 py-3' : 'border-t border-line bg-paper px-4 py-4 sm:px-6',
        )}
      >
        <form
          onSubmit={handleSubmit}
          className={cn(
            'flex items-center gap-2 transition focus-within:ring-1 focus-within:ring-pine',
            floating ? 'rounded-full bg-paper p-1.5 pl-4' : 'rounded-[6px] bg-card py-1 pr-1 pl-3',
          )}
        >
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            disabled={hasPendingInterrupt}
            placeholder={
              hasPendingInterrupt
                ? 'Respond to the confirmation above first…'
                : "Tell Genie what you're craving…"
            }
            aria-label="Message Genie"
            className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!input.trim() || isThinking || hasPendingInterrupt}
            className={cn(
              'flex shrink-0 items-center justify-center bg-pine text-white transition hover:opacity-90 disabled:cursor-default disabled:opacity-70',
              floating ? 'size-9 rounded-full' : 'size-8 rounded-[6px]',
            )}
            aria-label="Send message"
          >
            <ArrowUp size={16} strokeWidth={2.4} />
          </button>
        </form>
        {!floating && (
          <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-ink-soft">
            <ShieldCheck size={13} className="shrink-0 text-online" />
            Genie checks diet, allergens, and your {formatRupees(budget)} budget before adding to cart.
          </p>
        )}
      </div>
    </div>
  )
}
