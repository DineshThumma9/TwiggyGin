import { useAuthStore } from '@/stores/auth-store'

export function handleUnauthorized(): void {
  useAuthStore.getState().signOut()
}
