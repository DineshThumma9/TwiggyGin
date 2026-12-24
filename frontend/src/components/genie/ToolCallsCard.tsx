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
