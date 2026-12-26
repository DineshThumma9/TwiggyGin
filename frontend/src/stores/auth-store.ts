import { create } from 'zustand'

import { login as loginRequest, signup as signupRequest, getMe } from '@/api/endpoints/auth'
import { isApiError } from '@/api/errors'
import type { LoginRequest, SignupRequest, User } from '@/api/schemas/auth'
import { navigate } from '@/lib/navigation'
import { clearStoredToken, getStoredToken, setStoredToken } from '@/lib/token-storage'
import { useCartStore } from './cart-store'
import { useGenieStore } from './genie-store'
import { useProfileStore } from './profile-store'
import { useUiStore } from './ui-store'

export type AuthStatus = 'idle' | 'restoring' | 'authenticated' | 'unauthenticated'
export type SignOutReason = 'manual' | 'expired'

const PUBLIC_AUTH_PATHS = new Set(['/login', '/signup', '/landing'])

interface AuthState {
  user: User | null
  status: AuthStatus
  restoreSession: () => Promise<void>
  signIn: (payload: LoginRequest) => Promise<User>
  signUp: (payload: SignupRequest) => Promise<User>
  signOut: (reason?: SignOutReason) => void
}

let restorePromise: Promise<void> | null = null

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  status: 'idle',
  restoreSession: async () => {
    if (get().status === 'restoring' && restorePromise) return restorePromise

    if (!getStoredToken()) {
      useProfileStore.setState({ isAuthenticated: false })
      set({ user: null, status: 'unauthenticated' })
      return
    }

    set({ status: 'restoring' })
    restorePromise = (async () => {
      try {
        const user = await getMe()
        useProfileStore.getState().syncFromUser(user)
        await useCartStore.getState().syncFromServer()
        set({ user, status: 'authenticated' })
      } catch (error) {
        if (isApiError(error) && error.status === 401) {
          get().signOut('expired')
        } else {
          useProfileStore.setState({ isAuthenticated: false })
          set({ user: null, status: 'unauthenticated' })
        }
      } finally {
        restorePromise = null
      }
    })()

    return restorePromise
  },
  signIn: async (payload) => {
    useCartStore.getState().resetLocalState()
    useGenieStore.getState().resetChat()
    const response = await loginRequest(payload)
    setStoredToken(response.token)
    useProfileStore.getState().syncFromUser(response.user)
    await useCartStore.getState().syncFromServer()
    set({ user: response.user, status: 'authenticated' })
    return response.user
  },
  signUp: async (payload) => {
    useCartStore.getState().resetLocalState()
    useGenieStore.getState().resetChat()
    const response = await signupRequest(payload)
    setStoredToken(response.token)
    useProfileStore.getState().syncFromUser(response.user)
    await useCartStore.getState().syncFromServer()
    set({ user: response.user, status: 'authenticated' })
    return response.user
  },
  signOut: (reason = 'manual') => {
    if (reason === 'expired' && !getStoredToken() && get().status === 'unauthenticated') {
      return
    }
    clearStoredToken()
    useProfileStore.getState().clearAccount()
    useCartStore.getState().resetLocalState()
    useGenieStore.getState().resetChat()
    useUiStore.getState().resetNavigation()
    set({ user: null, status: 'unauthenticated' })

    if (reason === 'expired') {
      const pathname = window.location.pathname.replace(/\/+$/, '') || '/'
      if (!PUBLIC_AUTH_PATHS.has(pathname)) {
        useUiStore.getState().showToast('Session expired. Please sign in again.')
        navigate('/login', { replace: true })
      }
    }
  },
}))
