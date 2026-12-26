import { useEffect, useState } from 'react'
import { CheckCircle2, X } from 'lucide-react'

import { AppShell } from '@/components/layout/AppShell'
import { LandingPage } from '@/pages/LandingPage'
import { LoginPage } from '@/pages/LoginPage'
import { SignupPage } from '@/pages/SignupPage'
import { useAuthStore } from '@/stores/auth-store'
import { useUiStore } from '@/stores/ui-store'

function normalizePath(pathname: string) {
  return pathname.replace(/\/+$/, '') || '/'
}

function GlobalToast() {
  const toast = useUiStore((state) => state.toast)
  const dismissToast = useUiStore((state) => state.dismissToast)
  if (!toast) return null
  return (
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
  )
}

function App() {
  const [pathname, setPathname] = useState(() => normalizePath(window.location.pathname))
  const restoreSession = useAuthStore((state) => state.restoreSession)

  useEffect(() => {
    const onLocationChange = () => setPathname(normalizePath(window.location.pathname))
    window.addEventListener('popstate', onLocationChange)
    return () => window.removeEventListener('popstate', onLocationChange)
  }, [])

  useEffect(() => {
    void restoreSession()
  }, [restoreSession])

  let view = <AppShell />
  if (pathname === '/landing') view = <LandingPage />
  else if (pathname === '/login') view = <LoginPage />
  else if (pathname === '/signup') view = <SignupPage />

  return (
    <>
      {view}
      <GlobalToast />
    </>
  )
}

export default App
