import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  X,
  XCircle,
} from 'lucide-react'

import type { ChatInterruptPayload } from '@/api/endpoints/chat'
import { Markdown } from '@/components/genie/Markdown'
import { RobotAvatar } from '@/components/genie/RobotAvatar'
import { useGenieStore, type GenieMessage } from '@/stores/genie-store'
import { useProfileStore } from '@/stores/profile-store'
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
  const completedCount = calls.filter((call) => call.done).length
  const totalMs = calls.reduce((sum, call) => sum + parseDuration(call.duration), 0)

  return (
    <div className="mt-3 overflow-hidden rounded-[20px] bg-paper/75 p-1.5">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between gap-3 rounded-[15px] px-2.5 py-2 text-left transition hover:bg-card/70"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 text-xs font-semibold text-ink-soft">
          <Terminal size={13} className="text-pine" />
          Tool calls
        </span>
        <span className="flex items-center gap-1.5 text-[10.5px] text-ink-soft/80">
          <span className="font-mono">
            {completedCount}/{calls.length} done
            {totalMs > 0 ? ` · ${totalMs}ms` : ''}
          </span>
          <ChevronDown
            size={13}
            className={cn('transition-transform', open && 'rotate-180')}
          />
        </span>
      </button>
      {open && (
        <div className="mt-1 space-y-0.5">
          {calls.map((call) => (
            <div
              key={call.id}
              className="flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-[11px] transition hover:bg-card/60"
            >
              {!call.done ? (
                <Loader2 size={13} className="shrink-0 animate-spin text-pine" />
              ) : call.ok ? (
                <CheckCircle2 size={13} className="shrink-0 text-pine" />
              ) : (
                <XCircle size={13} className="shrink-0 text-danger" />
              )}
              <span className="w-[112px] shrink-0 truncate font-mono font-medium text-ink sm:w-[132px]">
                {call.name}
              </span>
              <span className="min-w-0 flex-1 truncate font-mono text-ink-soft" title={call.detail}>
                {call.detail}
              </span>
              <span className="w-12 shrink-0 text-right font-mono text-ink-soft/70">
                {call.duration}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function InterruptCard({
  messageId,
  interrupts,
  resolved,
}: {
  messageId: string
  interrupts: ChatInterruptPayload[]
  resolved?: boolean
}) {
  const respondToInterrupt = useGenieStore((state) => state.respondToInterrupt)
  const isThinking = useGenieStore((state) => state.isThinking)

  const actionRequests = interrupts.flatMap((item) => item.action_requests ?? [])
  const reviewConfigs = interrupts.flatMap((item) => item.review_configs ?? [])
  const allowedDecisions = reviewConfigs[0]?.allowed_decisions ?? ['approve', 'reject']
  const canReject = allowedDecisions.includes('reject')

  if (actionRequests.length === 0 && interrupts.length === 0) return null

  return (
    <div className="mt-3 rounded-[22px] bg-amber-soft/70 p-3.5">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-card text-warn">
          <ShieldAlert size={14} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-ink">
            Confirmation required
          </p>
          {actionRequests.length > 0 ? (
            <div className="mt-1.5 space-y-1.5">
              {actionRequests.map((req, index) => (
                <div
                  key={`${req.name ?? 'action'}-${index}`}
                  className="rounded-xl bg-card/85 px-3 py-2 text-xs text-ink-soft"
                >
                  <p className="font-mono font-semibold text-ink">{req.name ?? 'action'}</p>
                  {req.description && <p className="mt-0.5 leading-relaxed">{req.description}</p>}
                  {req.args && Object.keys(req.args).length > 0 && (
                    <p className="mt-1 break-all font-mono text-[11px] text-ink-soft/85">
                      {JSON.stringify(req.args)}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-xs text-ink-soft">
              Genie is waiting for your approval to continue.
            </p>
          )}
          {resolved ? (
            <p className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-pine">
              <CheckCircle2 size={13} />
              Response sent
            </p>
          ) : (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isThinking}
                onClick={() => respondToInterrupt(messageId, { type: 'approve' })}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-pine px-4 text-xs font-semibold text-paper transition hover:bg-pine-soft disabled:opacity-60"
              >
                <Check size={13} strokeWidth={2.5} />
                Approve
              </button>
              {canReject && (
                <button
                  type="button"
                  disabled={isThinking}
                  onClick={() => respondToInterrupt(messageId, { type: 'reject' })}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-card px-4 text-xs font-semibold text-danger shadow-soft transition hover:bg-danger-soft disabled:opacity-60"
                >
                  <X size={13} strokeWidth={2.5} />
                  Reject
                </button>
              )}
            </div>
          )}
        </div>
      </div>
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
      <span className="relative flex size-14 items-center justify-center rounded-[22px] bg-mist">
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
            className="group flex items-start gap-2.5 rounded-2xl bg-paper px-3.5 py-3 text-left text-xs leading-relaxed font-medium text-ink-soft shadow-soft transition duration-200 hover:-translate-y-0.5 hover:bg-mist hover:text-pine hover:shadow-card disabled:opacity-60"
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
                  <div className="max-w-[86%] rounded-[22px] rounded-br-md bg-pine px-4 py-2.5 text-sm leading-relaxed text-paper shadow-[0_12px_24px_-18px_rgba(22,84,63,0.9)]">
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

                    {message.text.trim() ? (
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
            placeholder="Tell Genie what you're craving…"
            aria-label="Message Genie"
            className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft/55"
          />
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
