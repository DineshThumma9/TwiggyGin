import { useState } from 'react'
import {
  CheckCircle2,
  ChevronDown,
  Loader2,
  Pencil,
  Terminal,
  XCircle,
} from 'lucide-react'

import type { GenieMessage } from '@/stores/genie-store'
import { cn } from '@/lib/utils'

function parseDuration(duration: string) {
  const match = duration.match(/(\d+)/)
  return match ? Number(match[1]) : 0
}

function getUserEditLabel(
  call: NonNullable<GenieMessage['toolCalls']>[number],
): string | null {
  if (!call.done || call.ok) return null
  const detail = call.detail || ''
  if (!/user rejected the tool call/i.test(detail)) return null
  if (/updated my cart/i.test(detail)) return 'Cart updated — refreshing preview'
  if (/edit this order/i.test(detail)) return 'Paused to edit order'
  return 'Cancelled by you'
}

export function ToolCallsCard({ calls }: { calls: GenieMessage['toolCalls'] }) {
  const [open, setOpen] = useState(true)
  if (!calls || calls.length === 0) return null
  const completedCount = calls.filter((call) => call.done).length
  const totalMs = calls.reduce((sum, call) => sum + parseDuration(call.duration), 0)

  return (
    <div className="mt-3 overflow-hidden rounded-[8px] bg-card">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition hover:bg-mist"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 text-xs font-medium text-ink">
          <Terminal size={14} className="text-ink-soft" />
          Tool calls
        </span>
        <span className="flex items-center gap-2 text-xs text-ink-soft">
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
        <div className="divide-y divide-line border-t border-line">
          {calls.map((call) => {
            const userEditLabel = getUserEditLabel(call)
            return (
              <div
                key={call.id}
                className="flex items-center gap-2 px-3 py-1 text-xs"
              >
                {!call.done ? (
                  <Loader2 size={13} className="shrink-0 animate-spin text-pine" />
                ) : call.ok ? (
                  <CheckCircle2 size={14} className="shrink-0 text-online" />
                ) : userEditLabel ? (
                  <Pencil size={13} className="shrink-0 text-warn" />
                ) : (
                  <XCircle size={13} className="shrink-0 text-danger" />
                )}
                <span className="max-w-[60%] shrink-0 truncate font-mono font-medium text-ink">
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
                <span className="shrink-0 text-right font-mono text-ink-soft">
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
