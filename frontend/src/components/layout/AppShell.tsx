import {
  CheckCircle2,
  Home as HomeIcon,
  MapPin,
  Menu,
  ReceiptText,
  ShoppingBag,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react'

import { FloatingGenie } from '@/components/genie/FloatingGenie'
import { cartCount, useCartStore } from '@/stores/cart-store'
import { useProfileStore } from '@/stores/profile-store'
import { useUiStore, type AppPage } from '@/stores/ui-store'

import { CartPage } from '@/pages/CartPage'
import { GeniePage } from '@/pages/GeniePage'
import { HomePage } from '@/pages/HomePage'
import { OrdersPage } from '@/pages/OrdersPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { Sidebar } from './Sidebar'
import { ThemeToggle } from './ThemeToggle'

const pageMeta: Record<AppPage, { label: string; icon: typeof HomeIcon }> = {
  home: { label: 'Home', icon: HomeIcon },
  genie: { label: 'Genie', icon: Sparkles },
  cart: { label: 'Cart', icon: ShoppingBag },
  orders: { label: 'Orders', icon: ReceiptText },
  profile: { label: 'Profile', icon: UserRound },
}

export function AppShell() {
  const activePage = useUiStore((state) => state.activePage)
  const setActivePage = useUiStore((state) => state.setActivePage)
  const mobileNavOpen = useUiStore((state) => state.mobileNavOpen)
  const setMobileNavOpen = useUiStore((state) => state.setMobileNavOpen)
  const toast = useUiStore((state) => state.toast)
  const dismissToast = useUiStore((state) => state.dismissToast)
  const cartItems = useCartStore((state) => cartCount(state.lines))
  const profileName = useProfileStore((state) => state.name)
  const locality = useProfileStore((state) => state.locality)
  const city = useProfileStore((state) => state.city)
  const initial = profileName.trim().charAt(0).toUpperCase() || 'A'

  const meta = pageMeta[activePage]
  const PageIcon = meta.icon

  return (
    <div className="app-ambient flex h-dvh w-full overflow-hidden text-ink">
      <div className="hidden lg:flex">
        <Sidebar />
      </div>

      {mobileNavOpen && (
        <div className="fade-in fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-ink/35 backdrop-blur-[2px]"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation overlay"
          />
          <div className="drawer-in absolute inset-y-0 left-0 shadow-[24px_0_60px_-30px_rgba(23,23,21,0.5)]">
            <Sidebar mobile />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 bg-paper/75 px-4 shadow-soft backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="flex size-10 items-center justify-center rounded-full bg-card text-ink shadow-soft transition hover:bg-mist lg:hidden"
              aria-label="Open navigation"
            >
              <Menu size={19} />
            </button>
            <div className="flex items-center gap-2 lg:hidden">
              <span className="flex size-8 items-center justify-center rounded-xl bg-pine font-display text-lg leading-none font-bold text-paper">
                t
              </span>
              <span className="font-display text-lg leading-none font-bold tracking-[-0.03em]">
                twiggy
              </span>
            </div>
            <div key={activePage} className="fade-in hidden items-center gap-2.5 lg:flex">
              <span className="flex size-8 items-center justify-center rounded-xl bg-card text-pine shadow-soft">
                <PageIcon size={16} />
              </span>
              <span className="font-display text-[19px] font-bold tracking-[-0.02em]">
                {meta.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full bg-card px-3.5 py-2 text-xs font-medium text-ink-soft shadow-soft sm:inline-flex">
              <MapPin size={13} className="text-pine" />
              {locality}, {city}
            </span>
            <span className="hidden items-center gap-1.5 rounded-full bg-mist px-3.5 py-2 text-xs font-semibold text-pine md:inline-flex">
              <span className="size-1.5 rounded-full bg-online" />
              MCP connected
            </span>
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setActivePage('cart')}
              className="relative flex size-10 items-center justify-center rounded-full bg-card text-ink shadow-soft transition hover:bg-mist lg:hidden"
              aria-label="Open cart"
            >
              <ShoppingBag size={18} />
              {cartItems > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber px-1 text-[10px] font-semibold text-[#1c1408]">
                  {cartItems}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActivePage('profile')}
              className="hidden size-10 items-center justify-center rounded-full bg-pine font-display text-sm font-bold text-paper transition hover:bg-pine-soft lg:flex"
              aria-label="Open profile"
            >
              {initial}
            </button>
          </div>
        </header>

        <main className="relative min-h-0 flex-1 overflow-hidden">
          <div key={activePage} className="page-enter h-full">
            {activePage === 'home' && <HomePage />}
            {activePage === 'genie' && <GeniePage />}
            {activePage === 'cart' && <CartPage />}
            {activePage === 'orders' && <OrdersPage />}
            {activePage === 'profile' && <ProfilePage />}
          </div>
        </main>
      </div>

      {activePage === 'home' && <FloatingGenie />}

      {toast && (
        <div
          className="msg-in fixed bottom-5 left-1/2 z-[80] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2.5 rounded-full bg-card px-4 py-2.5 text-sm font-medium text-ink shadow-float"
          role="status"
        >
          <CheckCircle2 size={16} className="shrink-0 text-pine" />
          <span className="truncate">{toast}</span>
          <button
            type="button"
            onClick={dismissToast}
            className="ml-1 flex size-5 items-center justify-center rounded-full text-ink-soft transition hover:bg-paper hover:text-ink"
            aria-label="Dismiss notification"
          >
            <X size={13} />
          </button>
        </div>
      )}
    </div>
  )
}
