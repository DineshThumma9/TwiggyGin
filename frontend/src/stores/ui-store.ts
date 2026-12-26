import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type AppPage = 'home' | 'search' | 'restaurant' | 'genie' | 'cart' | 'orders' | 'profile'

interface UiState {
  activePage: AppPage
  selectedRestaurantId: string | null
  sidebarCollapsed: boolean
  mobileNavOpen: boolean
  genieWindowOpen: boolean
  toast: string | null
  setActivePage: (page: AppPage) => void
  openRestaurant: (restaurantId: string) => void
  toggleSidebar: () => void
  setMobileNavOpen: (open: boolean) => void
  setGenieWindowOpen: (open: boolean) => void
  toggleGenieWindow: () => void
  resetNavigation: () => void
  showToast: (message: string) => void
  dismissToast: () => void
}

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      activePage: 'home',
      selectedRestaurantId: null,
      sidebarCollapsed: false,
      mobileNavOpen: false,
      genieWindowOpen: false,
      toast: null,
      setActivePage: (activePage) =>
        set({ activePage, mobileNavOpen: false, genieWindowOpen: false }),
      openRestaurant: (restaurantId) =>
        set({
          activePage: 'restaurant',
          selectedRestaurantId: restaurantId,
          mobileNavOpen: false,
          genieWindowOpen: false,
        }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      setGenieWindowOpen: (genieWindowOpen) => set({ genieWindowOpen }),
      toggleGenieWindow: () => set((state) => ({ genieWindowOpen: !state.genieWindowOpen })),
      resetNavigation: () =>
        set({
          activePage: 'home',
          selectedRestaurantId: null,
          mobileNavOpen: false,
          genieWindowOpen: false,
        }),
      showToast: (toast) => {
        set({ toast })
        window.setTimeout(() => {
          if (get().toast === toast) set({ toast: null })
        }, 2400)
      },
      dismissToast: () => set({ toast: null }),
    }),
    {
      name: 'twiggy-genie-ui',
      partialize: (state) => ({
        activePage: state.activePage,
        selectedRestaurantId: state.selectedRestaurantId,
        sidebarCollapsed: state.sidebarCollapsed,
        genieWindowOpen: state.genieWindowOpen,
      }),
    },
  ),
)
