import { useEffect } from 'react'
import {
  ArrowRight,
  Check,
  LogOut,
  Mail,
  MapPin,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Terminal,
  UserRound,
  Wallet,
} from 'lucide-react'

import { formatRupees } from '@/data/demo-catalog'
import {
  allergenOptions,
  dietOptions,
  useProfileStore,
} from '@/stores/profile-store'
import { useAuthStore } from '@/stores/auth-store'
import { useThemeStore, type Theme } from '@/stores/theme-store'
import { useUiStore } from '@/stores/ui-store'
import { handleAppLinkClick, navigate } from '@/lib/navigation'
import { cn } from '@/lib/utils'

const mcpTools = [
  'search_restaurants',
  'get_menu',
  'add_to_cart',
  'view_cart',
  'preview_order',
  'place_order',
  'track_order',
  'cancel_order',
]

const themeModes: { id: Theme; label: string; icon: typeof Sun }[] = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
]

export function ProfilePage() {
  const name = useProfileStore((state) => state.name)
  const email = useProfileStore((state) => state.email)
  const city = useProfileStore((state) => state.city)
  const locality = useProfileStore((state) => state.locality)
  const diet = useProfileStore((state) => state.diet)
  const allergens = useProfileStore((state) => state.allergens)
  const defaultBudget = useProfileStore((state) => state.defaultBudget)
  const setDiet = useProfileStore((state) => state.setDiet)
  const toggleAllergen = useProfileStore((state) => state.toggleAllergen)
  const setDefaultBudget = useProfileStore((state) => state.setDefaultBudget)
  const isSaving = useProfileStore((state) => state.isSaving)
  const loadProfile = useProfileStore((state) => state.loadProfile)
  const savePreferences = useProfileStore((state) => state.savePreferences)

  const theme = useThemeStore((state) => state.theme)
  const setTheme = useThemeStore((state) => state.setTheme)

  const setActivePage = useUiStore((state) => state.setActivePage)
  const showToast = useUiStore((state) => state.showToast)

  const authStatus = useAuthStore((state) => state.status)
  const signOut = useAuthStore((state) => state.signOut)
  const isSignedIn = authStatus === 'authenticated'

  useEffect(() => {
    void loadProfile()
  }, [loadProfile])

  const handleSave = async () => {
    const result = await savePreferences()
    if (result.ok) {
      showToast(isSignedIn ? 'Preferences saved to your account' : 'Preferences saved for Genie')
    } else {
      showToast(result.error ?? 'Could not save preferences')
    }
  }

  const handleSignOut = () => {
    signOut()
    navigate('/login')
  }

  const initial = name.trim().charAt(0).toUpperCase() || 'A'
  const dietLabel = dietOptions.find((option) => option.id === diet)?.label ?? diet

  return (
    <div className="h-full overflow-y-auto app-scrollbar">
      <div className="mx-auto max-w-[1120px] px-4 py-6 pb-16 sm:px-6 lg:px-8 lg:py-8">
        <div>
          <h1 className="font-display text-[34px] leading-tight font-bold tracking-[-0.035em] text-ink">
            Profile
          </h1>
          <p className="mt-1.5 text-sm text-ink-soft">
            Genie reads these rules before every search and basket check.
          </p>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-5">
            <section className="rise-in rounded-[28px] bg-card p-5 shadow-card sm:p-6">
              <div className="flex flex-wrap items-center gap-4">
                <span className="flex size-16 shrink-0 items-center justify-center rounded-[22px] bg-pine font-display text-[28px] font-bold text-paper">
                  {initial}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-[24px] leading-tight font-bold tracking-[-0.03em] text-ink">
                      {name}
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-mist px-2.5 py-1 text-[10.5px] font-semibold text-pine">
                      <Sparkles size={10} className="text-amber" />
                      {isSignedIn ? 'Account synced' : 'Demo profile'}
                    </span>
                  </div>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft">
                    <span className="inline-flex items-center gap-1.5">
                      <Mail size={12} className="text-pine" />
                      {email}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={12} className="text-pine" />
                      {locality}, {city}
                    </span>
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-paper/70 px-4 py-3">
                {isSignedIn ? (
                  <>
                    <p className="flex items-center gap-1.5 text-[11px] text-ink-soft">
                      <ShieldCheck size={13} className="shrink-0 text-pine" />
                      Signed in as <span className="font-semibold text-ink">{email}</span>
                    </p>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-card px-3.5 text-xs font-semibold text-ink shadow-soft transition hover:bg-mist hover:text-pine"
                    >
                      <LogOut size={13} />
                      Sign out
                    </button>
                  </>
                ) : (
                  <>
                    <p className="max-w-[40ch] text-[11px] leading-relaxed text-ink-soft">
                      You&apos;re browsing with a local demo profile. Sign in to sync your cart and
                      food rules.
                    </p>
                    <div className="flex items-center gap-2">
                      <a
                        href="/login"
                        onClick={(event) => handleAppLinkClick(event, '/login')}
                        className="inline-flex h-9 items-center rounded-full bg-card px-3.5 text-xs font-semibold text-ink shadow-soft transition hover:bg-mist hover:text-pine"
                      >
                        Sign in
                      </a>
                      <a
                        href="/signup"
                        onClick={(event) => handleAppLinkClick(event, '/signup')}
                        className="inline-flex h-9 items-center rounded-full bg-pine px-3.5 text-xs font-semibold text-paper transition hover:bg-pine-soft"
                      >
                        Create account
                      </a>
                    </div>
                  </>
                )}
              </div>
            </section>

            <section
              className="rise-in rounded-[28px] bg-card p-5 shadow-card sm:p-6"
              style={{ animationDelay: '70ms' }}
            >
              <div>
                <h2 className="font-display text-[20px] font-bold tracking-[-0.025em] text-ink">
                  Food preferences
                </h2>
                <p className="mt-1 text-xs text-ink-soft">
                  Used as guardrails whenever you ask Genie for something.
                </p>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-ink">Diet</label>
                  <span className="text-[11px] text-ink-soft">Current: {dietLabel}</span>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {dietOptions.map((option) => {
                    const active = diet === option.id
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setDiet(option.id)}
                        aria-pressed={active}
                        className={cn(
                          'rounded-2xl px-3 py-3 text-left transition duration-200',
                          active
                            ? 'bg-mist text-pine shadow-soft'
                            : 'bg-paper hover:bg-mist/60',
                        )}
                      >
                        <span className="flex items-center justify-between gap-1">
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
                        <span className="mt-1 block text-[11px] leading-snug text-ink-soft">
                          {option.hint}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="mt-6">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-ink">Allergens to avoid</label>
                  <span className="text-[11px] text-ink-soft">
                    {allergens.length === 0 ? 'None selected' : `${allergens.length} selected`}
                  </span>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {allergenOptions.map((option) => {
                    const active = allergens.includes(option.id)
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => toggleAllergen(option.id)}
                        aria-pressed={active}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition duration-200',
                          active
                            ? 'bg-amber text-[#1c1408] shadow-soft'
                            : 'bg-paper text-ink-soft hover:bg-mist hover:text-pine',
                        )}
                      >
                        {active && <Check size={12} strokeWidth={2.8} />}
                        {option.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="mt-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="default-budget" className="text-xs font-semibold text-ink">
                    Default budget
                  </label>
                  <span className="font-display text-[18px] font-bold tracking-[-0.02em] text-pine tabular-nums">
                    {formatRupees(defaultBudget)}
                  </span>
                </div>
                <input
                  id="default-budget"
                  type="range"
                  min={100}
                  max={1000}
                  step={50}
                  value={defaultBudget}
                  onChange={(event) => setDefaultBudget(Number(event.target.value))}
                  className="mt-2.5 w-full accent-pine"
                />
                <div className="mt-1 flex justify-between text-[10.5px] text-ink-soft/75">
                  <span>₹100</span>
                  <span>Genie uses this when you don&apos;t mention a budget.</span>
                  <span>₹1,000</span>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-paper/70 px-4 py-3">
                <p className="flex items-center gap-1.5 text-[11px] text-ink-soft">
                  <ShieldCheck size={13} className="text-pine" />
                  Changes apply to your next Genie request.
                </p>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void handleSave()}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-pine px-4 text-xs font-semibold text-paper transition hover:bg-pine-soft disabled:opacity-60"
                >
                  <Check size={14} strokeWidth={2.5} />
                  {isSaving ? 'Saving…' : 'Save preferences'}
                </button>
              </div>
            </section>

            <section
              className="rise-in rounded-[28px] bg-card p-5 shadow-card sm:p-6"
              style={{ animationDelay: '140ms' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-[20px] font-bold tracking-[-0.025em] text-ink">
                    Appearance
                  </h2>
                  <p className="mt-1 text-xs text-ink-soft">
                    Coastal paper by day, low-glare pine by night. Your choice is remembered.
                  </p>
                </div>
                <div
                  className="inline-flex items-center gap-1 rounded-full bg-paper p-1"
                  role="group"
                  aria-label="Theme"
                >
                  {themeModes.map((mode) => {
                    const Icon = mode.icon
                    const active = theme === mode.id
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setTheme(mode.id)}
                        aria-pressed={active}
                        className={cn(
                          'inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition duration-200',
                          active
                            ? 'bg-card text-pine shadow-soft'
                            : 'text-ink-soft hover:bg-card/60 hover:text-ink',
                        )}
                      >
                        <Icon size={13} />
                        {mode.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            </section>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-0 lg:self-start">
            <section
              className="rise-in rounded-[28px] bg-card p-5 shadow-card"
              style={{ animationDelay: '90ms' }}
            >
              <h2 className="font-display text-[19px] font-bold tracking-[-0.02em] text-ink">
                Current rules
              </h2>
              <p className="mt-1 text-xs text-ink-soft">What Genie will enforce right now.</p>
              <div className="mt-4 space-y-3">
                <div className="flex items-start gap-2.5 rounded-2xl bg-paper p-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-mist text-pine">
                    <UserRound size={15} />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-ink">Diet</p>
                    <p className="mt-0.5 text-[11px] text-ink-soft">{dietLabel} only</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-2xl bg-paper p-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-mist text-pine">
                    <ShieldCheck size={15} />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-ink">Allergen filters</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-ink-soft">
                      {allergens.length === 0
                        ? 'None — ask Genie to avoid specific ingredients.'
                        : `Avoid ${allergens.map((item) => item.replace('_', ' ')).join(', ')}`}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-2xl bg-paper p-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-mist text-pine">
                    <Wallet size={15} />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-ink">Default budget</p>
                    <p className="mt-0.5 text-[11px] text-ink-soft">
                      {formatRupees(defaultBudget)} per order
                    </p>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActivePage('genie')}
                className="mt-4 flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-pine text-xs font-semibold text-paper transition hover:bg-pine-soft"
              >
                Ask Genie with these rules
                <ArrowRight size={14} />
              </button>
            </section>

            <section
              className="rise-in rounded-[28px] bg-card p-5 shadow-card"
              style={{ animationDelay: '150ms' }}
            >
              <h2 className="flex items-center gap-1.5 font-display text-[17px] font-bold tracking-[-0.02em] text-ink">
                <MapPin size={15} className="text-pine" />
                Delivery details
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                {locality}, {city}
                <br />
                Saved address and city are matched against open kitchens and ETAs.
              </p>
            </section>

            <section
              className="rise-in rounded-[28px] bg-card p-5 shadow-card"
              style={{ animationDelay: '210ms' }}
            >
              <h2 className="flex items-center gap-1.5 font-display text-[17px] font-bold tracking-[-0.02em] text-ink">
                <Terminal size={15} className="text-pine" />
                Connected MCP tools
              </h2>
              <p className="mt-1.5 text-[11px] leading-relaxed text-ink-soft">
                Available to Genie in this ordering workspace.
              </p>
              <div className="mt-3.5 grid grid-cols-1 gap-1.5">
                {mcpTools.map((tool) => (
                  <div
                    key={tool}
                    className="flex items-center justify-between gap-2 rounded-xl bg-paper px-2.5 py-1.5"
                  >
                    <span className="truncate font-mono text-[11px] text-ink-soft">{tool}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold text-pine">
                      <Check size={10} strokeWidth={2.8} />
                      ready
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  )
}
