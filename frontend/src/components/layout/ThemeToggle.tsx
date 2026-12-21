import { Moon, Sun } from 'lucide-react'

import { useThemeStore } from '@/stores/theme-store'
import { cn } from '@/lib/utils'

export function ThemeToggle({ className }: { className?: string }) {
  const theme = useThemeStore((state) => state.theme)
  const toggleTheme = useThemeStore((state) => state.toggleTheme)
  const dark = theme === 'dark'

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={dark}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-card text-ink-soft shadow-soft transition duration-200 hover:bg-mist hover:text-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine/35',
        className,
      )}
    >
      <Sun
        size={17}
        className={cn(
          'absolute transition-all duration-300 ease-out',
          dark ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100',
        )}
      />
      <Moon
        size={17}
        className={cn(
          'absolute transition-all duration-300 ease-out',
          dark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0',
        )}
      />
    </button>
  )
}
