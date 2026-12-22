import { loginRequestSchema, signupRequestSchema } from '@/api/schemas/auth'
import type { Allergen, DietType } from '@/api/schemas/common'

export type LoginFieldErrors = Partial<Record<'email' | 'password', string>>
export type SignupFieldErrors = Partial<
  Record<'email' | 'password' | 'confirmPassword' | 'city' | 'address' | 'default_budget', string>
>

interface ValidationIssue {
  code: string
  path: readonly PropertyKey[]
  message?: string
}

function fieldMessage(
  form: 'login' | 'signup',
  field: string,
  issue: ValidationIssue,
): string {
  if (field === 'email') {
    if (issue.code === 'too_small' || issue.code === 'invalid_type') {
      return 'Enter your email address.'
    }
    return 'Enter a valid email address.'
  }
  if (field === 'password') {
    if (issue.code === 'too_big') return 'Use 128 characters or fewer.'
    if (form === 'login') return 'Enter your password.'
    return 'Use at least 8 characters.'
  }
  if (field === 'confirmPassword') return "Passwords don't match."
  if (field === 'city') return 'Choose your delivery city.'
  if (field === 'address') return 'Keep your address under 500 characters.'
  if (field === 'default_budget') return 'Enter a valid budget.'
  return issue.message || 'Check this field.'
}

export function validateLoginInput(values: { email: string; password: string }): {
  data: { email: string; password: string } | null
  errors: LoginFieldErrors
} {
  const parsed = loginRequestSchema.safeParse(values)
  const errors: LoginFieldErrors = {}
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path[0]
      if (field !== 'email' && field !== 'password') continue
      if (!errors[field]) {
        errors[field] =
          field === 'email' && !values.email.trim()
            ? 'Enter your email address.'
            : fieldMessage('login', field, issue)
      }
    }
  }
  return { data: parsed.success ? parsed.data : null, errors }
}

export interface SignupFormValues {
  email: string
  password: string
  confirmPassword: string
  city: string
  address: string
  diet: DietType
  allergens: Allergen[]
  defaultBudget: number
}

export function validateSignupInput(values: SignupFormValues): {
  data: {
    email: string
    password: string
    city: string
    address: string
    diet: DietType
    allergens: Allergen[]
    default_budget: number
  } | null
  errors: SignupFieldErrors
} {
  const parsed = signupRequestSchema.safeParse({
    email: values.email,
    password: values.password,
    city: values.city,
    address: values.address,
    diet: values.diet,
    allergens: values.allergens,
    default_budget: values.defaultBudget,
  })

  const errors: SignupFieldErrors = {}
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path[0]
      if (
        field !== 'email' &&
        field !== 'password' &&
        field !== 'city' &&
        field !== 'address' &&
        field !== 'default_budget'
      ) {
        continue
      }
      if (!errors[field]) {
        errors[field] =
          field === 'email' && !values.email.trim()
            ? 'Enter your email address.'
            : fieldMessage('signup', field, issue)
      }
    }
  }
  if (values.password !== values.confirmPassword) {
    errors.confirmPassword = "Passwords don't match."
  }

  return {
    data: parsed.success && Object.keys(errors).length === 0 ? parsed.data : null,
    errors,
  }
}
