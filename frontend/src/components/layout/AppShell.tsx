import {
  CheckCircle2,
  Home as HomeIcon,
  MapPin,
  Menu,
  ReceiptText,
  ShoppingBag,
  Sparkles,
  Store,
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
import { RestaurantPage } from '@/pages/RestaurantPage'
import { Sidebar } from './Sidebar'
import { ThemeToggle } from './ThemeToggle'

const pageMeta: Record<AppPage, { label: string; icon: typeof HomeIcon }> = {
  home: { label: 'Home', icon: HomeIcon },
  restaurant: { label: 'Restaurant', icon: Store },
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
    <div className="flex h-dvh w-full overflow-hidden bg-paper text-ink">
      <div className="hidden lg:flex">
        <Sidebar />
      </div>

      {mobileNavOpen && (
        <div className="fade-in fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-ink/30"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation overlay"
          />
          <div className="drawer-in absolute inset-y-0 left-0 bg-sidebar">
            <Sidebar mobile />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 bg-card px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="flex size-9 items-center justify-center rounded-lg border border-line bg-card text-ink transition-colors hover:bg-paper lg:hidden"
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>
            <div className="flex items-center gap-2 lg:hidden">
              <span className="flex size-7 items-center justify-center rounded-lg bg-pine font-display text-base leading-none font-semibold text-paper">
                t
              </span>
              <span className="font-display text-base leading-none font-semibold tracking-[-0.02em]">
                twiggy
              </span>
            </div>
            <div key={activePage} className="hidden items-center gap-2 lg:flex">
              <PageIcon size={16} className="text-ink-soft" />
              <span className="text-sm font-medium text-ink">{meta.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-lg border border-line bg-paper px-2.5 py-1.5 text-xs text-ink-soft sm:inline-flex">
              <MapPin size={13} className="text-ink-soft" />
              {locality}, {city}
            </span>
            <span className="hidden items-center gap-1.5 rounded-lg border border-line bg-paper px-2.5 py-1.5 text-xs text-ink-soft md:inline-flex">
              <span className="size-1.5 rounded-full bg-online" />
              MCP ready
            </span>
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setActivePage('cart')}
              className="relative flex size-9 items-center justify-center rounded-lg border border-line bg-card text-ink transition-colors hover:bg-paper lg:hidden"
              aria-label="Open cart"
            >
              <ShoppingBag size={17} />
              {cartItems > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-pine px-1 text-[10px] font-medium text-paper">
                  {cartItems}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActivePage('profile')}
              className="hidden size-8 items-center justify-center rounded-full bg-pine text-xs font-medium text-paper transition-colors hover:bg-pine-soft lg:flex"
              aria-label="Open profile"
            >
              {initial}
            </button>
          </div>
        </header>

        <main className="relative min-h-0 flex-1 overflow-hidden">
          <div key={activePage} className="h-full">
            {activePage === 'home' && <HomePage />}
            {activePage === 'restaurant' && <RestaurantPage />}
            {activePage === 'genie' && <GeniePage />}
            {activePage === 'cart' && <CartPage />}
            {activePage === 'orders' && <OrdersPage />}
            {activePage === 'profile' && <ProfilePage />}
          </div>
        </main>
      </div>

      {(activePage === 'home' || activePage === 'restaurant') && <FloatingGenie />}

      {toast && (
        <div
          className="msg-in fixed bottom-5 left-1/2 z-[80] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-xl bg-card px-4 py-2.5 text-sm font-medium text-ink shadow-float"
          role="status"
        >
          <CheckCircle2 size={15} className="shrink-0 text-pine" />
          <span className="truncate">{toast}</span>
          <button
            type="button"
            onClick={dismissToast}
            className="ml-1 flex size-5 items-center justify-center rounded-md text-ink-soft transition-colors hover:bg-paper hover:text-ink"
            aria-label="Dismiss notification"
          >
            <X size={13} />
          </button>
        </div>
      )}
    </div>
  )
}
