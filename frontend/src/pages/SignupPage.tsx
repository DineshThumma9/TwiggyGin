import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Check, Home, Mail, MapPin, ShieldCheck } from 'lucide-react'

import { updateMe } from '@/api/endpoints/auth'
import { isApiError } from '@/api/errors'
import {
  AuthErrorBanner,
  AuthField,
  AuthFormCard,
  AuthSubmitButton,
  PasswordField,
} from '@/components/auth/AuthForm'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { CitySelect } from '@/components/layout/CitySelect'
import { formatRupees } from '@/lib/utils'
import {
  validateSignupInput,
  type SignupFieldErrors,
} from '@/lib/auth-validation'
import { handleAppLinkClick, navigate } from '@/lib/navigation'
import { useAuthStore } from '@/stores/auth-store'
import { cityOptions as catalogCityOptions } from '@/stores/catalog-store'
import {
  allergenOptions,
  dietOptions,
  useProfileStore,
} from '@/stores/profile-store'
import type { Allergen, DietType } from '@/api/schemas/common'
import { cn } from '@/lib/utils'

type SignupStep = 'account' | 'preferences'

function PasswordStrength({ password }: { password: string }) {
  const meetsMinimum = password.length >= 8
  let extras = 0
  if (password.length >= 12) extras += 1
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) extras += 1
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) extras += 1

  const level = !password ? 0 : !meetsMinimum ? 1 : extras >= 2 ? 3 : extras === 1 ? 2 : 1
  const tone = !password
    ? 'bg-line'
    : !meetsMinimum
      ? 'bg-danger'
      : level >= 3
        ? 'bg-online'
        : 'bg-amber'
  const label = !password
    ? 'Use at least 8 characters'
    : !meetsMinimum
      ? `${8 - password.length} more character${8 - password.length === 1 ? '' : 's'} needed`
      : level >= 3
        ? 'Strong password'
        : level === 2
          ? 'Good password'
          : 'Meets the minimum'

  return (
    <div className="-mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
      <div className="flex gap-1" aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <span
            key={index}
            className={cn('h-1 w-8 rounded-full transition-colors', index < level ? tone : 'bg-line')}
          />
        ))}
      </div>
      <span
        className={cn(
          'text-[11px]',
          !password || meetsMinimum ? 'text-ink-soft' : 'font-medium text-danger',
        )}
      >
        {label}
      </span>
    </div>
  )
}

