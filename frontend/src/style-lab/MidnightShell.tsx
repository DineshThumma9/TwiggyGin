import {
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  Clock,
  Lock,
  MapPin,
  Mic,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Terminal,
} from 'lucide-react'

import { mockChecks, mockOrder, mockToolCalls, quickFilters, sampleFoods } from './data'

const swatches = [
  { name: 'Ember', hex: '#100D0B' },
  { name: 'Surface', hex: '#181310' },
  { name: 'Cream', hex: '#F5ECE1' },
  { name: 'Signal', hex: '#FF7A3D' },
  { name: 'Amber', hex: '#F5C26B' },
  { name: 'Mint', hex: '#86D993' },
] as const

const orderStages = ['Placed', 'Accepted', 'Preparing', 'On the way', 'Delivered'] as const

function VegMark() {
  return (
    <span className="flex size-3.5 shrink-0 items-center justify-center rounded-[4px] border border-[#86d993]">
      <span className="size-1.5 rounded-full bg-[#86d993]" />
    </span>
  )
}

function SectionMark({ index, title }: { index: string; title: string }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <span className="lab-mono rounded-full border border-[#3a2e24] bg-[#181310] px-2.5 py-1 text-[10px] font-medium tracking-wide text-[#ffb48a]">
        {index}
      </span>
      <span className="text-sm font-semibold text-[#f5ece1]">{title}</span>
      <span className="h-px flex-1 bg-[#2c231c]" />
    </div>
  )
}

