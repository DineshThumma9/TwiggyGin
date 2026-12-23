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
        <button
          type="button"
          onClick={toggleOpen}
          className="flex h-12 items-center gap-2 rounded-full border border-pine bg-pine px-4 text-sm font-medium text-paper shadow-float transition-colors hover:bg-pine-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine/40"
          aria-label="Open Genie chat"
          aria-expanded={false}
        >
          <RobotAvatar size={24} />
          <span>Ask Genie</span>
        </button>
      </div>
    )
  }

  return (
    <div
      role="dialog"
      aria-label="Genie chat"
      className="fixed inset-x-3 bottom-3 z-50 flex h-[min(620px,calc(100dvh-5rem))] flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-float sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[400px]"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line bg-paper px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <RobotAvatar size={24} />
          <div className="min-w-0">
            <p className="text-sm leading-tight font-medium text-ink">Genie</p>
            <p className="flex items-center gap-1.5 text-[11px] text-ink-soft">
              <span className="size-1.5 rounded-full bg-online" />
              MCP tools ready
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={resetChat}
            className="flex size-8 items-center justify-center rounded-lg text-ink-soft transition-colors hover:bg-card hover:text-ink"
            aria-label="Start a new Genie chat"
            title="New chat"
          >
            <RotateCcw size={14} />
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="flex size-8 items-center justify-center rounded-lg text-ink-soft transition-colors hover:bg-card hover:text-ink"
            aria-label="Close Genie chat"
          >
            <X size={16} />
          </button>
        </div>
      </div>
      <div className="min-h-0 flex-1">
        <GenieChat variant="floating" />
      </div>
    </div>
  )
}
