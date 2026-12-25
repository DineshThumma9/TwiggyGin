import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Check, MapPin } from 'lucide-react'

import { CitySelect } from '@/components/layout/CitySelect'
import { handleAppLinkClick, navigate } from '@/lib/navigation'
import { cn, formatRupees } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'
import { cityOptions } from '@/stores/catalog-store'
import { allergenOptions, dietOptions, useProfileStore } from '@/stores/profile-store'
import { useThemeStore } from '@/stores/theme-store'
import { useUiStore } from '@/stores/ui-store'
import './ProfilePage.css'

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
const panel = 'rounded-[8px] border border-line bg-card p-4'
const primary = 'rounded-[6px] bg-pine text-white transition-opacity duration-100 hover:opacity-90'
const secondary = 'rounded-[6px] border border-line bg-card px-3 py-1 hover:bg-mist'
const selected = 'bg-mist dark:bg-[#222228]'

export function ProfilePage() {
  const name = useProfileStore((state) => state.name)
  const email = useProfileStore((state) => state.email)
  const city = useProfileStore((state) => state.city)
  const address = useProfileStore((state) => state.address)
  const locality = useProfileStore((state) => state.locality)
  const diet = useProfileStore((state) => state.diet)
  const allergens = useProfileStore((state) => state.allergens)
  const defaultBudget = useProfileStore((state) => state.defaultBudget)
  const setCity = useProfileStore((state) => state.setCity)
  const setAddress = useProfileStore((state) => state.setAddress)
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


  const initial = name.trim().charAt(0).toUpperCase() || 'A'
  const dietLabel = dietOptions.find((option) => option.id === diet)?.label ?? diet
  const cityChoices = useMemo(() => [...new Set([city, ...cityOptions])], [city])
  const rules = [
    { label: 'Location', value: `${locality}, ${city}` },
    { label: 'Diet', value: diet === 'nonveg' ? 'All dishes' : `${dietLabel} only` },
    {
      label: 'Allergens',
      value: allergens.length ? `Avoid ${allergens.join(', ').replaceAll('_', ' ')}` : 'None selected',
    },
    { label: 'Budget cap', value: `${formatRupees(defaultBudget)} / order` },
  ]

  // Keep saved account budgets outside the usual slider range selectable.
  const [startingBudget, setStartingBudget] = useState<number | null>(null)
  const originalBudget = startingBudget ?? defaultBudget
  const minBudget = Math.min(100, originalBudget)
  const maxBudget = Math.max(1000, originalBudget)
  const progress = ((defaultBudget - minBudget) / (maxBudget - minBudget)) * 100

  return (
    <div className="h-full overflow-y-auto text-[13px] leading-[18px] text-ink app-scrollbar">
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <div>
          <h1 className="text-[22px] leading-7 font-semibold tracking-[-0.35px]">
            Profile &amp; Guardrails
          </h1>
          <p className="mt-0.5 text-ink-soft">
            Genie reads these rules before every search and basket check.
          </p>
        </div>
        <div className="flex items-center gap-2 font-medium">
          {isSignedIn ? (
            <button
              type="button"
              className={secondary}
              onClick={() => {
                signOut()
                navigate('/login')
              }}
            >
              Sign out
            </button>
          ) : (
            <>
              <a href="/login" onClick={(event) => handleAppLinkClick(event, '/login')} className={secondary}>
                Sign in
              </a>
              <a
                href="/signup"
                onClick={(event) => handleAppLinkClick(event, '/signup')}
                className={cn(primary, 'px-3 py-1')}
              >
                Create account
              </a>
            </>
          )}
        </div>
      </header>

      <div className="grid items-start gap-6 p-4 sm:p-6 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-7">
          <section className={cn(panel, 'flex items-center gap-3')}>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-[6px] border border-line bg-mist text-[15px] font-semibold">
              {initial}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="break-words text-[15px] leading-5 font-semibold tracking-[-0.1px]">{name}</h2>
                <span className="rounded-[6px] border border-line bg-paper px-2 py-0.5 text-xs font-medium text-ink-soft">
                  {isSignedIn ? 'Account synced' : 'Demo profile'}
                </span>
              </div>
              <p className="break-words text-ink-soft">{email} · {locality}, {city}</p>
            </div>
          </section>

          <section className={cn(panel, 'flex flex-col gap-4')}>
            <div>
              <h2 className="text-[15px] leading-5 font-semibold tracking-[-0.1px]">Location &amp; food preferences</h2>
              <p className="text-ink-soft">Enforced automatically on every Genie query.</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="profile-city" className="font-medium">City</label>
                <CitySelect
                  id="profile-city"
                  value={city}
                  options={cityChoices}
                  disabled={isSaving}
                  ariaLabel="City"
                  icon={<MapPin size={14} className="shrink-0 text-online" />}
                  triggerClassName="rounded-[6px] border border-line bg-paper px-3 py-2 text-ink hover:bg-mist focus-visible:outline-none focus-visible:border-pine"
                  onChange={(nextCity) => setCity(nextCity)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="profile-address" className="font-medium">Delivery address</label>
                <input
                  id="profile-address"
                  type="text"
                  maxLength={500}
                  value={address}
                  disabled={isSaving}
                  placeholder="Area, street, landmark"
                  onChange={(event) => setAddress(event.target.value)}
                  className="rounded-[6px] border border-line bg-paper px-3 py-2 text-ink outline-none placeholder:text-ink-soft focus:border-pine disabled:opacity-60"
                />
              </div>
            </div>

            <div role="group" aria-labelledby="diet-label" className="space-y-2">
              <h3 id="diet-label" className="font-medium">Diet</h3>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
                {dietOptions.map((option) => {
                  const active = diet === option.id
                  return (
                    <button
                      key={option.id}
                      type="button"
                      disabled={isSaving}
                      onClick={() => setDiet(option.id)}
                      aria-pressed={active}
                      className={cn(
                        'flex flex-col gap-0.5 rounded-[6px] border p-3 text-left font-medium',
                        active ? cn(selected, 'border-ink') : 'border-line bg-paper hover:bg-mist',
                      )}
                    >
                      <span className="flex w-full items-center justify-between gap-1">
                        {option.label}
                        {active && <Check size={14} className="shrink-0 text-online" aria-hidden="true" />}
                      </span>
                      <span className="text-xs text-ink-soft">
                        {option.id === 'jain' ? 'No root veg' : option.hint}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div role="group" aria-labelledby="allergens-label" className="space-y-2">
              <div className="flex items-center justify-between gap-2 font-medium">
                <h3 id="allergens-label">Allergens to avoid</h3>
                <span className="text-xs text-ink-soft tabular-nums">{allergens.length} selected</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {allergenOptions.map((option) => {
                  const active = allergens.includes(option.id)
                  return (
                    <button
                      key={option.id}
                      type="button"
                      disabled={isSaving}
                      aria-pressed={active}
                      onClick={() => toggleAllergen(option.id)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-[6px] px-3 py-1 text-xs font-medium',
                        active ? 'bg-amber text-[#1f1200]' : 'border border-line bg-paper text-ink-soft hover:bg-mist',
                      )}
                    >
                      {active && <Check size={13} aria-hidden="true" />}
                      {option.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label htmlFor="default-budget" className="font-medium">Default budget</label>
                <output htmlFor="default-budget" className="text-[15px] leading-5 font-semibold tabular-nums">
                  {formatRupees(defaultBudget)}
                </output>
              </div>
              <input
                id="default-budget"
                type="range"
                min={minBudget}
                max={maxBudget}
                step={originalBudget % 50 === 0 ? 50 : 1}
                value={defaultBudget}
                aria-valuetext={formatRupees(defaultBudget)}
                disabled={isSaving}
                onChange={(event) => {
                  setStartingBudget(originalBudget)
                  setDefaultBudget(Number(event.target.value))
                }}
                className="profile-budget h-6 w-full cursor-pointer appearance-none bg-transparent"
                style={{
                  backgroundImage: `linear-gradient(to right, var(--pine) ${progress}%, var(--track) ${progress}%)`,
                }}
              />
              <div className="flex items-center justify-between gap-2 text-center text-xs font-medium text-ink-soft tabular-nums">
                <span>{formatRupees(minBudget)}</span>
                <span>Used when no budget is specified</span>
                <span>{formatRupees(maxBudget)}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
              <p className="text-ink-soft">Changes apply to your next Genie request.</p>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleSave()}
                className={cn(primary, 'px-4 py-1 font-medium disabled:opacity-60')}
              >
                {isSaving ? 'Saving…' : 'Save preferences'}
              </button>
            </div>
          </section>

          <section className={cn(panel, 'flex flex-wrap items-center justify-between gap-3')}>
            <div>
              <h2 className="text-[15px] leading-5 font-semibold tracking-[-0.1px]">Appearance</h2>
              <p className="text-ink-soft">Coastal paper by day, low-glare pine by night.</p>
            </div>
            <div role="group" aria-label="Theme" className="flex rounded-[6px] border border-line bg-paper p-0.5">
              {(['light', 'dark'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTheme(mode)}
                  aria-pressed={theme === mode}
                  className={cn(
                    'rounded-[4px] px-3 py-1 text-xs font-medium capitalize',
                    theme === mode ? selected : 'text-ink-soft hover:text-ink',
                  )}
                >
                  {mode}
                </button>
              ))}
            </div>
          </section>
        </div>

        <aside className="flex min-w-0 flex-col gap-3 lg:col-span-5">
          <section className={cn(panel, 'space-y-3')}>
            <h2 className="text-[15px] leading-5 font-semibold tracking-[-0.1px]">Active rules</h2>
            <dl className="divide-y divide-line border-y border-line">
              {rules.map(({ label, value }) => (
                <div key={label} className="flex justify-between gap-3 py-2">
                  <dt className="shrink-0 text-ink-soft">{label}</dt>
                  <dd className="text-right font-medium tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
            <button
              type="button"
              onClick={() => setActivePage('genie')}
              className={cn(primary, 'flex w-full items-center justify-center gap-1 px-4 py-2 font-medium')}
            >
              Ask Genie with these rules
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </section>

          <section className={cn(panel, 'space-y-2')}>
            <h2 className="text-[15px] leading-5 font-semibold tracking-[-0.1px]">Connected MCP tools</h2>
            <ul className="grid grid-cols-2 gap-1">
              {mcpTools.map((tool) => (
                <li key={tool} className="flex min-w-0 items-center justify-between gap-1 rounded-[6px] border border-line bg-paper px-2 py-1">
                  <span title={tool} className="truncate font-mono text-xs font-medium">{tool}</span>
                  <span className="size-1.5 shrink-0 rounded-full bg-online" aria-hidden="true" />
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  )
}
