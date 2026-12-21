import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type AppPage = 'home' | 'genie' | 'cart' | 'orders' | 'profile'

interface UiState {
  activePage: AppPage
  sidebarCollapsed: boolean
  mobileNavOpen: boolean
  genieWindowOpen: boolean
  toast: string | null
  setActivePage: (page: AppPage) => void
  toggleSidebar: () => void
  setMobileNavOpen: (open: boolean) => void
  setGenieWindowOpen: (open: boolean) => void
  toggleGenieWindow: () => void
  showToast: (message: string) => void
  dismissToast: () => void
}

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      activePage: 'home',
      sidebarCollapsed: false,
      mobileNavOpen: false,
      genieWindowOpen: false,
      toast: null,
      setActivePage: (activePage) =>
        set({ activePage, mobileNavOpen: false, genieWindowOpen: false }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      setGenieWindowOpen: (genieWindowOpen) => set({ genieWindowOpen }),
      toggleGenieWindow: () => set((state) => ({ genieWindowOpen: !state.genieWindowOpen })),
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
      partialize: (state) => ({ sidebarCollapsed: state.sidebarCollapsed }),
    },
  ),
)
