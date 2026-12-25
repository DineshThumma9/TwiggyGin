import { CheckCircle2, Menu, X } from 'lucide-react'

import { FloatingGenie } from '@/components/genie/FloatingGenie'
import { useUiStore } from '@/stores/ui-store'

import { CartPage } from '@/pages/CartPage'
import { GeniePage } from '@/pages/GeniePage'
import { HomePage } from '@/pages/HomePage'
import { OrdersPage } from '@/pages/OrdersPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { RestaurantPage } from '@/pages/RestaurantPage'
import { Sidebar } from './Sidebar'
export function AppShell() {
  const activePage = useUiStore((state) => state.activePage)
  const mobileNavOpen = useUiStore((state) => state.mobileNavOpen)
  const setMobileNavOpen = useUiStore((state) => state.setMobileNavOpen)
  const toast = useUiStore((state) => state.toast)
  const dismissToast = useUiStore((state) => state.dismissToast)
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
        <div className="flex items-center gap-3 border-b border-line bg-sidebar px-4 py-3 lg:hidden">
          <button type="button" onClick={() => setMobileNavOpen(true)} className="flex size-10 items-center justify-center rounded-lg text-ink hover:bg-mist" aria-label="Open navigation"><Menu size={20} /></button>
          <span className="font-display text-lg font-semibold text-ink">twiggy</span>
        </div>

        <main className="relative min-h-0 flex-1 overflow-hidden">
          <div key={activePage} className="h-full">
            {activePage === 'home' && <HomePage />}
            {activePage === 'search' && <HomePage searchMode />}
            {activePage === 'restaurant' && <RestaurantPage />}
            {activePage === 'genie' && <GeniePage />}
            {activePage === 'cart' && <CartPage />}
            {activePage === 'orders' && <OrdersPage />}
            {activePage === 'profile' && <ProfilePage />}
          </div>
        </main>
      </div>

      {activePage === 'restaurant' && <FloatingGenie />}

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