export function MidnightShell() {
  return (
    <div className="theme-midnight relative min-h-full overflow-hidden bg-[#100d0b] text-[#f5ece1] antialiased">
      <div className="pointer-events-none absolute top-[-180px] left-[6%] h-[460px] w-[560px] rounded-full bg-[#ff7a3d]/10 blur-[130px]" />
      <div className="pointer-events-none absolute top-[38%] right-[-140px] h-[420px] w-[420px] rounded-full bg-[#f5c26b]/[0.05] blur-[120px]" />

      <div className="relative z-10">
        <header className="sticky top-0 z-20 border-b border-[#2a211a] bg-[#100d0b]/90 backdrop-blur-sm">
          <div className="mx-auto flex h-[68px] max-w-[1240px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-2xl bg-[#ff7a3d] text-[#1a120c]">
                <Sparkles size={18} strokeWidth={2.2} />
              </span>
              <span className="lab-display text-[29px] leading-none tracking-[-0.01em]">twiggy</span>
              <span className="mt-0.5 rounded-full border border-[#3a2e24] bg-[#181310] px-2.5 py-1 text-[11px] font-semibold text-[#f4c8a6]">
                Genie
              </span>
              <nav className="ml-6 hidden items-center gap-1 md:flex">
                {['Home', 'Orders', 'Profile'].map((item, i) => (
                  <button
                    key={item}
                    type="button"
                    className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition ${
                      i === 0
                        ? 'bg-[#241c16] text-[#f5ece1]'
                        : 'text-[#a99a89] hover:text-[#f5ece1]'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </nav>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="hidden items-center gap-1.5 rounded-full border border-[#2f251d] bg-[#171310] px-3.5 py-2 text-xs font-medium text-[#cdbda9] lg:inline-flex">
                <span className="relative flex size-1.5">
                  <span className="absolute inline-flex size-full rounded-full bg-[#86d993]/40" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-[#86d993]" />
                </span>
                MCP · 8 tools
              </span>
              <span className="hidden items-center gap-1.5 rounded-full border border-[#2f251d] bg-[#171310] px-3.5 py-2 text-xs font-medium text-[#cdbda9] sm:inline-flex">
                <MapPin size={13} className="text-[#ffb48a]" />
                {mockOrder.user.locality}, {mockOrder.user.city}
              </span>
              <button
                type="button"
                className="flex size-9 items-center justify-center rounded-full border border-[#3a2e24] bg-[#241b15] text-xs font-semibold text-[#f5ece1]"
                aria-label="Open profile for Aarav"
              >
                AS
              </button>
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8">
          {/* 01 — Homepage sample */}
          <SectionMark index="01" title="Homepage sample" />

          <section className="overflow-hidden rounded-[32px] border border-[#2f251d] bg-[#15110e] p-5 sm:p-8 lg:p-10">
            <div className="grid items-center gap-9 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-12">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-medium text-[#a99a89]">
                  <MapPin size={13} className="text-[#ff7a3d]" />
                  Late kitchen open in {mockOrder.user.locality}
                </p>
                <h1 className="lab-display mt-3 max-w-[15ch] text-[44px] leading-[0.95] tracking-[-0.01em] sm:text-[56px]">
                  Evening, {mockOrder.user.name}.{' '}
                  <span className="text-[#ff8c56] italic">What's the craving?</span>
                </h1>
                <p className="mt-4 max-w-[46ch] text-[15px] leading-relaxed text-[#b4a594]">
                  Tell Genie your mood, budget and timing. It reads the menu, respects your rules
                  and brings back one good option.
                </p>

                <div className="mt-6 flex items-center gap-2 rounded-full border border-[#332920] bg-[#100d0b] p-1.5 pl-5 transition focus-within:border-[#ff7a3d]/60">
                  <Search size={17} className="shrink-0 text-[#a99a89]" />
                  <input
                    className="min-w-0 flex-1 bg-transparent py-2 text-sm text-[#f5ece1] outline-none placeholder:text-[#8e7f70]"
                    placeholder="Search biryani, ramen, chaat…"
                    aria-label="Search dishes"
                  />
                  <button
                    type="button"
                    className="hidden size-10 shrink-0 items-center justify-center rounded-full border border-[#2f251d] text-[#b4a594] transition hover:bg-[#211a15] sm:flex"
                    aria-label="Use voice input"
                  >
                    <Mic size={16} />
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#ff7a3d] px-4 text-xs font-bold text-[#1a120c] transition hover:bg-[#ff945f]"
                  >
                    Find food
                    <ArrowRight size={14} />
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {quickFilters.map((filter, i) => (
                    <button
                      key={filter}
                      type="button"
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                        i < 2
                          ? 'border-[#ff7a3d]/40 bg-[#ff7a3d]/15 text-[#ffb48a]'
                          : 'border-[#332920] bg-[#181310] text-[#cdbda9] hover:border-[#5a4636]'
                      }`}
                    >
                      {i < 2 && <Check size={12} strokeWidth={2.7} className="text-[#86d993]" />}
                      {filter}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative overflow-hidden rounded-[28px] border border-[#30261e] bg-[#181310]">
                <img
                  src="/food/noodles.jpg"
                  alt="Spicy ramen bowl"
                  className="h-[290px] w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#100d0b] via-[#100d0b]/20 to-transparent" />
                <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-semibold text-[#ffb48a]">Tonight's pick</p>
                    <p className="lab-display mt-0.5 text-[25px] leading-none">Spicy Ramen Bowl</p>
                    <p className="mt-1.5 text-xs text-[#cdbda9]">East Bowl · 28 min · ₹229</p>
                  </div>
                  <button
                    type="button"
                    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#ff7a3d] text-[#1a120c] transition hover:bg-[#ff945f]"
                    aria-label="Add Spicy Ramen Bowl to cart"
                  >
                    <Plus size={19} strokeWidth={2.4} />
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-10 flex items-end justify-between gap-4">
              <div>
                <h2 className="lab-display text-[28px] leading-none">Hot right now</h2>
                <p className="mt-1.5 text-xs text-[#a99a89]">
                  Open kitchens · Veg-friendly · Under 35 min
                </p>
              </div>
              <button
                type="button"
                className="hidden items-center gap-1.5 rounded-full border border-[#332920] bg-[#181310] px-3.5 py-2 text-xs font-semibold text-[#e8d9c7] transition hover:border-[#5a4636] sm:inline-flex"
              >
                See all
                <ArrowRight size={13} />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {sampleFoods.map((food) => (
                <article
                  key={food.id}
                  className="group overflow-hidden rounded-[24px] border border-[#2f251d] bg-[#181310] p-3 transition hover:-translate-y-0.5 hover:border-[#4a392a]"
                >
                  <div className="relative h-36 overflow-hidden rounded-[18px] bg-[#241b15]">
                    <img
                      src={food.image}
                      alt={food.name}
                      className="size-full object-cover transition duration-300 group-hover:scale-[1.04]"
                    />
                    <span className="absolute top-2.5 left-2.5 rounded-full border border-white/10 bg-[#100d0b]/85 px-2.5 py-1 text-[10px] font-semibold text-[#f5ece1]">
                      {food.tag}
                    </span>
                  </div>
                  <div className="px-1.5 pt-3.5 pb-1">
                    <div className="flex items-start gap-2">
                      <span className="mt-1">
                        <VegMark />
                      </span>
                      <h3 className="min-w-0 flex-1 text-[15px] leading-snug font-semibold">
                        {food.name}
                      </h3>
                    </div>
                    <p className="mt-1 truncate pl-5.5 text-xs text-[#a99a89]">{food.place}</p>
                    <div className="mt-2.5 flex items-center gap-2.5 pl-5.5 text-[11px] text-[#a99a89]">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#f5ece1]">
                        <Star size={11} className="fill-[#f5c26b] text-[#f5c26b]" />
                        {food.rating}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={11} />
                        {food.etaMins} min
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#ffb48a]">
                        Spice {food.spice}
                      </span>
                    </div>
                    <div className="mt-3.5 flex items-center justify-between border-t border-[#2a211a] pt-3">
                      <span className="text-[17px] font-semibold tabular-nums">₹{food.price}</span>
                      <button
                        type="button"
                        className="flex size-8 items-center justify-center rounded-full bg-[#ff7a3d] text-[#1a120c] transition hover:bg-[#ff945f]"
                        aria-label={`Add ${food.name} to cart`}
                      >
                        <Plus size={15} strokeWidth={2.5} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* 02 — Ordering sample */}
          <div className="mt-12">
            <SectionMark index="02" title="Genie ordering sample" />

            <section className="overflow-hidden rounded-[32px] border border-[#30261e] bg-[#130f0c]">
              <div className="grid lg:grid-cols-[minmax(0,1fr)_372px]">
                <main className="flex min-w-0 flex-col">
                  <div className="flex items-start justify-between gap-4 border-b border-[#2a211a] bg-[#181310] px-5 py-4 sm:px-6">
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#ff7a3d] text-[#1a120c]">
                        <Sparkles size={16} />
                      </span>
                      <div>
                        <h2 className="lab-display text-[21px] leading-none">Genie</h2>
                        <p className="mt-1 text-xs text-[#a99a89]">
                          Ordering for {mockOrder.user.locality} · Veg · No peanuts
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[#332920] bg-[#130f0c] px-3.5 text-xs font-semibold text-[#e8d9c7] transition hover:border-[#5a4636]"
                    >
                      <Plus size={14} />
                      New chat
                    </button>
                  </div>

                  <div className="flex-1 space-y-6 px-5 py-6 sm:px-6">
                    <div className="flex justify-end">
                      <div className="max-w-[82%] rounded-[22px] rounded-br-md border border-[#33281f] bg-[#241c16] px-4 py-3 text-[15px] leading-relaxed text-[#f5ece1]">
                        {mockOrder.userPrompt}
                      </div>
                    </div>

                    <div className="flex gap-3.5">
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-[#ff7a3d] text-[#1a120c]">
                        <Sparkles size={15} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-semibold">Genie</span>
                          <span className="text-xs text-[#8e7f70]">just now</span>
                        </div>

                        <div className="relative mt-4 space-y-3.5 pl-5 before:absolute before:top-1.5 before:bottom-1.5 before:left-[3px] before:w-px before:bg-[#3a2e24]">
                          {mockToolCalls.map((tool) => (
                            <div key={tool.name} className="relative">
                              <span className="absolute top-1.5 -left-[20px] size-[7px] rounded-full bg-[#ff7a3d] ring-4 ring-[#130f0c]" />
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="lab-mono text-[11px] font-medium text-[#ffb48a]">
                                    {tool.name}
                                  </p>
                                  <p className="mt-0.5 text-[13px] leading-5 text-[#cfc1b1]">
                                    {tool.summary}
                                  </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-2 pt-0.5 text-[10px] text-[#8e7f70]">
                                  <span className="lab-mono">{tool.duration}</span>
                                  <Check size={12} strokeWidth={2.5} className="text-[#86d993]" />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        <p className="mt-4 text-[15px] leading-7 text-[#d9cbbb]">
                          Found a hot pick at{' '}
                          <strong className="font-semibold text-[#f5ece1]">
                            Urban Junction 109
                          </strong>
                          . Pani Puri (Regular) is spice level 3 — vegetarian, peanut-free, and{' '}
                          <strong className="font-semibold text-[#f5ece1]">
                            ₹116 under your ₹300
                          </strong>{' '}
                          budget. Two plates land in about{' '}
                          <strong className="font-semibold text-[#f5ece1]">26 minutes</strong>.
                        </p>

                        <div className="mt-4 flex flex-wrap gap-2">
                          {mockChecks.map((check) => (
                            <span
                              key={check.label}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#332920] bg-[#18130f] px-3 py-1.5 text-xs font-medium text-[#e8d9c7]"
                            >
                              <Check size={11} strokeWidth={2.7} className="text-[#86d993]" />
                              {check.label}
                            </span>
                          ))}
                        </div>

                        <p className="mt-4 text-[15px] font-medium text-[#f5ece1]">
                          Shall I place it?
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#ff7a3d] px-5 text-sm font-bold text-[#1a120c] transition hover:bg-[#ff945f]"
                          >
                            Yes, place order
                            <ArrowRight size={15} />
                          </button>
                          <button
                            type="button"
                            className="inline-flex h-11 items-center rounded-full border border-[#3a2e24] bg-[#171310] px-5 text-sm font-semibold text-[#e8d9c7] transition hover:border-[#5a4636] hover:bg-[#1f1813]"
                          >
                            Swap something
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-[#2a211a] bg-[#181310] px-5 py-4 sm:px-6">
                    <div className="flex items-center gap-2 rounded-full border border-[#332920] bg-[#130f0c] p-1.5 pl-5 focus-within:border-[#ff7a3d]/60">
                      <input
                        className="min-w-0 flex-1 bg-transparent text-sm text-[#f5ece1] outline-none placeholder:text-[#8e7f70]"
                        placeholder="Tell Genie what you're craving…"
                        aria-label="Message Genie"
                      />
                      <button
                        type="button"
                        className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[#2f251d] text-[#b4a594] transition hover:bg-[#211a15]"
                        aria-label="Use voice input"
                      >
                        <Mic size={16} />
                      </button>
                      <button
                        type="button"
                        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#ff7a3d] text-[#1a120c] transition hover:bg-[#ff945f]"
                        aria-label="Send message"
                      >
                        <ArrowUp size={16} strokeWidth={2.3} />
                      </button>
                    </div>
                    <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-[#8e7f70]">
                      <ShieldCheck size={12} />
                      Genie checks your allergies, diet and budget before anything is added.
                    </p>
                  </div>
                </main>

                <aside className="flex flex-col border-t border-[#2a211a] bg-[#181310] lg:border-t-0 lg:border-l">
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3 border-b border-[#2a211a] pb-4">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#ffb48a]">Order preview</p>
                        <p className="mt-1 truncate text-[18px] font-semibold text-[#f5ece1]">
                          {mockOrder.restaurant.name}
                        </p>
                        <p className="mt-1 text-xs text-[#a99a89]">
                          {mockOrder.restaurant.cuisine} · {mockOrder.restaurant.distanceKm} km
                          away
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#3a2e24] px-2.5 py-1 text-xs font-medium text-[#e8d9c7]">
                        <Star size={11} className="fill-[#ffb48a] text-[#ffb48a]" />
                        {mockOrder.restaurant.rating}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ff7a3d]/25 bg-[#ff7a3d]/10 px-3 py-1.5 text-xs font-semibold text-[#ffb48a]">
                        <Clock size={13} />
                        {mockOrder.restaurant.etaMins} min
                      </span>
                      <span className="text-xs text-[#a99a89]">Arrives hot · Free delivery</span>
                    </div>

                    <div className="mt-5 flex items-start justify-between gap-4">
                      <div className="flex min-w-0 gap-3">
                        <span className="mt-1">
                          <VegMark />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[15px] leading-snug font-semibold">
                            {mockOrder.item.name}
                          </p>
                          <p className="mt-1 text-xs text-[#a99a89]">
                            Spice level {mockOrder.item.spiceLevel} · ₹{mockOrder.item.price} each
                          </p>
                        </div>
                      </div>
                      <span className="text-[15px] font-semibold tabular-nums">
                        ₹{mockOrder.item.lineTotal}
                      </span>
                    </div>

                    <div className="mt-3 inline-flex items-center rounded-full border border-[#332920] bg-[#130f0c]">
                      <button
                        type="button"
                        className="flex size-8 items-center justify-center rounded-full text-[#b4a594] transition hover:bg-[#211a15]"
                        aria-label="Decrease quantity"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="w-7 text-center text-sm font-semibold tabular-nums">
                        {mockOrder.item.quantity}
                      </span>
                      <button
                        type="button"
                        className="flex size-8 items-center justify-center rounded-full text-[#b4a594] transition hover:bg-[#211a15]"
                        aria-label="Increase quantity"
                      >
                        <Plus size={13} />
                      </button>
                    </div>

                    <div className="mt-5 rounded-2xl border border-[#281f18] bg-[#120e0c] p-4">
                      <div className="space-y-2.5 text-sm">
                        <div className="flex items-center justify-between text-[#a99a89]">
                          <span>Item total</span>
                          <span className="font-medium text-[#e8d9c7] tabular-nums">
                            ₹{mockOrder.totals.subtotal}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[#a99a89]">
                          <span>Delivery</span>
                          <span className="font-medium text-[#86d993]">Free</span>
                        </div>
                      </div>
                      <div className="mt-3 flex items-end justify-between border-t border-[#281f18] pt-3">
                        <span className="text-sm text-[#cdbda9]">To pay</span>
                        <span className="lab-display text-[34px] leading-none tabular-nums">
                          ₹{mockOrder.totals.total}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between rounded-full border border-[#274633] bg-[#14241a] px-4 py-2.5 text-xs text-[#a6e6b8]">
                      <span className="inline-flex items-center gap-1.5">
                        <Lock size={11} />
                        Confirmation held for 5 min
                      </span>
                      <Check size={13} strokeWidth={2.6} />
                    </div>

                    <button
                      type="button"
                      className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#ff7a3d] text-sm font-bold text-[#1a120c] transition hover:bg-[#ff945f]"
                    >
                      Place order · ₹{mockOrder.totals.total}
                      <ArrowRight size={16} />
                    </button>

                    <p className="mt-3 text-center text-xs text-[#8e7f70]">
                      Genie waits for your yes before ordering.
                    </p>
                  </div>
                </aside>
              </div>
            </section>
          </div>

          {/* 03 — Component kit */}
          <div className="mt-12 pb-4">
            <SectionMark index="03" title="Component kit" />

            <section className="rounded-[32px] border border-[#2f251d] bg-[#15110e] p-5 sm:p-7 lg:p-8">
              <div>
                <p className="text-xs font-semibold text-[#a99a89]">
                  Color palette · warm midnight
                </p>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  {swatches.map((swatch) => (
                    <div
                      key={swatch.hex}
                      className="overflow-hidden rounded-2xl border border-[#2f251d] bg-[#181310]"
                    >
                      <div className="h-16" style={{ backgroundColor: swatch.hex }} />
                      <div className="px-3 py-2.5">
                        <p className="text-xs font-semibold">{swatch.name}</p>
                        <p className="lab-mono mt-0.5 text-[10px] text-[#a99a89]">{swatch.hex}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
                <div>
                  <p className="text-xs font-semibold text-[#a99a89]">Typography</p>
                  <h3 className="lab-display mt-3 text-[38px] leading-[1.02]">
                    Late-night cravings,{' '}
                    <span className="text-[#ff8c56] italic">handled quietly.</span>
                  </h3>
                  <p className="mt-3 max-w-[48ch] text-sm leading-relaxed text-[#b4a594]">
                    Instrument Serif gives headings a moody, cinematic voice. Manrope stays crisp
                    for chat and cart details, while JetBrains Mono labels tool activity.
                  </p>
                  <p className="lab-mono mt-3 inline-block rounded-full border border-[#332920] bg-[#181310] px-3.5 py-2 text-[11px] text-[#ffb48a]">
                    search_restaurants · 4 completed · 412ms
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#a99a89]">Buttons</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#ff7a3d] px-5 text-sm font-bold text-[#1a120c]"
                    >
                      Primary
                      <ArrowRight size={14} />
                    </button>
                    <button
                      type="button"
                      className="inline-flex h-11 items-center rounded-full border border-[#3a2e24] bg-[#181310] px-5 text-sm font-semibold text-[#e8d9c7]"
                    >
                      Secondary
                    </button>
                    <button
                      type="button"
                      className="inline-flex h-11 items-center px-3 text-sm font-semibold text-[#ffb48a]"
                    >
                      Ghost
                    </button>
                    <button
                      type="button"
                      disabled
                      className="inline-flex h-11 cursor-not-allowed items-center rounded-full bg-[#241c16] px-5 text-sm font-semibold text-[#6f6257]"
                    >
                      Disabled
                    </button>
                    <button
                      type="button"
                      className="flex size-11 items-center justify-center rounded-full bg-[#ff7a3d] text-[#1a120c]"
                      aria-label="Add sample item"
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <p className="text-xs font-semibold text-[#a99a89]">Badges & chips</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#332920] bg-[#181310] px-3 py-1.5 text-xs font-medium text-[#e8d9c7]">
                      <VegMark />
                      Veg
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#5a3a26] bg-[#2a1a11] px-3 py-1.5 text-xs font-medium text-[#ffb48a]">
                      Spice 3
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#274633] bg-[#14241a] px-3 py-1.5 text-xs font-medium text-[#a6e6b8]">
                      <Check size={12} />
                      Peanut-free
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#332920] bg-[#181310] px-3 py-1.5 text-xs font-medium text-[#cdbda9]">
                      <Clock size={12} className="text-[#ffb48a]" />
                      26 min
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#332920] bg-[#181310] px-3 py-1.5 text-xs font-medium text-[#f5ece1]">
                      <Star size={12} className="fill-[#f5c26b] text-[#f5c26b]" />
                      4.4
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#332920] bg-[#100d0b] px-3 py-1.5 text-[11px] font-medium text-[#e8d9c7]">
                      <Lock size={10} />
                      Preview
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {quickFilters.map((filter, i) => (
                      <button
                        key={filter}
                        type="button"
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${
                          i === 0
                            ? 'border-[#ff7a3d]/40 bg-[#ff7a3d]/15 text-[#ffb48a]'
                            : 'border-[#332920] bg-[#181310] text-[#cdbda9]'
                        }`}
                      >
                        {filter}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#a99a89]">Inputs & steppers</p>
                  <div className="mt-3 space-y-3">
                    <div className="flex items-center gap-2 rounded-full border border-[#332920] bg-[#100d0b] px-4">
                      <Search size={14} className="text-[#a99a89]" />
                      <input
                        className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none placeholder:text-[#8e7f70]"
                        placeholder="Search dishes…"
                        aria-label="Search dishes sample"
                      />
                      <span className="lab-mono rounded-full border border-[#2f251d] px-2 py-0.5 text-[10px] text-[#a99a89]">
                        /
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex h-9 items-center rounded-full border border-[#332920] bg-[#181310]">
                        <button
                          type="button"
                          className="flex size-9 items-center justify-center text-[#b4a594]"
                          aria-label="Decrease sample quantity"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="w-7 text-center text-sm font-semibold tabular-nums">2</span>
                        <button
                          type="button"
                          className="flex size-9 items-center justify-center text-[#b4a594]"
                          aria-label="Increase sample quantity"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      <label className="inline-flex items-center gap-2 rounded-full border border-[#332920] bg-[#181310] px-3.5 py-2 text-xs font-medium text-[#e8d9c7]">
                        <span className="flex size-4 items-center justify-center rounded-full bg-[#ff7a3d] text-[#1a120c]">
                          <Check size={11} strokeWidth={3} />
                        </span>
                        No peanuts
                      </label>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#332920] bg-[#181310] px-3.5 py-2 text-xs font-medium text-[#cdbda9]"
                      >
                        Sort: ETA
                        <ChevronDown size={13} />
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#a99a89]">Order status & tool log</p>
                  <div className="mt-4 flex items-center">
                    {orderStages.map((stage, i) => {
                      const done = i <= 2
                      return (
                        <div key={stage} className="flex flex-1 items-center last:flex-none">
                          <div className="flex flex-col items-center gap-1.5">
                            <span
                              className={`flex size-5 items-center justify-center rounded-full ${
                                done
                                  ? 'bg-[#ff7a3d] text-[#1a120c]'
                                  : 'bg-[#241c16] text-[#6f6257]'
                              }`}
                            >
                              {done ? (
                                <Check size={11} strokeWidth={3} />
                              ) : (
                                <span className="text-[9px] font-bold">{i + 1}</span>
                              )}
                            </span>
                            <span
                              className={`text-[9px] font-medium ${
                                done ? 'text-[#e8d9c7]' : 'text-[#6f6257]'
                              }`}
                            >
                              {stage}
                            </span>
                          </div>
                          {i < orderStages.length - 1 && (
                            <span
                              className={`mx-1.5 mb-5 h-0.5 flex-1 rounded-full ${
                                i < 2 ? 'bg-[#ff7a3d]' : 'bg-[#2f251d]'
                              }`}
                            />
                          )}
                        </div>
                      )
                    })}
                  </div>
                  <div className="mt-5 rounded-2xl border border-[#2f251d] bg-[#181310] p-3.5">
                    <div className="flex items-center gap-2 text-[11px]">
                      <Check size={12} strokeWidth={2.7} className="shrink-0 text-[#86d993]" />
                      <span className="lab-mono font-medium text-[#ffb48a]">get_menu</span>
                      <span className="min-w-0 flex-1 truncate text-[#a99a89]">
                        8 veg dishes, peanut-free
                      </span>
                      <span className="lab-mono text-[#8e7f70]">218ms</span>
                    </div>
                    <div className="mt-2.5 border-t border-[#2a211a] pt-2.5">
                      <p className="flex items-center gap-1.5 text-[11px] text-[#a99a89]">
                        <Terminal size={12} />
                        4 tool calls · all passed
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
