import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  ArrowUp,
  Check,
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
import { useProfileStore } from '@/stores/profile-store'
import { cn } from '@/lib/utils'

const suggestionPrompts = [
  'Order me something spicy and vegetarian under ₹300 — no peanuts.',
  'Something sweet under ₹200',
  'Quick veg noodles under 30 min',
  'Chicken kathi roll under ₹150',
]

const quickSuggestions = suggestionPrompts.slice(0, 2)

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
      <span className="flex size-12 items-center justify-center rounded-xl border border-line bg-paper">
        <RobotAvatar size={30} />
      </span>
      <h2
        className={cn(
          'mt-3 font-display font-semibold tracking-[-0.025em] text-ink',
          floating ? 'text-lg leading-tight' : 'text-2xl leading-tight',
        )}
      >
        What are you craving, {name}?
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
              className="inline-flex items-center gap-1.5 rounded-full bg-paper px-2.5 py-1 text-[11px] font-medium text-ink-soft"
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
            onClick={() => void sendPrompt(prompt)}
            className="group flex items-start gap-2.5 rounded-xl border border-line bg-paper px-3 py-2.5 text-left text-xs leading-relaxed font-medium text-ink-soft transition-colors hover:bg-mist hover:text-pine disabled:opacity-60"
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
                  <div className="max-w-[86%] rounded-2xl rounded-br-sm bg-pine px-3.5 py-2 text-sm leading-relaxed text-paper">
                    {message.text}
                  </div>
                </div>
              ) : (
                <div key={message.id} className="msg-in flex gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-mist">
                    <RobotAvatar size={22} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-sm font-bold tracking-[-0.01em] text-ink">
                        Genie
                      </span>
                      <span className="text-[11px] text-ink-soft/70">
                        {message.streaming ? 'streaming…' : 'just now'}
                      </span>
                    </div>

                    {message.preview ? (
                      <PreviewCard
                        messageId={message.id}
                        preview={message.preview}
                        resolved={message.previewResolved}
                      />
                    ) : message.text.trim() ? (
                      <div className="mt-1">
                        <Markdown>{message.text}</Markdown>
                      </div>
                    ) : message.streaming && (!message.toolCalls || message.toolCalls.length === 0) ? (
                      <div className="mt-1.5 inline-flex items-center gap-2 rounded-2xl rounded-tl-md bg-paper px-3.5 py-2.5 text-xs text-ink-soft">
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
                        className="mt-2 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger"
                      >
                        <XCircle size={14} className="mt-0.5 shrink-0" />
                        <span className="min-w-0 break-words">{message.error}</span>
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
          'shrink-0 bg-card',
          floating ? 'px-3.5 py-3' : 'px-5 py-3.5 sm:px-7 sm:py-4',
        )}
      >
        <form
          onSubmit={handleSubmit}
          className={cn(
            'flex items-center gap-2 rounded-full bg-paper p-1.5 pl-4 transition focus-within:ring-2 focus-within:ring-pine/20',
            !floating && 'mx-auto max-w-[820px]',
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
            className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft/55 disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!input.trim() || isThinking || hasPendingInterrupt}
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
