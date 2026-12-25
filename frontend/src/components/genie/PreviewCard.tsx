import { useState } from 'react'
import { Check, Minus, Plus, Trash2, X } from 'lucide-react'

import type { OrderPreview } from '@/api/schemas/commerce'
import { useCartStore } from '@/stores/cart-store'
import { useGenieStore } from '@/stores/genie-store'
import { formatRupees } from '@/lib/utils'

export function PreviewCard({
  messageId,
  preview,
  resolved,
}: {
  messageId: string
  preview: OrderPreview
  resolved?: boolean
}) {
  const sendPrompt = useGenieStore((state) => state.sendPrompt)
  const refreshPreview = useGenieStore((state) => state.refreshPreview)
  const isThinking = useGenieStore((state) => state.isThinking)
  const incrementCart = useCartStore((state) => state.increment)
  const decrementCart = useCartStore((state) => state.decrement)
  const removeCartLine = useCartStore((state) => state.removeLine)
  const [busyDishId, setBusyDishId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleEdit = async (
    dishId: string,
    action: () => Promise<{ ok: boolean; error?: string }>,
  ) => {
    setBusyDishId(dishId)
    setError(null)
    try {
      const result = await action()
      if (!result.ok) {
        setError(result.error ?? 'Could not update cart. Please try again.')
        return
      }
      await refreshPreview(messageId)
    } finally {
      setBusyDishId(null)
    }
  }

  if (resolved) {
    return (
      <div className="mt-2.5 rounded-[8px] bg-mist px-3.5 py-2.5 text-xs text-ink-soft">
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium text-ink">{preview.restaurant_name}</span>
          <span className="font-mono text-[10.5px]">
            {formatRupees(preview.total_amount)} · ETA {preview.eta_mins} min
          </span>
        </div>
      </div>
    )
  }

  const busy = isThinking || busyDishId !== null

  return (
    <div className="mt-3 rounded-[8px] bg-card p-3.5 text-xs text-ink-soft">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold tracking-[-0.01em] text-ink">
            {preview.restaurant_name}
          </p>
          <p className="mt-0.5 text-[11px] text-ink-soft">
            Order preview · edit quantities, then confirm
          </p>
        </div>
        <span className="rounded bg-card px-1.5 py-0.5 font-mono text-[10.5px] text-ink-soft">
          #{preview.confirmation_id.slice(0, 8)}
        </span>
      </div>

      <ul className="mt-3 space-y-2.5">
        {preview.items.map((item) => {
          const itemBusy = busyDishId === item.dish_id
          return (
            <li
              key={item.id}
              className="flex items-center justify-between gap-2 py-1"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] font-medium text-ink">{item.dish_name}</p>
                <p className="mt-0.5 text-[10.5px]">
                  {formatRupees(item.unit_price)} each
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <div className="inline-flex items-center rounded-[6px] bg-mist">
                  <button
                    type="button"
                    disabled={busy}
                    aria-label={`Decrease quantity of ${item.dish_name}`}
                    onClick={() =>
                      void handleEdit(item.dish_id, () => decrementCart(item.dish_id))
                    }
                    className="flex size-7 items-center justify-center text-ink-soft transition hover:text-ink disabled:opacity-50"
                  >
                    <Minus size={12} />
                  </button>
                  <span className="min-w-[1.4rem] text-center font-mono text-[11px] text-ink">
                    {itemBusy ? '…' : item.quantity}
                  </span>
                  <button
                    type="button"
                    disabled={busy}
                    aria-label={`Increase quantity of ${item.dish_name}`}
                    onClick={() =>
                      void handleEdit(item.dish_id, () => incrementCart(item.dish_id))
                    }
                    className="flex size-7 items-center justify-center text-ink-soft transition hover:text-ink disabled:opacity-50"
                  >
                    <Plus size={12} />
                  </button>
                </div>
                <span className="w-14 text-right font-mono text-[11px] font-medium text-ink">
                  {formatRupees(item.line_total)}
                </span>
                <button
                  type="button"
                  disabled={busy}
                  aria-label={`Remove ${item.dish_name}`}
                  onClick={() =>
                    void handleEdit(item.dish_id, () => removeCartLine(item.dish_id))
                  }
                  className="flex size-7 items-center justify-center rounded text-ink-soft transition hover:bg-danger-soft hover:text-danger disabled:opacity-50"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </li>
          )
        })}
      </ul>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5 text-xs font-semibold text-ink">
        <span>Total · ETA {preview.eta_mins} min</span>
        <span className="font-mono">{formatRupees(preview.total_amount)}</span>
      </div>

      {preview.requires_high_value_confirm && (
        <p className="mt-2.5 rounded-[6px] bg-warn-soft px-2.5 py-2 text-[11px] text-warn">
          {preview.confirmed_once
            ? `Final confirmation required: this order exceeds ${formatRupees(preview.high_value_threshold)}. Confirm once more to place the order.`
            : `This order exceeds ${formatRupees(preview.high_value_threshold)}. You’ll be asked to confirm a second time before it is placed.`}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-2 rounded bg-danger-soft px-2 py-1 text-[11px] text-danger"
        >
          {error}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy || preview.items.length === 0}
          onClick={() => void sendPrompt('yes')}
          className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-pine px-3.5 text-xs font-semibold text-paper transition hover:bg-pine-soft disabled:opacity-50"
        >
          <Check size={13} />
          {preview.requires_high_value_confirm
            ? preview.confirmed_once
              ? 'Confirm again to place order'
              : 'Confirm high-value order'
            : 'Confirm order'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void sendPrompt('no')}
          className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-mist px-3 text-xs font-medium text-ink-soft transition hover:bg-mist hover:text-ink disabled:opacity-50"
        >
          <X size={13} />
          Not now
        </button>
      </div>
    </div>
  )
}
