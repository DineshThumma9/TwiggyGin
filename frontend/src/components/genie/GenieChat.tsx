import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Minus,
  Pencil,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
  X,
  XCircle,
} from 'lucide-react'

import type { ChatDecision, ChatInterruptPayload } from '@/api/endpoints/chat'
import { Markdown } from '@/components/genie/Markdown'
import { RobotAvatar } from '@/components/genie/RobotAvatar'
import { useCartStore } from '@/stores/cart-store'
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

function getUserEditLabel(call: NonNullable<GenieMessage['toolCalls']>[number]): string | null {
  if (!call.done || call.ok) return null
  const detail = call.detail || ''
  if (!/user rejected the tool call/i.test(detail)) return null
  if (/updated my cart/i.test(detail)) return 'Cart updated — refreshing preview'
  if (/edit this order/i.test(detail)) return 'Paused to edit order'
  return 'Cancelled by you'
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
          {calls.map((call) => {
            const userEditLabel = getUserEditLabel(call)
            return (
              <div
                key={call.id}
                className="flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-[11px] transition hover:bg-card/60"
              >
                {!call.done ? (
                  <Loader2 size={13} className="shrink-0 animate-spin text-pine" />
                ) : call.ok ? (
                  <CheckCircle2 size={13} className="shrink-0 text-pine" />
                ) : userEditLabel ? (
                  <Pencil size={13} className="shrink-0 text-warn" />
                ) : (
                  <XCircle size={13} className="shrink-0 text-danger" />
                )}
                <span className="w-[112px] shrink-0 truncate font-mono font-medium text-ink sm:w-[132px]">
                  {call.name}
                </span>
                <span
                  className={cn(
                    'min-w-0 flex-1 truncate',
                    userEditLabel ? 'text-ink-soft' : 'font-mono text-ink-soft',
                  )}
                  title={userEditLabel ?? call.detail}
                >
                  {userEditLabel ?? call.detail}
                </span>
                <span className="w-12 shrink-0 text-right font-mono text-ink-soft/70">
                  {call.duration}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

type AllowedDecision = 'approve' | 'reject' | 'edit'

function getAllowedDecisions(
  reviewConfigs: ChatInterruptPayload['review_configs'],
  actionName: string | undefined,
  index: number,
): AllowedDecision[] {
  const configs = reviewConfigs ?? []
  const matched =
    (actionName ? configs.find((cfg) => cfg.action_name === actionName) : undefined) ??
    configs[index]
  return matched?.allowed_decisions ?? ['approve', 'reject']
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
  const cartLines = useCartStore((state) => state.lines)
  const incrementCart = useCartStore((state) => state.increment)
  const decrementCart = useCartStore((state) => state.decrement)
  const removeCartLine = useCartStore((state) => state.removeLine)
  const [cartEdited, setCartEdited] = useState(false)
  const [updatingDishId, setUpdatingDishId] = useState<string | null>(null)
  const cartTotal = cartLines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0)

  const handleCartEdit = async (dishId: string, action: () => Promise<{ ok: boolean }>) => {
    setUpdatingDishId(dishId)
    try {
      const res = await action()
      if (res.ok) setCartEdited(true)
    } finally {
      setUpdatingDishId(null)
    }
  }

  const actionRequests = interrupts.flatMap((item) => item.action_requests ?? [])
  const reviewConfigs = interrupts.flatMap((item) => item.review_configs ?? [])

  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [editedArgs, setEditedArgs] = useState<Record<string, unknown>>({})
  const [rejectingIndex, setRejectingIndex] = useState<number | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [stagedDecisions, setStagedDecisions] = useState<Record<number, ChatDecision>>({})

  if (actionRequests.length === 0 && interrupts.length === 0) return null

  const isMulti = actionRequests.length > 1

  const submitSingleOrStage = (index: number, decision: ChatDecision) => {
    if (!isMulti) {
      void respondToInterrupt(messageId, [decision])
      return
    }
    setStagedDecisions((prev) => ({ ...prev, [index]: decision }))
    setEditingIndex(null)
    setRejectingIndex(null)
  }

  const allStaged =
    isMulti && actionRequests.every((_, index) => Boolean(stagedDecisions[index]))

  const startEdit = (index: number, args: Record<string, unknown> | undefined) => {
    setRejectingIndex(null)
    setEditingIndex(index)
    setEditedArgs({ ...(args ?? {}) })
  }

  const startReject = (index: number) => {
    setEditingIndex(null)
    setRejectingIndex(index)
    setRejectReason('')
  }

  return (
    <div className="mt-3 rounded-xl border border-warn-border bg-warn-soft/50 p-3.5">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-card text-warn">
          <ShieldAlert size={14} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-ink">Confirmation required</p>

          {actionRequests.length > 0 ? (
            <div className="mt-2 space-y-2">
              {actionRequests.map((req, index) => {
                const allowed = getAllowedDecisions(reviewConfigs, req.name, index)
                const canApprove = allowed.includes('approve')
                const canEdit = allowed.includes('edit')
                const canReject = allowed.includes('reject')
                const isEditing = editingIndex === index
                const isRejecting = rejectingIndex === index
                const staged = stagedDecisions[index]

                const isOrderAction = req.name === 'place_order' || req.name === 'cancel_order'
                const isPlaceOrder = req.name === 'place_order'
                const isCancelOrder = req.name === 'cancel_order'
                const rawRef =
                  typeof req.args?.confirmation_id === 'string'
                    ? req.args.confirmation_id
                    : typeof req.args?.order_id === 'string'
                      ? req.args.order_id
                      : null

                return (
                  <div
                    key={`${req.name ?? 'action'}-${index}`}
                    className="rounded-lg border border-line bg-card p-3.5 text-xs text-ink-soft"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-medium text-ink">
                        {isPlaceOrder
                          ? 'Place this order?'
                          : isCancelOrder
                            ? 'Cancel this order?'
                            : (req.name ?? 'action')}
                      </p>
                      {rawRef ? (
                        <span className="rounded bg-paper px-1.5 py-0.5 font-mono text-[10.5px] text-ink-soft">
                          #{rawRef.slice(0, 8)}
                        </span>
                      ) : !isOrderAction ? (
                        <span className="text-[10.5px] text-ink-soft">
                          Allowed: {allowed.join(', ')}
                        </span>
                      ) : null}
                    </div>

                    {isOrderAction ? (
                      <p className="mt-1 leading-relaxed text-ink-soft">
                        {resolved
                          ? isPlaceOrder
                            ? 'Confirmation handled.'
                            : 'Cancellation handled.'
                          : isPlaceOrder
                            ? 'Adjust quantities below, confirm to place, or edit in chat.'
                            : 'Confirm to cancel this order.'}
                      </p>
                    ) : (
                      req.description && (
                        <p className="mt-1 leading-relaxed">{req.description}</p>
                      )
                    )}

                    {isPlaceOrder && !resolved && (
                      <div className="mt-2.5 rounded-md border border-line bg-paper p-2.5">
                        {cartLines.length === 0 ? (
                          <p className="text-[11px] text-ink-soft">
                            Your basket is empty. Cancel or ask Genie to add a dish.
                          </p>
                        ) : (
                          <>
                            <ul className="space-y-2">
                              {cartLines.map((line) => {
                                const busy = isThinking || updatingDishId === line.dishId
                                return (
                                  <li
                                    key={line.dishId}
                                    className="flex items-center justify-between gap-2 text-[11.5px]"
                                  >
                                    <div className="min-w-0 flex-1">
                                      <p className="truncate font-medium text-ink">{line.name}</p>
                                      <p className="text-[10.5px] text-ink-soft">
                                        ₹{line.unitPrice} each
                                      </p>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1.5">
                                      <div className="inline-flex items-center rounded-md border border-line bg-card">
                                        <button
                                          type="button"
                                          disabled={busy}
                                          aria-label={`Decrease quantity of ${line.name}`}
                                          onClick={() =>
                                            void handleCartEdit(line.dishId, () =>
                                              decrementCart(line.dishId),
                                            )
                                          }
                                          className="flex size-6 items-center justify-center text-ink-soft hover:text-ink disabled:opacity-50"
                                        >
                                          <Minus size={11} />
                                        </button>
                                        <span className="min-w-[1.25rem] text-center font-mono text-[11px] text-ink">
                                          {line.quantity}
                                        </span>
                                        <button
                                          type="button"
                                          disabled={busy}
                                          aria-label={`Increase quantity of ${line.name}`}
                                          onClick={() =>
                                            void handleCartEdit(line.dishId, () =>
                                              incrementCart(line.dishId),
                                            )
                                          }
                                          className="flex size-6 items-center justify-center text-ink-soft hover:text-ink disabled:opacity-50"
                                        >
                                          <Plus size={11} />
                                        </button>
                                      </div>
                                      <span className="w-12 text-right font-mono text-[11px] font-medium text-ink">
                                        ₹{line.unitPrice * line.quantity}
                                      </span>
                                      <button
                                        type="button"
                                        disabled={busy}
                                        aria-label={`Remove ${line.name}`}
                                        onClick={() =>
                                          void handleCartEdit(line.dishId, () =>
                                            removeCartLine(line.dishId),
                                          )
                                        }
                                        className="flex size-6 items-center justify-center rounded text-ink-soft hover:bg-danger-soft hover:text-danger disabled:opacity-50"
                                      >
                                        <Trash2 size={11} />
                                      </button>
                                    </div>
                                  </li>
                                )
                              })}
                            </ul>
                            <div className="mt-2 flex items-center justify-between border-t border-line pt-2 text-xs font-medium text-ink">
                              <span>{cartEdited ? 'Updated total' : 'Total'}</span>
                              <span className="font-mono">₹{cartTotal}</span>
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    {!isOrderAction &&
                      req.args &&
                      Object.keys(req.args).length > 0 &&
                      !isEditing && (
                        <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 rounded-md bg-paper px-2.5 py-2 font-mono text-[11px]">
                          {Object.entries(req.args).map(([key, value]) => (
                            <div key={key} className="contents">
                              <dt className="text-ink-soft">{key}</dt>
                              <dd className="break-all text-ink">
                                {typeof value === 'string' ? value : JSON.stringify(value)}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      )}

                    {!resolved && isEditing && (
                      <div className="mt-2.5 space-y-2 rounded-md border border-line bg-paper p-2.5">
                        {Object.keys(editedArgs).length === 0 ? (
                          <p className="text-[11px] text-ink-soft">No arguments to edit.</p>
                        ) : (
                          Object.entries(editedArgs).map(([key, value]) => (
                            <label key={key} className="block space-y-1">
                              <span className="font-mono text-[11px] text-ink-soft">{key}</span>
                              {typeof value === 'boolean' ? (
                                <span className="flex items-center gap-2 text-xs text-ink">
                                  <input
                                    type="checkbox"
                                    checked={value}
                                    onChange={(event) =>
                                      setEditedArgs((prev) => ({
                                        ...prev,
                                        [key]: event.target.checked,
                                      }))
                                    }
                                    className="accent-pine"
                                  />
                                  {value ? 'true' : 'false'}
                                </span>
                              ) : typeof value === 'number' ? (
                                <input
                                  type="number"
                                  value={value}
                                  onChange={(event) =>
                                    setEditedArgs((prev) => ({
                                      ...prev,
                                      [key]: Number(event.target.value),
                                    }))
                                  }
                                  className="h-8 w-full rounded-md border border-line bg-card px-2 font-mono text-xs text-ink outline-none focus:border-pine"
                                />
                              ) : (
                                <input
                                  type="text"
                                  value={
                                    typeof value === 'string' ? value : JSON.stringify(value)
                                  }
                                  onChange={(event) =>
                                    setEditedArgs((prev) => ({
                                      ...prev,
                                      [key]: event.target.value,
                                    }))
                                  }
                                  className="h-8 w-full rounded-md border border-line bg-card px-2 font-mono text-xs text-ink outline-none focus:border-pine"
                                />
                              )}
                            </label>
                          ))
                        )}
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            disabled={isThinking}
                            onClick={() =>
                              submitSingleOrStage(index, {
                                type: 'edit',
                                edited_action: {
                                  name: req.name ?? '',
                                  args: editedArgs,
                                },
                              })
                            }
                            className="inline-flex h-8 items-center gap-1 rounded-lg bg-pine px-3 text-xs font-medium text-paper hover:bg-pine-soft disabled:opacity-60"
                          >
                            <Check size={12} />
                            {isMulti ? 'Save edit' : 'Submit edit'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingIndex(null)}
                            className="inline-flex h-8 items-center rounded-lg border border-line bg-card px-3 text-xs font-medium text-ink-soft hover:text-ink"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {!resolved && isRejecting && (
                      <div className="mt-2.5 space-y-2 rounded-md border border-line bg-paper p-2.5">
                        <input
                          type="text"
                          value={rejectReason}
                          onChange={(event) => setRejectReason(event.target.value)}
                          placeholder="Optional reason for rejecting"
                          className="h-8 w-full rounded-md border border-line bg-card px-2.5 text-xs text-ink outline-none placeholder:text-ink-soft/60 focus:border-pine"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={isThinking}
                            onClick={() => {
                              const trimmed = rejectReason.trim()
                              submitSingleOrStage(
                                index,
                                trimmed
                                  ? { type: 'reject', message: trimmed }
                                  : { type: 'reject' },
                              )
                            }}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-danger-border bg-danger-soft px-3 text-xs font-medium text-danger hover:bg-danger/10 disabled:opacity-60"
                          >
                            <X size={12} />
                            {isMulti ? 'Save reject' : 'Confirm reject'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectingIndex(null)}
                            className="inline-flex h-8 items-center rounded-lg border border-line bg-card px-3 text-xs font-medium text-ink-soft hover:text-ink"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {!resolved && !isEditing && !isRejecting && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {canApprove && (
                          <button
                            type="button"
                            disabled={
                              isThinking ||
                              updatingDishId !== null ||
                              (isPlaceOrder && cartLines.length === 0)
                            }
                            onClick={() =>
                              isPlaceOrder && cartEdited
                                ? submitSingleOrStage(index, {
                                    type: 'reject',
                                    message:
                                      'I updated my cart directly. Please call preview_order with the updated cart and ask me to confirm.',
                                  })
                                : submitSingleOrStage(index, { type: 'approve' })
                            }
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-pine px-3.5 text-xs font-medium text-paper transition-colors hover:bg-pine-soft disabled:opacity-60"
                          >
                            <Check size={12} />
                            {isPlaceOrder
                              ? cartEdited
                                ? 'Refresh preview'
                                : 'Place order'
                              : isCancelOrder
                                ? 'Confirm cancel'
                                : 'Approve'}
                          </button>
                        )}
                        {isPlaceOrder && canReject && (
                          <button
                            type="button"
                            disabled={isThinking}
                            onClick={() =>
                              submitSingleOrStage(index, {
                                type: 'reject',
                                message: 'I want to edit this order before placing it.',
                              })
                            }
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-paper px-3 text-xs font-medium text-ink transition-colors hover:bg-mist hover:text-pine disabled:opacity-60"
                          >
                            <Pencil size={12} />
                            Edit order
                          </button>
                        )}
                        {!isOrderAction && canEdit && (
                          <button
                            type="button"
                            disabled={isThinking}
                            onClick={() => startEdit(index, req.args)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-paper px-3 text-xs font-medium text-ink transition-colors hover:bg-mist hover:text-pine disabled:opacity-60"
                          >
                            <Pencil size={12} />
                            Edit
                          </button>
                        )}
                        {canReject && (
                          <button
                            type="button"
                            disabled={isThinking}
                            onClick={() => startReject(index)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-danger-border bg-card px-3 text-xs font-medium text-danger transition-colors hover:bg-danger-soft disabled:opacity-60"
                          >
                            <X size={12} />
                            {isOrderAction ? 'Cancel' : 'Reject'}
                          </button>
                        )}
                        {staged && (
                          <span className="ml-auto font-mono text-[10.5px] font-medium text-pine">
                            Selected: {staged.type}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="mt-1 text-xs text-ink-soft">
              Genie is waiting for your approval to continue.
            </p>
          )}

          {resolved ? (
            <p className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-pine">
              <CheckCircle2 size={13} />
              Response sent
            </p>
          ) : isMulti ? (
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                disabled={isThinking || !allStaged}
                onClick={() =>
                  void respondToInterrupt(
                    messageId,
                    actionRequests.map((_, index) => stagedDecisions[index]),
                  )
                }
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-pine px-3.5 text-xs font-medium text-paper transition-colors hover:bg-pine-soft disabled:opacity-50"
              >
                <Check size={12} />
                Send responses ({Object.keys(stagedDecisions).length}/{actionRequests.length})
              </button>
            </div>
          ) : null}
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
