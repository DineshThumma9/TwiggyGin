import { cn } from '@/lib/utils'

/**
 * Vegetarian mark rendered without a border: a soft tonal tile with a solid dot.
 * `tone="light"` is for use on dark/pine surfaces.
 */
export function VegMark({
  className,
  tone = 'green',
}: {
  className?: string
  tone?: 'green' | 'light'
}) {
  return (
    <span
      className={cn(
        'inline-flex size-3.5 shrink-0 items-center justify-center rounded-[4px]',
        tone === 'green' ? 'bg-online/20' : 'bg-paper/20',
        className,
      )}
      aria-hidden="true"
    >
      <span
        className={cn(
          'size-1.5 rounded-full',
          tone === 'green' ? 'bg-online' : 'bg-[#a7e0bf]',
        )}
      />
    </span>
  )
}
