import { cn } from '@/lib/utils'

export function RobotAvatar({
  size = 36,
  className,
  variant = 'full',
}: {
  size?: number
  className?: string
  variant?: 'full' | 'compact'
}) {
  if (variant === 'compact') {
    return (
      <span
        className={cn('flex items-center justify-center', className)}
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 64 64" width={size} height={size} fill="none">
          <circle cx="32" cy="8" r="4" fill="#c98a2b" />
          <path d="M32 12v8" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
          <rect
            x="9"
            y="19"
            width="46"
            height="35"
            rx="15"
            fill="currentColor"
            opacity="0.14"
          />
          <rect
            x="9"
            y="19"
            width="46"
            height="35"
            rx="15"
            stroke="currentColor"
            strokeWidth="3.2"
          />
          <rect x="19" y="28" width="26" height="16" rx="8" fill="currentColor" />
          <circle cx="26" cy="36" r="2.5" fill="#f5f5f2" />
          <circle cx="38" cy="36" r="2.5" fill="#f5f5f2" />
          <path
            d="M27.5 41.2c2.6 1.8 6.4 1.8 9 0"
            stroke="#f5f5f2"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <rect x="3.5" y="30" width="5.5" height="11" rx="2.75" fill="#c98a2b" />
          <rect x="55" y="30" width="5.5" height="11" rx="2.75" fill="#c98a2b" />
        </svg>
      </span>
    )
  }

  return (
    <span
      className={cn('inline-flex items-center justify-center', className)}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" width={size} height={size} fill="none">
        <circle cx="32" cy="8" r="4.2" fill="#c98a2b" />
        <path d="M32 12.5V19" stroke="#16543f" strokeWidth="3.4" strokeLinecap="round" />
        <rect x="9" y="19" width="46" height="35" rx="15" fill="#ffffff" />
        <rect
          x="9"
          y="19"
          width="46"
          height="35"
          rx="15"
          stroke="#16543f"
          strokeWidth="3.2"
        />
        <rect x="19" y="28" width="26" height="16" rx="8" fill="#16543f" />
        <circle cx="26" cy="36" r="2.5" fill="#d7ebe1" />
        <circle cx="38" cy="36" r="2.5" fill="#d7ebe1" />
        <path
          d="M27.5 41.2c2.6 1.8 6.4 1.8 9 0"
          stroke="#f5f5f2"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <rect x="3.5" y="30" width="5.5" height="11" rx="2.75" fill="#c98a2b" />
        <rect x="55" y="30" width="5.5" height="11" rx="2.75" fill="#c98a2b" />
      </svg>
    </span>
  )
}
