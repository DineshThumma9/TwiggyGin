import { useEffect, useState, type FormEvent } from 'react'
import { Mail, ShieldCheck } from 'lucide-react'

import {
  AuthErrorBanner,
  AuthField,
  AuthFormCard,
  AuthSubmitButton,
  PasswordField,
} from '@/components/auth/AuthForm'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { isApiError } from '@/api/errors'
import { handleAppLinkClick, navigate } from '@/lib/navigation'
import { validateLoginInput, type LoginFieldErrors } from '@/lib/auth-validation'
import { useAuthStore } from '@/stores/auth-store'

export function LoginPage() {
  const status = useAuthStore((state) => state.status)
  const signIn = useAuthStore((state) => state.signIn)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<LoginFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (status === 'authenticated') navigate('/', { replace: true })
  }, [status])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)

    const { data, errors: nextErrors } = validateLoginInput({ email, password })
    setErrors(nextErrors)
    if (!data) return

    setPending(true)
    try {
      await signIn(data)
      navigate('/', { replace: true })
    } catch (error) {
      setFormError(
        isApiError(error) ? error.message : 'Could not sign you in. Please try again.',
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <AuthLayout
      panelTitle={
        <>
          Good food,
          <br />
          one sentence away.
        </>
      }
      panelDescription="Sign in to pick up your cart, saved food rules and order history on any device. Genie checks every constraint before it adds a dish."
    >
      <div>
        <h1 className="font-display text-[38px] leading-[0.98] font-bold tracking-[-0.04em] text-ink sm:text-[44px]">
          Welcome back.
        </h1>
        <p className="mt-3 max-w-[42ch] text-sm leading-relaxed text-ink-soft">
          Sign in to continue to Twiggy. Your preferences and open orders are waiting for you.
        </p>
      </div>

      <AuthFormCard>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && <AuthErrorBanner message={formError} />}

          <AuthField
            id="login-email"
            label="Email address"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="you@example.com"
            icon={<Mail size={16} />}
            value={email}
            error={errors.email}
            onChange={(event) => {
              setEmail(event.target.value)
              if (errors.email) setErrors((current) => ({ ...current, email: undefined }))
              if (formError) setFormError(null)
            }}
          />

          <PasswordField
            id="login-password"
            label="Password"
            autoComplete="current-password"
            placeholder="Your password"
            value={password}
            error={errors.password}
            onChange={(event) => {
              setPassword(event.target.value)
              if (errors.password) setErrors((current) => ({ ...current, password: undefined }))
              if (formError) setFormError(null)
            }}
          />

          <div className="pt-1">
            <AuthSubmitButton pending={pending}>
              {pending ? 'Signing in…' : 'Sign in'}
            </AuthSubmitButton>
          </div>

          <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-soft">
            <ShieldCheck size={13} className="mt-px shrink-0 text-pine" />
            Your cart, orders and food rules stay tied to your account.
          </p>
        </form>
      </AuthFormCard>

      <p className="mt-6 text-center text-sm text-ink-soft">
        New to Twiggy?{' '}
        <a
          href="/signup"
          onClick={(event) => handleAppLinkClick(event, '/signup')}
          className="font-semibold text-pine underline decoration-pine/30 underline-offset-4 transition hover:decoration-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine/35 rounded-sm"
        >
          Create an account
        </a>
      </p>
    </AuthLayout>
  )
}
