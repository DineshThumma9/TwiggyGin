import { useEffect } from 'react'
import {
  Bot,
  Compass,
  House,
  LogIn,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ReceiptText,
  ShoppingBag,
  UserRound,
  X,
} from 'lucide-react'

import { ThemeToggle } from './ThemeToggle'
import { handleAppLinkClick, navigate } from '@/lib/navigation'
import { useAuthStore } from '@/stores/auth-store'
import { cartCount, useCartStore } from '@/stores/cart-store'
import { useProfileStore } from '@/stores/profile-store'
import { useUiStore, type AppPage } from '@/stores/ui-store'
import { cn } from '@/lib/utils'

const navItems: {
  id: AppPage
  label: string
  icon: typeof House
}[] = [
  { id: 'home', label: 'Home', icon: House },
  { id: 'orders', label: 'Orders', icon: ReceiptText },
]

const lowerNavItems: { id: AppPage; label: string; icon: typeof House }[] = [
  { id: 'cart', label: 'Cart', icon: ShoppingBag },
  { id: 'profile', label: 'Profile', icon: UserRound },
]

export function Sidebar({ mobile = false }: { mobile?: boolean }) {
  const activePage = useUiStore((state) => state.activePage)
  const collapsed = useUiStore((state) => state.sidebarCollapsed)
  const setActivePage = useUiStore((state) => state.setActivePage)
  const toggleSidebar = useUiStore((state) => state.toggleSidebar)
  const setMobileNavOpen = useUiStore((state) => state.setMobileNavOpen)
  const cartItems = useCartStore((state) => cartCount(state.lines))
  const profileName = useProfileStore((state) => state.name)
  const locality = useProfileStore((state) => state.locality)
  const city = useProfileStore((state) => state.city)
  const isAuthenticated = useAuthStore((state) => state.status === 'authenticated')
  const signOut = useAuthStore((state) => state.signOut)

  useEffect(() => {
    if (mobile) return
    const openGenie = (event: KeyboardEvent) => {
      if (event.metaKey && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setActivePage('genie')
      }
    }
    window.addEventListener('keydown', openGenie)
    return () => window.removeEventListener('keydown', openGenie)
  }, [mobile, setActivePage])

  const isCollapsed = collapsed && !mobile
  const navButton = 'flex h-9 items-center rounded-[6px] text-[13px] font-medium transition-colors'
  const navWidth = isCollapsed ? 'mx-auto w-9 justify-center' : 'w-full gap-2 px-2'
  const activeStyle = 'border border-line bg-mist text-ink'
  const inactiveStyle = 'text-ink-soft hover:bg-card hover:text-ink'
  const initial = profileName.trim().charAt(0).toUpperCase() || 'A'

  const handleAuthAction = () => {
    if (isAuthenticated) {
      signOut()
    }
    if (mobile) setMobileNavOpen(false)
    navigate('/login')
  }

  const go = (page: AppPage) => {
    setActivePage(page)
    if (mobile) setMobileNavOpen(false)
  }

  return (
    <aside
      className={cn(
        'relative flex h-full shrink-0 flex-col bg-sidebar transition-[width] duration-200 ease-out',
        mobile ? 'w-[264px]' : isCollapsed ? 'w-[68px]' : 'w-[224px]',
      )}
    >
      <div
        className={cn(
          'flex h-14 shrink-0 items-center',
          isCollapsed ? 'justify-center px-2' : 'gap-2 px-5',
        )}
      >
        <button
          type="button"
          onClick={() => go('home')}
          className="flex min-w-0 items-center gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-pine/35"
          aria-label="Twiggy home"
        >
          <span className="flex size-6 shrink-0 items-center justify-center rounded-[6px] bg-pine text-[13px] font-medium text-white">
            t
          </span>
          {!isCollapsed && (
            <span className="text-[15px] leading-5 font-semibold text-ink">
              twiggy
            </span>
          )}
        </button>

        {!isCollapsed && (
          <div className="ml-auto flex items-center">
            {mobile ? (
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="flex size-8 items-center justify-center rounded-lg text-ink-soft transition-colors hover:bg-paper hover:text-ink"
                aria-label="Close navigation"
              >
                <X size={16} />
              </button>
            ) : (
              <button
                type="button"
                onClick={toggleSidebar}
                className="flex size-8 items-center justify-center rounded-lg text-ink-soft transition-colors hover:bg-paper hover:text-ink"
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
              >
                <PanelLeftClose size={16} />
              </button>
            )}
          </div>
        )}
      </div>

      {isCollapsed && (
        <button
          type="button"
          onClick={toggleSidebar}
          className="mx-auto mt-2 flex size-9 items-center justify-center rounded-lg text-ink-soft transition-colors hover:bg-paper hover:text-ink"
          aria-label="Expand sidebar"
          title="Expand sidebar"
        >
          <PanelLeftOpen size={16} />
        </button>
      )}

      <nav className="flex-1 overflow-y-auto px-4 py-2 app-scrollbar" aria-label="Main">
        {!isCollapsed && (
          <p className="px-2 pb-2 text-xs font-medium text-ink-soft">Workspace</p>
        )}
        <div className="flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = activePage === item.id || (item.id === 'home' && (activePage === 'restaurant' || activePage === 'search'))
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                title={isCollapsed ? item.label : undefined}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  navButton,
                  navWidth,
                  active ? activeStyle : inactiveStyle,
                )}
              >
                <Icon size={17} strokeWidth={1.75} />
                {!isCollapsed && <span>{item.label}</span>}
              </button>
            )
          })}

          <button
            type="button"
            onClick={() => go('genie')}
            title={isCollapsed ? 'Genie — ordering agent' : undefined}
            aria-current={activePage === 'genie' ? 'page' : undefined}
            aria-keyshortcuts="Meta+K"
            className={cn(
              navButton,
              navWidth,
              activePage === 'genie' ? activeStyle : inactiveStyle,
            )}
          >
            <Bot size={17} className="text-online" />
            {!isCollapsed && (
              <>
                <span>Genie</span>
                <kbd className="ml-auto font-mono text-xs text-ink-soft">⌘K</kbd>
              </>
            )}
          </button>

          {lowerNavItems.map((item) => {
            const Icon = item.icon
            const active = activePage === item.id
            const badge = item.id === 'cart' ? cartItems : 0
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                title={isCollapsed ? item.label : undefined}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  navButton,
                  navWidth,
                  'relative',
                  active ? activeStyle : inactiveStyle,
                )}
              >
                <Icon size={17} strokeWidth={1.75} />
                {!isCollapsed && <span>{item.label}</span>}
                {badge > 0 && (
                  <span
                    className={cn(
                      'flex items-center justify-center rounded-[6px] border border-line bg-mist font-medium text-ink tabular-nums',
                      isCollapsed
                        ? 'absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 text-[9px]'
                        : 'ml-auto h-[22px] min-w-5 px-1.5 text-xs',
                    )}
                  >
                    {badge}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </nav>

      <div className="shrink-0 p-3">
        <div className={cn('mb-3 flex items-center', isCollapsed ? 'justify-center' : 'justify-between px-2')}>
          {!isCollapsed && <span className="text-xs font-medium text-ink-soft">Theme</span>}
          <ThemeToggle className="size-9 bg-transparent" />
        </div>
        <button
          type="button"
          onClick={() => go('profile')}
          title={isCollapsed ? `${profileName} · ${locality}` : undefined}
          className={cn(
            'flex items-center rounded-lg transition-colors hover:bg-paper',
            isCollapsed ? 'mx-auto size-9 justify-center' : 'w-full gap-2.5 px-2 py-1.5 text-left',
          )}
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-[6px] border border-line bg-mist text-xs font-medium text-ink">
            {initial}
          </span>
          {!isCollapsed && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium text-ink">{profileName}</span>
              <span className="block truncate text-xs text-ink-soft">
                {locality}, {city}
              </span>
            </span>
          )}
        </button>

        {!isAuthenticated && (
          <a
            href="/landing"
            onClick={(event) => {
              if (mobile) setMobileNavOpen(false)
              handleAppLinkClick(event, '/landing')
            }}
            title={isCollapsed ? 'Product tour' : undefined}
            aria-label="Product tour"
            className={cn(
              'mt-1.5 flex h-9 items-center rounded-lg text-xs font-medium text-ink-soft transition-colors hover:bg-card hover:text-ink',
              isCollapsed ? 'mx-auto w-9 justify-center' : 'w-full gap-2 px-2.5',
            )}
          >
            <Compass size={15} />
            {!isCollapsed && <span>About Twiggy</span>}
          </a>
        )}

        <button
          type="button"
          onClick={handleAuthAction}
          title={isCollapsed ? (isAuthenticated ? 'Sign out' : 'Sign in') : undefined}
          aria-label={isAuthenticated ? 'Sign out' : 'Sign in'}
          className={cn(
            'mt-1.5 flex h-9 items-center rounded-lg text-xs font-medium transition-colors',
            isAuthenticated
              ? 'text-danger hover:bg-danger-soft'
              : 'text-ink-soft hover:bg-card hover:text-ink',
            isCollapsed ? 'mx-auto w-9 justify-center' : 'w-full gap-2 px-2.5',
          )}
        >
          {isAuthenticated ? <LogOut size={15} /> : <LogIn size={15} />}
          {!isCollapsed && <span>{isAuthenticated ? 'Sign out' : 'Sign in'}</span>}
        </button>
      </div>
    </aside>
  )
}
