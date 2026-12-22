import { RotateCcw, X } from 'lucide-react'

import { RobotAvatar } from './RobotAvatar'
import { GenieChat } from './GenieChat'
import { useGenieStore } from '@/stores/genie-store'
import { useUiStore } from '@/stores/ui-store'

export function FloatingGenie() {
  const open = useUiStore((state) => state.genieWindowOpen)
  const setOpen = useUiStore((state) => state.setGenieWindowOpen)
  const toggleOpen = useUiStore((state) => state.toggleGenieWindow)
  const resetChat = useGenieStore((state) => state.resetChat)

  if (!open) {
    return (
      <div className="fixed right-4 bottom-4 z-40 sm:right-6 sm:bottom-6">
        <span className="genie-pulse absolute inset-0 rounded-full bg-mist-deep" aria-hidden="true" />
        <span className="pointer-events-none absolute top-1/2 right-[72px] hidden -translate-y-1/2 items-center gap-1.5 rounded-full bg-card px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-pine shadow-card sm:flex">
          Ask Genie
        </span>
        <button
          type="button"
          onClick={toggleOpen}
          className="genie-float relative flex size-[60px] items-center justify-center rounded-full bg-pine text-paper shadow-[0_20px_40px_-18px_rgba(22,84,63,0.75)] transition hover:scale-[1.03] hover:bg-pine-soft focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mist-deep"
          aria-label="Open Genie chat"
          aria-expanded={false}
        >
          <RobotAvatar size={37} />
          <span className="absolute top-1.5 right-1.5 size-2.5 rounded-full bg-amber shadow-[0_0_0_2px_var(--pine)]" />
        </button>
      </div>
    )
  }

  return (
    <div
      role="dialog"
      aria-label="Genie chat"
      className="genie-window-in fixed inset-x-3 bottom-3 z-50 flex h-[min(620px,calc(100dvh-5rem))] flex-col overflow-hidden rounded-[28px] bg-card shadow-float sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[392px]"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 bg-paper/60 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-mist">
            <RobotAvatar size={28} />
          </span>
          <div className="min-w-0">
            <p className="font-display text-[17px] leading-tight font-bold tracking-[-0.02em] text-ink">
              Genie
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-soft">
              <span className="size-1.5 rounded-full bg-online" />
              Online · MCP tools ready
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={resetChat}
            className="flex size-9 items-center justify-center rounded-full text-ink-soft transition hover:bg-paper hover:text-pine"
            aria-label="Start a new Genie chat"
            title="New chat"
          >
            <RotateCcw size={15} />
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="flex size-9 items-center justify-center rounded-full text-ink-soft transition hover:bg-paper hover:text-ink"
            aria-label="Close Genie chat"
          >
            <X size={18} />
          </button>
        </div>
      </div>
      <div className="min-h-0 flex-1">
        <GenieChat variant="floating" />
      </div>
    </div>
  )
}