export function SignupPage() {
  const status = useAuthStore((state) => state.status)
  const signUp = useAuthStore((state) => state.signUp)

  const [step, setStep] = useState<SignupStep>('account')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<SignupFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const justSignedUpRef = useRef(false)

  // Step 2: skippable preferences
  const [city, setCity] = useState('Bengaluru')
  const [address, setAddress] = useState('')
  const [diet, setDiet] = useState<DietType>('veg')
  const [allergens, setAllergens] = useState<Allergen[]>([])
  const [defaultBudget, setDefaultBudget] = useState(500)

  useEffect(() => {
    if (status === 'authenticated' && step === 'account' && !justSignedUpRef.current) {
      navigate('/', { replace: true })
    }
  }, [status, step])

  const clearError = (field: keyof SignupFieldErrors) => {
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }))
    if (formError) setFormError(null)
  }

  const toggleAllergen = (allergen: Allergen) => {
    setAllergens((current) =>
      current.includes(allergen)
        ? current.filter((item) => item !== allergen)
        : [...current, allergen],
    )
  }

  const handleAccountSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)

    const { data, errors: nextErrors } = validateSignupInput({
      email,
      password,
      confirmPassword,
      city: 'Bengaluru',
      address: '',
      diet: 'veg',
      allergens: [],
      defaultBudget: 500,
    })
    setErrors(nextErrors)
    if (!data) return

    setPending(true)
    justSignedUpRef.current = true
    try {
      await signUp(data)
      setStep('preferences')
    } catch (error) {
      justSignedUpRef.current = false
      if (isApiError(error) && error.code === 'email_exists') {
        setErrors({ email: error.message })
      } else {
        setFormError(
          isApiError(error)
            ? error.message
            : 'Could not create your account. Please try again.',
        )
      }
    } finally {
      setPending(false)
    }
  }

  const handlePreferencesSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    setPending(true)
    try {
      const updatedUser = await updateMe({
        city,
        address: address.trim(),
        diet,
        allergens,
        default_budget: defaultBudget,
      })
      useProfileStore.getState().syncFromUser(updatedUser)
      useAuthStore.setState((state) => (state.user ? { user: updatedUser } : {}))
      navigate('/', { replace: true })
    } catch (error) {
      setFormError(
        isApiError(error)
          ? error.message
          : 'Could not save preferences. You can update them later in Profile.',
      )
    } finally {
      setPending(false)
    }
  }

  const selectedDiet = dietOptions.find((option) => option.id === diet)

  if (step === 'preferences') {
    return (
      <AuthLayout
        panelTitle={
          <>
            Set your rules once.
            <br />
            Genie remembers.
          </>
        }
        panelDescription="Personalize your city, diet, allergens and default budget. Every search, cart check and order uses these rules — or skip and change them anytime in Profile."
      >
        <div>
          <p className="text-xs font-semibold text-pine">Step 2 of 2 · Optional</p>
          <h1 className="mt-1.5 font-display text-[38px] leading-[0.98] font-bold tracking-[-0.04em] text-ink sm:text-[44px]">
            Food preferences
          </h1>
          <p className="mt-3 max-w-[44ch] text-sm leading-relaxed text-ink-soft">
            Your account is ready. Set your delivery city and guardrails now, or skip for later.
          </p>
        </div>

        <AuthFormCard>
          <form onSubmit={handlePreferencesSubmit} noValidate className="space-y-5">
            {formError && <AuthErrorBanner message={formError} />}

            <div>
              <label htmlFor="prefs-city" className="mb-1.5 block text-xs font-semibold text-ink">
                City
              </label>
              <CitySelect
                id="prefs-city"
                value={city}
                options={catalogCityOptions}
                ariaLabel="City"
                icon={<MapPin size={16} className="shrink-0 text-pine" />}
                triggerClassName="h-12 rounded-2xl border border-line bg-paper px-3.5 text-sm font-medium text-ink hover:bg-mist/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine/35"
                onChange={(nextCity) => setCity(nextCity)}
              />
            </div>

            <AuthField
              id="prefs-address"
              label="Delivery address"
              hint="Optional"
              autoComplete="street-address"
              placeholder="Flat, street, landmark"
              icon={<Home size={16} />}
              value={address}
              onChange={(event) => setAddress(event.target.value)}
            />

            <div>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-xs font-semibold text-ink">Diet</span>
                <span className="text-[11px] text-ink-soft">
                  {selectedDiet?.hint ?? 'Choose one'}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Diet">
                {dietOptions.map((option) => {
                  const active = diet === option.id
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setDiet(option.id)}
                      aria-pressed={active}
                      className={cn(
                        'rounded-2xl px-3 py-2.5 text-left transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine/35',
                        active ? 'bg-mist text-pine shadow-soft' : 'bg-paper hover:bg-mist/60',
                      )}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            'text-sm font-semibold',
                            active ? 'text-pine' : 'text-ink',
                          )}
                        >
                          {option.label}
                        </span>
                        {active && <Check size={14} className="text-pine" strokeWidth={2.6} />}
                      </span>
                      <span className="mt-0.5 block text-[10.5px] leading-snug text-ink-soft">
                        {option.hint}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-xs font-semibold text-ink">Allergens to avoid</span>
                <span className="text-[11px] text-ink-soft">
                  {allergens.length === 0 ? 'None selected' : `${allergens.length} selected`}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Allergens to avoid">
                {allergenOptions.map((option) => {
                  const active = allergens.includes(option.id)
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => toggleAllergen(option.id)}
                      aria-pressed={active}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine/35',
                        active
                          ? 'bg-amber text-[#1c1408] shadow-soft'
                          : 'bg-paper text-ink-soft hover:bg-mist hover:text-pine',
                      )}
                    >
                      {active && <Check size={11} strokeWidth={2.8} />}
                      {option.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor="prefs-budget" className="text-xs font-semibold text-ink">
                  Default budget
                </label>
                <span className="font-display text-[17px] font-bold tracking-[-0.02em] text-pine tabular-nums">
                  {formatRupees(defaultBudget)}
                </span>
              </div>
              <input
                id="prefs-budget"
                type="range"
                min={100}
                max={1000}
                step={50}
                value={defaultBudget}
                onChange={(event) => setDefaultBudget(Number(event.target.value))}
                className="mt-2 w-full accent-pine"
              />
              <div className="mt-0.5 flex justify-between gap-2 text-[10.5px] text-ink-soft/80">
                <span>₹100</span>
                <span>Used when you don&apos;t mention a budget.</span>
                <span>₹1,000</span>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <AuthSubmitButton pending={pending}>
                {pending ? 'Saving…' : 'Save & continue'}
              </AuthSubmitButton>
              <button
                type="button"
                disabled={pending}
                onClick={() => navigate('/', { replace: true })}
                className="flex h-11 w-full items-center justify-center rounded-full bg-paper text-sm font-semibold text-ink-soft transition hover:bg-mist hover:text-pine disabled:opacity-60"
              >
                Skip for now
              </button>
            </div>
          </form>
        </AuthFormCard>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      panelTitle={
        <>
          Set your rules once.
          <br />
          Genie remembers.
        </>
      }
      panelDescription="Create a profile for your city, diet, allergens and default budget. Every search, cart check and order uses those rules before anything is placed."
    >
      <div>
        <p className="text-xs font-semibold text-pine">Step 1 of 2</p>
        <h1 className="mt-1.5 font-display text-[38px] leading-[0.98] font-bold tracking-[-0.04em] text-ink sm:text-[44px]">
          Create your account.
        </h1>
        <p className="mt-3 max-w-[44ch] text-sm leading-relaxed text-ink-soft">
          Just your email and password. You can set food preferences right after — or skip them.
        </p>
      </div>

      <AuthFormCard>
        <form onSubmit={handleAccountSubmit} noValidate className="space-y-5">
          {formError && <AuthErrorBanner message={formError} />}

          <AuthField
            id="signup-email"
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
              clearError('email')
            }}
          />

          <div>
            <PasswordField
              id="signup-password"
              label="Password"
              hint="Minimum 8 characters"
              autoComplete="new-password"
              placeholder="Choose a password"
              value={password}
              error={errors.password}
              onChange={(event) => {
                setPassword(event.target.value)
                clearError('password')
                clearError('confirmPassword')
              }}
            />
            <div className="mt-2">
              <PasswordStrength password={password} />
            </div>
          </div>

          <PasswordField
            id="signup-confirm-password"
            label="Confirm password"
            autoComplete="new-password"
            placeholder="Type it again"
            value={confirmPassword}
            error={errors.confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value)
              clearError('confirmPassword')
            }}
          />

          <div className="space-y-3 pt-1">
            <AuthSubmitButton pending={pending}>
              {pending ? 'Creating account…' : 'Create account'}
            </AuthSubmitButton>
            <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-soft">
              <ShieldCheck size={13} className="mt-px shrink-0 text-pine" />
              Next you can set city, diet and allergens — or skip straight to ordering.
            </p>
          </div>
        </form>
      </AuthFormCard>

      <p className="mt-6 text-center text-sm text-ink-soft">
        Already have an account?{' '}
        <a
          href="/login"
          onClick={(event) => handleAppLinkClick(event, '/login')}
          className="rounded-sm font-semibold text-pine underline decoration-pine/30 underline-offset-4 transition hover:decoration-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine/35"
        >
          Sign in
        </a>
      </p>
    </AuthLayout>
  )
}
