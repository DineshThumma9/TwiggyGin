import { ArrowRight, ShieldCheck, ShoppingBag, Sparkles } from 'lucide-react'

import type { CatalogDish } from '@/api/schemas/catalog'
import { QuickDishCard } from '@/components/food/QuickDishCard'
import { formatRupees } from '@/lib/utils'
import { useUiStore } from '@/stores/ui-store'

export function EmptyCartView({
  dietLabel,
  allergenLabels,
  budget,
  quickPicks,
  onQuickAdd,
}: {
  dietLabel: string
  allergenLabels: string[]
  budget: number
  quickPicks: CatalogDish[]
  onQuickAdd: (dish: CatalogDish) => void
}) {
  const setActivePage = useUiStore((state) => state.setActivePage)

  return (
    <div className="h-full overflow-y-auto app-scrollbar">
      <div className="mx-auto max-w-[1440px] px-4 py-6 pb-16 sm:px-6 lg:px-8">
        <div>
          <h1 className="font-display text-[34px] leading-tight font-bold tracking-[-0.035em] text-ink">
            Your basket
          </h1>
          <p className="mt-1.5 text-sm text-ink-soft">
            Add a dish from home, or let Genie build the basket for you.
          </p>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex min-h-[330px] flex-col items-center justify-center rounded-2xl border border-line bg-card px-6 py-10 text-center">
            <span className="flex size-14 items-center justify-center rounded-[22px] bg-mist text-pine">
              <ShoppingBag size={24} />
            </span>
            <h2 className="mt-4 font-display text-[25px] font-bold tracking-[-0.025em] text-ink">
              Your basket is empty
            </h2>
            <p className="mt-2 max-w-[42ch] text-sm leading-relaxed text-ink-soft">
              Browse open kitchens near you or tell Genie what you&apos;re craving and it will
              find something that fits your rules.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setActivePage('home')}
                className="inline-flex h-11 items-center gap-1.5 rounded-full bg-pine px-5 text-sm font-semibold text-paper transition hover:bg-pine-soft"
              >
                Browse food
                <ArrowRight size={15} />
              </button>
              <button
                type="button"
                onClick={() => setActivePage('genie')}
                className="inline-flex h-11 items-center gap-1.5 rounded-full bg-mist/70 px-5 text-sm font-semibold text-pine transition hover:bg-mist"
              >
                <Sparkles size={14} className="text-amber" />
                Ask Genie
              </button>
            </div>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 rounded-[20px] bg-paper/70 px-4 py-3 text-[11px] text-ink-soft">
              <span className="inline-flex items-center gap-1.5">
                <span className="flex size-4 items-center justify-center rounded-full bg-mist font-mono text-[9px] font-semibold text-pine">
                  1
                </span>
                Pick a kitchen
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="flex size-4 items-center justify-center rounded-full bg-mist font-mono text-[9px] font-semibold text-pine">
                  2
                </span>
                Add dishes
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="flex size-4 items-center justify-center rounded-full bg-mist font-mono text-[9px] font-semibold text-pine">
                  3
                </span>
                Genie checks your rules
              </span>
            </div>
          </div>

          <aside className="flex flex-col gap-4">
            <div className="rounded-2xl bg-pine p-5 text-paper">
              <span className="flex size-9 items-center justify-center rounded-2xl bg-paper/10">
                <Sparkles size={16} />
              </span>
              <h2 className="mt-3.5 font-display text-[19px] font-bold tracking-[-0.025em]">
                Let Genie build it
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-mist/85">
                Tell Genie your mood, budget and timing. It compares dishes, checks allergens
                and waits for your yes before ordering.
              </p>
              <button
                type="button"
                onClick={() => setActivePage('genie')}
                className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-card px-4 text-xs font-semibold text-pine transition hover:bg-mist"
              >
                Open Genie
                <ArrowRight size={14} />
              </button>
            </div>

            <div className="rounded-2xl border border-line bg-card p-5">
              <h2 className="flex items-center gap-1.5 font-display text-[17px] font-bold tracking-[-0.02em] text-ink">
                <ShieldCheck size={15} className="text-pine" />
                Your guardrails
              </h2>
              <p className="mt-1.5 text-[11px] leading-relaxed text-ink-soft">
                Saved in your profile and applied to every order check.
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-mist px-2.5 py-1 text-[11px] font-semibold text-pine">
                  {dietLabel}
                </span>
                {allergenLabels.length > 0 ? (
                  allergenLabels.map((label) => (
                    <span
                      key={label}
                      className="rounded-full bg-warn-soft px-2.5 py-1 text-[11px] font-semibold text-warn"
                    >
                      No {label}
                    </span>
                  ))
                ) : (
                  <span className="rounded-full bg-paper px-2.5 py-1 text-[11px] font-semibold text-ink-soft">
                    No allergen filters
                  </span>
                )}
                <span className="rounded-full bg-paper px-2.5 py-1 text-[11px] font-semibold text-ink-soft">
                  Under {formatRupees(budget)}
                </span>
              </div>
            </div>
          </aside>
        </div>

        {quickPicks.length > 0 && (
          <section className="mt-9">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-[24px] leading-tight font-bold tracking-[-0.03em] text-ink">
                  Popular with your profile
                </h2>
                <p className="mt-1 text-xs text-ink-soft">
                  {dietLabel} picks that respect your saved allergen filters.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePage('home')}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-paper px-3.5 text-xs font-semibold text-pine transition hover:bg-mist"
              >
                See all dishes
                <ArrowRight size={13} />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {quickPicks.map((dish, index) => (
                <QuickDishCard
                  key={dish.id}
                  dish={dish}
                  delay={index * 55}
                  onAdd={() => onQuickAdd(dish)}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
