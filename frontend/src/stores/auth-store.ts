import { create } from 'zustand'

import { login as loginRequest, signup as signupRequest, getMe } from '@/api/endpoints/auth'
import { isApiError } from '@/api/errors'
import type { LoginRequest, SignupRequest, User } from '@/api/schemas/auth'
import { clearStoredToken, getStoredToken, setStoredToken } from '@/lib/token-storage'
import { useCartStore } from './cart-store'
import { useGenieStore } from './genie-store'
import { useProfileStore } from './profile-store'

export type AuthStatus = 'idle' | 'restoring' | 'authenticated' | 'unauthenticated'

interface AuthState {
  user: User | null
  status: AuthStatus
  restoreSession: () => Promise<void>
  signIn: (payload: LoginRequest) => Promise<User>
  signUp: (payload: SignupRequest) => Promise<User>
  signOut: () => void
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
          get().signOut()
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
  signOut: () => {
    clearStoredToken()
    useProfileStore.getState().clearAccount()
    useCartStore.getState().resetLocalState()
    useGenieStore.getState().resetChat()
    set({ user: null, status: 'unauthenticated' })
  },
}))
