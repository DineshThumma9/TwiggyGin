import type { ReactNode } from 'react'
import { Check, Clock, ShieldCheck, Star } from 'lucide-react'

import { RobotAvatar } from '@/components/genie/RobotAvatar'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { handleAppLinkClick } from '@/lib/navigation'
import { cn } from '@/lib/utils'

interface AuthLayoutProps {
  panelTitle: ReactNode
  panelDescription: string
  children: ReactNode
}

const sampleRules = ['Veg only', 'No peanut', 'Under ₹300'] as const

function BrandMark({ inverse = false }: { inverse?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-[14px] font-display text-[22px] leading-none font-bold',
          inverse ? 'bg-[#f2f5ef] text-[#16543f]' : 'bg-pine text-paper',
        )}
      >
        t
      </span>
      <span className="flex items-center gap-2">
        <span
          className={cn(
            'font-display text-[22px] leading-none font-bold tracking-[-0.04em]',
            inverse ? 'text-[#f2f5ef]' : 'text-ink',
          )}
        >
          twiggy
        </span>
        <span
          className={cn(
            'rounded-full px-2 py-0.5 text-[10px] font-semibold',
            inverse ? 'bg-white/10 text-[#f7ead2]' : 'bg-mist text-pine',
          )}
        >
          Genie
        </span>
      </span>
    </span>
  )
}

function SampleOrder() {
  return (
    <div className="relative mt-8 max-w-[430px]">
      <div
        aria-hidden="true"
        className="absolute -top-3 -right-2 rotate-2 rounded-full bg-[#e3a94a] px-3 py-1 text-[10px] font-semibold text-[#241807] shadow-[0_10px_24px_-12px_rgba(0,0,0,0.55)]"
      >
        Rules applied
      </div>

      <div className="rounded-[28px] bg-[#f2f5ef] p-3.5 text-[#171715] shadow-[0_34px_74px_-36px_rgba(0,0,0,0.72)]">
        <div className="flex items-center gap-2 px-1 pb-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#e7f0ec]">
            <RobotAvatar size={23} />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold">Genie</p>
            <p className="text-[10.5px] text-[#5c655e]">Checking live menus &amp; your rules</p>
          </div>
          <span className="ml-auto shrink-0 rounded-full bg-white px-2 py-1 text-[10px] font-semibold text-[#16543f]">
            Sample
          </span>
        </div>

        <div className="flex justify-end">
          <p className="max-w-[88%] rounded-[18px] rounded-br-md bg-[#16543f] px-3.5 py-2.5 text-xs leading-relaxed text-[#f2f5ef]">
            Something spicy under ₹300, no peanuts. I&apos;m veg.
          </p>
        </div>

        <div className="mt-3 flex gap-2.5 rounded-[20px] bg-white p-2.5">
          <img
            src="/food/dishes/chilli-paneer.webp"
            alt="Kadai Paneer"
            loading="lazy"
            className="size-[76px] shrink-0 rounded-[16px] object-cover"
          />
          <div className="min-w-0 flex-1 py-0.5">
            <p className="truncate font-display text-[15px] leading-tight font-bold tracking-[-0.02em]">
              Kadai Paneer
            </p>
            <p className="mt-1 truncate text-[11px] text-[#5c655e]">
              Tadka Cafe 73 · North Indian
            </p>
            <p className="mt-1.5 flex items-center gap-2 text-[11px] font-medium text-[#3f4842]">
              <span>₹272</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Clock size={10} />
                35 min
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Star size={10} className="fill-[#c98a2b] text-[#c98a2b]" />
                4.5
              </span>
            </p>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5 px-0.5">
          {sampleRules.map((rule) => (
            <span
              key={rule}
              className="inline-flex items-center gap-1 rounded-full bg-[#e7f0ec] px-2.5 py-1 text-[10.5px] font-semibold text-[#16543f]"
            >
              <Check size={10} strokeWidth={2.8} />
              {rule}
            </span>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#e2e5dd] px-0.5 pt-3">
          <p className="text-[11px] font-medium text-[#5c655e]">1 item · ₹272</p>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#f8edda] px-2.5 py-1 text-[10.5px] font-semibold text-[#7a4f12]">
            <ShieldCheck size={11} />
            Rules checked
          </span>
        </div>
      </div>
    </div>
  )
}

export function AuthLayout({ panelTitle, panelDescription, children }: AuthLayoutProps) {
  return (
    <div className="app-ambient min-h-dvh w-full overflow-x-hidden text-ink">
      <div className="flex min-h-dvh w-full">
        <aside className="auth-brand-panel relative hidden w-[46%] shrink-0 overflow-hidden text-[#f2f5ef] lg:sticky lg:top-0 lg:flex lg:h-dvh xl:w-[47%]">
          <div aria-hidden="true" className="auth-brand-grid pointer-events-none absolute inset-0" />

          <div className="relative z-10 flex h-full w-full flex-col p-9 xl:p-14">
            <a
              href="/landing"
              onClick={(event) => handleAppLinkClick(event, '/landing')}
              className="w-fit rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-[#f2f5ef]/60"
              aria-label="Twiggy landing page"
            >
              <BrandMark inverse />
            </a>

            <div className="my-auto max-w-[500px] py-8">
              <h2 className="font-display text-[42px] leading-[0.98] font-bold tracking-[-0.04em] text-[#f7f9f4] xl:text-[50px]">
                {panelTitle}
              </h2>
              <p className="mt-4 max-w-[43ch] text-sm leading-relaxed text-[#c3d8cd]">
                {panelDescription}
              </p>
              <SampleOrder />
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-medium text-[#a9c4b8]">
              <span>120 kitchens</span>
              <span aria-hidden="true" className="size-1 rounded-full bg-[#a9c4b8]/50" />
              <span>3,000 dishes</span>
              <span aria-hidden="true" className="size-1 rounded-full bg-[#a9c4b8]/50" />
              <span>6 cities</span>
              <span className="ml-auto inline-flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-[#62c795]" />
                8 MCP tools connected
              </span>
            </div>
          </div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between gap-3 px-5 pt-5 sm:px-8 sm:pt-6">
            <a
              href="/landing"
              onClick={(event) => handleAppLinkClick(event, '/landing')}
              className="w-fit rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-pine/35 lg:hidden"
              aria-label="Twiggy landing page"
            >
              <BrandMark />
            </a>
            <div className="ml-auto flex items-center gap-2">
              <a
                href="/landing"
                onClick={(event) => handleAppLinkClick(event, '/landing')}
                className="inline-flex h-9 items-center rounded-full border border-line bg-card px-3.5 text-xs font-medium text-ink-soft transition-colors hover:bg-mist hover:text-ink"
              >
                Tour
              </a>
              <a
                href="/"
                onClick={(event) => handleAppLinkClick(event, '/')}
                className="hidden h-9 items-center rounded-full border border-line bg-card px-3.5 text-xs font-medium text-ink-soft transition-colors hover:bg-mist hover:text-ink sm:inline-flex"
              >
                Open app
              </a>
              <ThemeToggle />
            </div>
          </header>

          <div className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8 sm:py-10 lg:py-12">
            <div className="rise-in w-full max-w-[480px]">{children}</div>
          </div>

          <footer className="px-5 pb-5 text-center text-[11px] font-medium text-ink-soft/75 sm:px-8 lg:text-left">
            Twiggy Genie · Order food from the app or any MCP assistant
          </footer>
        </main>
      </div>
    </div>
  )
}
