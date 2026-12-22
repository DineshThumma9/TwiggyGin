import { useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
} from 'lucide-react'

import { cn } from '@/lib/utils'

interface AuthFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  hint?: string
  error?: string
  icon?: ReactNode
  trailing?: ReactNode
  containerClassName?: string
}

function FieldLabel({
  id,
  label,
  hint,
}: {
  id: string
  label: string
  hint?: string
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <label htmlFor={id} className="text-xs font-semibold text-ink">
        {label}
      </label>
      {hint && <span className="text-[11px] text-ink-soft/80">{hint}</span>}
    </div>
  )
}

function FieldError({ id, error }: { id: string; error: string }) {
  return (
    <p
      id={`${id}-error`}
      className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-snug font-medium text-danger"
    >
      <AlertCircle size={12} className="mt-px shrink-0" />
      {error}
    </p>
  )
}

function controlClasses(error?: string) {
  return cn(
    'mt-2 flex items-center gap-2.5 rounded-2xl bg-paper/80 px-3.5 shadow-soft transition duration-200 focus-within:bg-card focus-within:ring-2 focus-within:ring-pine/25',
    error && 'bg-danger-soft ring-1 ring-danger-border focus-within:ring-danger/30',
  )
}

export function AuthField({
  id,
  label,
  hint,
  error,
  icon,
  trailing,
  className,
  containerClassName,
  ...inputProps
}: AuthFieldProps) {
  return (
    <div className={containerClassName}>
      <FieldLabel id={id} label={label} hint={hint} />
      <div className={controlClasses(error)}>
        {icon && (
          <span className={cn('shrink-0', error ? 'text-danger' : 'text-pine')}>{icon}</span>
        )}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(
            'h-12 min-w-0 flex-1 bg-transparent text-sm font-medium text-ink caret-pine outline-none placeholder:font-normal placeholder:text-ink-soft/80',
            className,
          )}
          {...inputProps}
        />
        {trailing}
      </div>
      {error && <FieldError id={id} error={error} />}
    </div>
  )
}

export function PasswordField({
  id,
  label,
  hint,
  error,
  placeholder = 'At least 8 characters',
  ...inputProps
}: Omit<AuthFieldProps, 'type' | 'icon' | 'trailing'>) {
  const [visible, setVisible] = useState(false)

  return (
    <AuthField
      id={id}
      label={label}
      hint={hint}
      error={error}
      type={visible ? 'text' : 'password'}
      placeholder={placeholder}
      icon={<LockKeyhole size={16} />}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-soft transition hover:bg-mist hover:text-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine/35"
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      }
      {...inputProps}
    />
  )
}

interface AuthSelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  id: string
  label: string
  hint?: string
  error?: string
  icon?: ReactNode
  options: { value: string; label: string }[]
  containerClassName?: string
}

export function AuthSelectField({
  id,
  label,
  hint,
  error,
  icon,
  options,
  containerClassName,
  ...selectProps
}: AuthSelectFieldProps) {
  return (
    <div className={containerClassName}>
      <FieldLabel id={id} label={label} hint={hint} />
      <div className={cn('relative', controlClasses(error))}>
        {icon && (
          <span className={cn('shrink-0', error ? 'text-danger' : 'text-pine')}>{icon}</span>
        )}
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="h-12 min-w-0 flex-1 appearance-none bg-transparent pr-7 text-sm font-medium text-ink outline-none"
          {...selectProps}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute right-3.5 text-ink-soft"
        />
      </div>
      {error && <FieldError id={id} error={error} />}
    </div>
  )
}

export function AuthErrorBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-2xl bg-danger-soft px-4 py-3 text-xs leading-relaxed font-medium text-danger"
    >
      <AlertCircle size={15} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  )
}

export function AuthSubmitButton({
  pending,
  children,
}: {
  pending: boolean
  children: ReactNode
}) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-pine px-5 text-sm font-semibold text-paper shadow-[0_16px_30px_-18px_rgba(22,84,63,0.85)] transition duration-200 hover:-translate-y-0.5 hover:bg-pine-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine/40 focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:pointer-events-none disabled:opacity-60"
    >
      {pending && <LoaderCircle size={16} className="animate-spin" />}
      {children}
      {!pending && (
        <ArrowRight size={15} className="transition duration-200 group-hover:translate-x-0.5" />
      )}
    </button>
  )
}

export function AuthFormCard({ children }: { children: ReactNode }) {
  return (
    <div className="mt-7 rounded-[30px] bg-card p-5 shadow-card sm:p-7">{children}</div>
  )
}
