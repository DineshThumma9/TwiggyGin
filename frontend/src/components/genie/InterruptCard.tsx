import { useState } from 'react'
import {
  Check,
  CheckCircle2,
  Minus,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react'

import type { ChatDecision, ChatInterruptPayload } from '@/api/endpoints/chat'
import { useCartStore } from '@/stores/cart-store'
import { useGenieStore } from '@/stores/genie-store'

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

export function InterruptCard({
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
  const [cartEditError, setCartEditError] = useState<string | null>(null)
  const [updatingDishId, setUpdatingDishId] = useState<string | null>(null)
  const cartTotal = cartLines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0)

  const handleCartEdit = async (
    dishId: string,
    action: () => Promise<{ ok: boolean; error?: string }>,
  ) => {
    setUpdatingDishId(dishId)
    setCartEditError(null)
    try {
      const res = await action()
      if (res.ok) {
        setCartEdited(true)
      } else {
        setCartEditError(res.error ?? 'Could not update cart. Please try again.')
      }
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
                        {cartEditError && (
                          <p
                            role="alert"
                            className="mt-2 rounded border border-danger/30 bg-danger-soft px-2 py-1 text-[11px] text-danger"
                          >
                            {cartEditError}
                          </p>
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
