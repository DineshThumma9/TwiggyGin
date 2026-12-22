import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Check, Home, Mail, MapPin, ShieldCheck } from 'lucide-react'

import {
  AuthErrorBanner,
  AuthField,
  AuthFormCard,
  AuthSelectField,
  AuthSubmitButton,
  PasswordField,
} from '@/components/auth/AuthForm'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { isApiError } from '@/api/errors'
import { validateSignupInput, type SignupFieldErrors, type SignupFormValues } from '@/lib/auth-validation'
import { handleAppLinkClick, navigate } from '@/lib/navigation'
import { formatRupees } from '@/data/demo-catalog'
import {
  allergenOptions,
  dietOptions,
  useProfileStore,
} from '@/stores/profile-store'
import { useAuthStore } from '@/stores/auth-store'
import { cn } from '@/lib/utils'

const cityOptions = ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Chennai', 'Pune'].map(
  (city) => ({ value: city, label: city }),
)

function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <div className="flex items-center gap-3">
        <h2 className="text-xs font-semibold text-ink">{title}</h2>
        <span aria-hidden="true" className="h-px flex-1 bg-line-soft" />
      </div>
      <div className="mt-3.5 space-y-4">{children}</div>
    </section>
  )
}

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

  const [values, setValues] = useState<SignupFormValues>(() => {
    const profile = useProfileStore.getState()
    const city = cityOptions.some((option) => option.value === profile.city)
      ? profile.city
      : 'Bengaluru'
    return {
      email: '',
      password: '',
      confirmPassword: '',
      city,
      address: '',
      diet: profile.diet,
      allergens: profile.allergens,
      defaultBudget: profile.defaultBudget,
    }
  })
  const [errors, setErrors] = useState<SignupFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (status === 'authenticated') navigate('/', { replace: true })
  }, [status])

  const clearError = (field: keyof SignupFieldErrors) => {
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }))
    if (formError) setFormError(null)
  }

  const updateField = <Field extends keyof SignupFormValues>(
    field: Field,
    value: SignupFormValues[Field],
  ) => {
    setValues((current) => ({ ...current, [field]: value }))
  }

  const toggleAllergen = (allergen: SignupFormValues['allergens'][number]) => {
    setValues((current) => ({
      ...current,
      allergens: current.allergens.includes(allergen)
        ? current.allergens.filter((item) => item !== allergen)
        : [...current.allergens, allergen],
    }))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)

    const { data, errors: nextErrors } = validateSignupInput(values)
    setErrors(nextErrors)
    if (!data) return

    setPending(true)
    try {
      await signUp(data)
      navigate('/', { replace: true })
    } catch (error) {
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

  const selectedDiet = dietOptions.find((option) => option.id === values.diet)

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
        <h1 className="font-display text-[38px] leading-[0.98] font-bold tracking-[-0.04em] text-ink sm:text-[44px]">
          Create your account.
        </h1>
        <p className="mt-3 max-w-[44ch] text-sm leading-relaxed text-ink-soft">
          Tell Twiggy how you eat. You can change any of these later in Profile.
        </p>
      </div>

      <AuthFormCard>
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {formError && <AuthErrorBanner message={formError} />}

          <FormSection title="Account">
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
              value={values.email}
              error={errors.email}
              onChange={(event) => {
                updateField('email', event.target.value)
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
                value={values.password}
                error={errors.password}
                onChange={(event) => {
                  updateField('password', event.target.value)
                  clearError('password')
                  clearError('confirmPassword')
                }}
              />
              <div className="mt-2">
                <PasswordStrength password={values.password} />
              </div>
            </div>

            <PasswordField
              id="signup-confirm-password"
              label="Confirm password"
              autoComplete="new-password"
              placeholder="Type it again"
              value={values.confirmPassword}
              error={errors.confirmPassword}
              onChange={(event) => {
                updateField('confirmPassword', event.target.value)
                clearError('confirmPassword')
              }}
            />
          </FormSection>

          <FormSection title="Delivery">
            <AuthSelectField
              id="signup-city"
              label="City"
              icon={<MapPin size={16} />}
              options={cityOptions}
              value={values.city}
              error={errors.city}
              onChange={(event) => {
                updateField('city', event.target.value)
                clearError('city')
              }}
            />

            <AuthField
              id="signup-address"
              label="Delivery address"
              hint="Optional"
              autoComplete="street-address"
              placeholder="Flat, street, landmark"
              icon={<Home size={16} />}
              value={values.address}
              error={errors.address}
              onChange={(event) => {
                updateField('address', event.target.value)
                clearError('address')
              }}
            />
          </FormSection>

          <FormSection title="Food rules">
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-xs font-semibold text-ink">Diet</span>
                <span className="text-[11px] text-ink-soft">
                  {selectedDiet?.hint ?? 'Choose one'}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Diet">
                {dietOptions.map((option) => {
                  const active = values.diet === option.id
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => updateField('diet', option.id)}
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
                  {values.allergens.length === 0
                    ? 'None selected'
                    : `${values.allergens.length} selected`}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Allergens to avoid">
                {allergenOptions.map((option) => {
                  const active = values.allergens.includes(option.id)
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
                <label htmlFor="signup-budget" className="text-xs font-semibold text-ink">
                  Default budget
                </label>
                <span className="font-display text-[17px] font-bold tracking-[-0.02em] text-pine tabular-nums">
                  {formatRupees(values.defaultBudget)}
                </span>
              </div>
              <input
                id="signup-budget"
                type="range"
                min={100}
                max={1000}
                step={50}
                value={values.defaultBudget}
                onChange={(event) => {
                  updateField('defaultBudget', Number(event.target.value))
                  clearError('default_budget')
                }}
                className="mt-2 w-full accent-pine"
              />
              <div className="mt-0.5 flex justify-between gap-2 text-[10.5px] text-ink-soft/80">
                <span>₹100</span>
                <span>Genie uses this when you don&apos;t mention a budget.</span>
                <span>₹1,000</span>
              </div>
            </div>
          </FormSection>

          <div className="space-y-3">
            <AuthSubmitButton pending={pending}>
              {pending ? 'Creating account…' : 'Create account'}
            </AuthSubmitButton>
            <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-soft">
              <ShieldCheck size={13} className="mt-px shrink-0 text-pine" />
              Genie checks these rules on every search and never adds a dish with your allergens.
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
