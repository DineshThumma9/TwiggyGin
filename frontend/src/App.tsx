import { useEffect, useState } from 'react'

import { AppShell } from '@/components/layout/AppShell'
import { LandingPage } from '@/pages/LandingPage'
import { LoginPage } from '@/pages/LoginPage'
import { SignupPage } from '@/pages/SignupPage'
import { useAuthStore } from '@/stores/auth-store'

function normalizePath(pathname: string) {
  return pathname.replace(/\/+$/, '') || '/'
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

  if (pathname === '/landing') return <LandingPage />
  if (pathname === '/login') return <LoginPage />
  if (pathname === '/signup') return <SignupPage />
  return <AppShell />
}

export default App
