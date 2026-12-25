import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown } from 'lucide-react'

import { cn } from '@/lib/utils'

export function CitySelect({
  id,
  value,
  options,
  onChange,
  disabled = false,
  icon,
  ariaLabel = 'Select city',
  triggerClassName,
  menuClassName,
}: {
  id?: string
  value: string
  options: readonly string[]
  onChange: (nextCity: string) => void
  disabled?: boolean
  icon?: ReactNode
  ariaLabel?: string
  triggerClassName?: string
  menuClassName?: string
}) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'flex w-full cursor-pointer items-center justify-between gap-2 transition disabled:cursor-not-allowed disabled:opacity-60',
          triggerClassName,
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {icon}
          <span className="truncate">{value}</span>
        </span>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={cn('shrink-0 text-ink-soft transition-transform duration-150', open && 'rotate-180')}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          className={cn(
            'absolute top-full left-0 z-30 mt-1.5 w-full min-w-[172px] rounded-[8px] border border-line bg-card p-1 shadow-lg',
            menuClassName,
          )}
        >
          {options.map((option) => {
            const active = option === value
            return (
              <li key={option}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(option)
                    setOpen(false)
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center justify-between rounded-[6px] px-2.5 py-2 text-left text-[13px] leading-[18px] transition',
                    active
                      ? 'bg-pine/15 font-semibold text-online'
                      : 'font-medium text-ink hover:bg-mist',
                  )}
                >
                  <span>{option}</span>
                  {active && <Check size={14} className="shrink-0 text-online" />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
