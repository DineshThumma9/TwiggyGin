import {
  ChevronRight,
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

import { RobotAvatar } from '@/components/genie/RobotAvatar'
import { navigate } from '@/lib/navigation'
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
  const isAuthenticated = useProfileStore((state) => state.isAuthenticated)
  const signOut = useAuthStore((state) => state.signOut)

  const isCollapsed = collapsed && !mobile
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
        'relative flex h-full shrink-0 flex-col bg-sidebar shadow-[10px_0_36px_-28px_rgba(22,84,63,0.42)] transition-[width] duration-300 ease-out dark:shadow-[10px_0_36px_-24px_rgba(0,0,0,0.75)]',
        mobile ? 'w-[278px]' : isCollapsed ? 'w-[84px]' : 'w-[256px]',
      )}
    >
      <div
        className={cn(
          'flex h-16 shrink-0 items-center',
          isCollapsed ? 'justify-center px-3' : 'gap-2.5 px-4',
        )}
      >
        <button
          type="button"
          onClick={() => go('home')}
          className="flex min-w-0 items-center gap-2.5 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-pine/35"
          aria-label="Twiggy home"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-[14px] bg-pine font-display text-[22px] leading-none font-bold text-paper">
            t
          </span>
          {!isCollapsed && (
            <span className="flex min-w-0 items-center gap-2">
              <span className="font-display text-[22px] leading-none font-bold tracking-[-0.04em] text-ink">
                twiggy
              </span>
              <span className="rounded-full bg-mist px-2 py-0.5 text-[10px] font-semibold text-pine">
                Genie
              </span>
            </span>
          )}
        </button>

        {!isCollapsed && (
          <div className="ml-auto flex items-center gap-1">
            {mobile ? (
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="flex size-9 items-center justify-center rounded-full text-ink-soft transition hover:bg-paper hover:text-ink"
                aria-label="Close navigation"
              >
                <X size={18} />
              </button>
            ) : (
              <button
                type="button"
                onClick={toggleSidebar}
                className="flex size-9 items-center justify-center rounded-full text-ink-soft transition hover:bg-paper hover:text-ink"
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
              >
                <PanelLeftClose size={18} />
              </button>
            )}
          </div>
        )}
      </div>

      {isCollapsed && (
        <button
          type="button"
          onClick={toggleSidebar}
          className="absolute top-[18px] -right-3 z-10 flex size-7 items-center justify-center rounded-full bg-card text-ink-soft shadow-card transition duration-200 hover:scale-105 hover:bg-mist hover:text-pine"
          aria-label="Expand sidebar"
          title="Expand sidebar"
        >
          <PanelLeftOpen size={14} />
        </button>
      )}

      <nav className="flex-1 overflow-y-auto px-3 py-4 app-scrollbar" aria-label="Main">
        {!isCollapsed && (
          <p className="px-3 pb-2 text-[11px] font-semibold text-ink-soft/75">Order food</p>
        )}
        <div className="flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = activePage === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                title={isCollapsed ? item.label : undefined}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center rounded-2xl text-sm font-medium transition-all duration-200',
                  isCollapsed
                    ? 'mx-auto size-12 justify-center'
                    : 'w-full gap-3 px-3 py-2.5',
                  active
                    ? 'bg-mist font-semibold text-pine'
                    : 'text-ink-soft hover:bg-paper hover:text-ink',
                )}
              >
                <Icon size={18} strokeWidth={active ? 2.2 : 1.9} />
                {!isCollapsed && <span>{item.label}</span>}
              </button>
            )
          })}

          <button
            type="button"
            onClick={() => go('genie')}
            title={isCollapsed ? 'Genie — AI ordering agent' : undefined}
            aria-current={activePage === 'genie' ? 'page' : undefined}
            className={cn(
              'group bg-pine text-paper transition-all duration-200 hover:-translate-y-0.5 hover:bg-pine-soft',
              isCollapsed
                ? 'mx-auto my-2 flex size-12 items-center justify-center rounded-2xl shadow-[0_14px_26px_-16px_rgba(22,84,63,0.9)]'
                : 'my-2 flex w-full items-center gap-3 rounded-[22px] px-3 py-3 text-left shadow-[0_16px_30px_-20px_rgba(22,84,63,0.85)]',
              activePage === 'genie' && 'bg-pine-deep shadow-[0_18px_36px_-16px_rgba(22,84,63,0.7)] dark:bg-pine dark:shadow-[0_18px_36px_-14px_rgba(143,203,178,0.45)]',
            )}
          >
            <span
              className={cn(
                'flex shrink-0 items-center justify-center rounded-2xl bg-paper/10',
                isCollapsed ? 'size-10' : 'size-10',
              )}
            >
              <RobotAvatar size={isCollapsed ? 26 : 28} />
            </span>
            {!isCollapsed && (
              <>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[15px] leading-tight font-bold tracking-[-0.01em]">
                    Genie
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] font-medium text-mist/80">
                    Your AI ordering agent
                  </span>
                </span>
                <ChevronRight
                  size={16}
                  className="text-mist/75 transition group-hover:translate-x-0.5"
                />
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
                  'relative flex items-center rounded-2xl text-sm font-medium transition-all duration-200',
                  isCollapsed
                    ? 'mx-auto size-12 justify-center'
                    : 'w-full gap-3 px-3 py-2.5',
                  active
                    ? 'bg-mist font-semibold text-pine'
                    : 'text-ink-soft hover:bg-paper hover:text-ink',
                )}
              >
                <Icon size={18} strokeWidth={active ? 2.2 : 1.9} />
                {!isCollapsed && <span>{item.label}</span>}
                {badge > 0 && (
                  <span
                    className={cn(
                      'flex items-center justify-center rounded-full bg-amber font-semibold text-[#1c1408]',
                      isCollapsed
                        ? 'absolute top-1 right-1 h-4 min-w-4 px-1 text-[9px]'
                        : 'ml-auto h-5 min-w-5 px-1.5 text-[10px]',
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

      <div className="shrink-0 bg-paper/60 p-3">
        {!isCollapsed && (
          <div className="mb-2.5 flex items-center gap-2 px-2 text-[11px] font-medium text-ink-soft">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-online opacity-50" />
              <span className="relative inline-flex size-2 rounded-full bg-online" />
            </span>
            MCP tools connected
          </div>
        )}
        <button
          type="button"
          onClick={() => go('profile')}
          title={isCollapsed ? `${profileName} · ${locality}` : undefined}
          className={cn(
            'flex items-center rounded-2xl bg-paper transition hover:bg-mist/70',
            isCollapsed ? 'mx-auto size-12 justify-center' : 'w-full gap-2.5 px-3 py-2.5 text-left',
          )}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-pine font-display text-sm font-bold text-paper">
            {initial}
          </span>
          {!isCollapsed && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-ink">{profileName}</span>
              <span className="block truncate text-[11px] text-ink-soft">
                {locality}, {city}
              </span>
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={handleAuthAction}
          title={isCollapsed ? (isAuthenticated ? 'Log out' : 'Sign in') : undefined}
          aria-label={isAuthenticated ? 'Log out' : 'Sign in'}
          className={cn(
            'mt-2 flex items-center rounded-2xl text-xs font-semibold transition',
            isAuthenticated
              ? 'text-danger hover:bg-danger-soft'
              : 'text-pine hover:bg-mist',
            isCollapsed ? 'mx-auto size-10 justify-center' : 'w-full gap-2.5 px-3 py-2',
          )}
        >
          {isAuthenticated ? <LogOut size={15} /> : <LogIn size={15} />}
          {!isCollapsed && <span>{isAuthenticated ? 'Log out' : 'Sign in'}</span>}
        </button>
      </div>
    </aside>
  )
}
