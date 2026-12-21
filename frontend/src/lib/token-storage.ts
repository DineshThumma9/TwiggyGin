const TOKEN_STORAGE_KEY = 'twiggy.auth.token'

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // Storage can be unavailable (private mode / blocked cookies). Ignore.
  }
}

export function clearStoredToken(): void {
  setStoredToken(null)
}
