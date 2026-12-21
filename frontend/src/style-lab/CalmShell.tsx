import {
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Filter,
  Lock,
  MapPin,
  Mic,
  Minus,
  Paperclip,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sprout,
  Star,
  Terminal,
} from 'lucide-react'

import { mockChecks, mockOrder, mockToolCalls, quickFilters, sampleFoods } from './data'

const swatches = [
  { name: 'Paper', hex: '#F5F5F2' },
  { name: 'Surface', hex: '#FFFFFF' },
  { name: 'Ink', hex: '#171715' },
  { name: 'Pine', hex: '#16543F' },
  { name: 'Mist', hex: '#D5E4DD' },
  { name: 'Amber', hex: '#C98A2B' },
] as const

const orderStages = ['Placed', 'Accepted', 'Preparing', 'On the way', 'Delivered'] as const

function VegMark() {
  return (
    <span className="flex size-3.5 shrink-0 items-center justify-center rounded-[3px] border border-[#16543f]">
      <span className="size-1.5 rounded-full bg-[#16543f]" />
    </span>
  )
}

function SectionMark({ index, title }: { index: string; title: string }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <span className="lab-mono rounded-md border border-[#dcdbd5] bg-white px-2 py-1 text-[10px] font-medium tracking-wide text-[#6b6a63]">
        {index}
      </span>
      <span className="text-sm font-semibold text-[#171715]">{title}</span>
      <span className="h-px flex-1 bg-[#e2e1dc]" />
    </div>
  )
}

export function CalmShell() {
  return (
    <div className="theme-calm min-h-full bg-[#f5f5f2] text-[#171715] antialiased">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#e2e1dc] bg-white px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-[#16543f] text-white">
            <Sprout size={16} strokeWidth={2.2} />
          </span>
          <span className="text-[15px] font-bold tracking-[-0.01em]">twiggy</span>
          <span className="text-[#c7c6bf]">/</span>
          <span className="text-sm font-medium text-[#6b6a63]">Genie</span>
          <nav className="ml-6 hidden items-center gap-1 md:flex">
            {['Home', 'Orders', 'Addresses'].map((item, i) => (
              <button
                key={item}
                type="button"
                className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition ${
                  i === 0 ? 'bg-[#f1f1ed] text-[#171715]' : 'text-[#6b6a63] hover:text-[#171715]'
                }`}
              >
                {item}
              </button>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <span className="hidden items-center gap-2 text-xs text-[#6b6a63] lg:inline-flex">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full rounded-full bg-[#2d8a63]/30" />
              <span className="relative inline-flex size-2 rounded-full bg-[#2d8a63]" />
            </span>
            MCP · 8 tools connected
          </span>
          <span className="hidden h-4 w-px bg-[#e2e1dc] lg:block" />
          <span className="hidden items-center gap-1.5 text-xs font-medium text-[#4b4a45] sm:inline-flex">
            <MapPin size={13} className="text-[#6b6a63]" />
            {mockOrder.user.locality}, {mockOrder.user.city}
          </span>
          <button
            type="button"
            className="flex size-8 items-center justify-center rounded-lg bg-[#171715] text-[11px] font-semibold text-white"
            aria-label="Open profile for Aarav"
          >
            AS
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8">
        {/* 01 — Homepage sample */}
        <SectionMark index="01" title="Homepage sample" />

        <section className="rounded-2xl border border-[#e2e1dc] bg-[#fbfbf9] p-5 sm:p-8 lg:p-10">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-end">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-medium text-[#6b6a63]">
                <MapPin size={13} />
                Delivering to {mockOrder.user.locality}, {mockOrder.user.city}
              </p>
              <h1 className="mt-3 max-w-[18ch] text-[34px] leading-[1.08] font-semibold tracking-[-0.03em] sm:text-[44px]">
                Dinner, without the back-and-forth.
              </h1>
              <p className="mt-3 max-w-[52ch] text-[15px] leading-relaxed text-[#6b6a63]">
                Tell Genie what you're craving. It filters by diet, allergens, budget and arrival
                time before adding a single item.
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#e2e1dc] bg-white p-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#e7f0ec] text-[#16543f]">
                <ShieldCheck size={17} />
              </span>
              <div>
                <p className="text-xs font-semibold">Your rules are on</p>
                <p className="mt-0.5 text-[11px] text-[#6b6a63]">Veg only · No peanuts</p>
              </div>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-2 rounded-xl border border-[#dcdbd5] bg-white p-2 shadow-[0_1px_2px_rgba(23,23,21,0.04)] sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-2.5 px-2">
              <Search size={17} className="shrink-0 text-[#6b6a63]" />
              <input
                className="min-w-0 flex-1 bg-transparent py-2 text-sm text-[#171715] outline-none placeholder:text-[#8a8982]"
                placeholder="Search dishes, restaurants, or ask Genie…"
                aria-label="Search dishes, restaurants, or ask Genie"
              />
            </div>
            <div className="flex items-center gap-2 sm:border-l sm:border-[#e2e1dc] sm:pl-2">
              <button
                type="button"
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#e2e1dc] px-3 text-xs font-medium text-[#4b4a45] transition hover:bg-[#f4f4f1] sm:flex-none"
              >
                <SlidersHorizontal size={13} />
                Filters
              </button>
              <button
                type="button"
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#16543f] px-4 text-xs font-semibold text-white transition hover:bg-[#0f4331] sm:flex-none"
              >
                Find food
              </button>
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <Filter size={13} className="mr-1 text-[#8a8982]" />
            {quickFilters.map((filter, i) => (
              <button
                key={filter}
                type="button"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  i < 2
                    ? 'border-[#c9ddd4] bg-[#f4faf7] text-[#1c4c3a]'
                    : 'border-[#e2e1dc] bg-white text-[#4b4a45] hover:bg-[#f4f4f1]'
                }`}
              >
                {i < 2 && <Check size={12} strokeWidth={2.5} />}
                {filter}
              </button>
            ))}
          </div>

          <div className="mt-8 flex items-baseline justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold tracking-[-0.01em]">Good matches nearby</h2>
              <p className="mt-1 text-xs text-[#6b6a63]">
                Open now · Vegetarian · Peanut-free · Under 40 min
              </p>
            </div>
            <button
              type="button"
              className="hidden items-center gap-1 text-xs font-semibold text-[#16543f] hover:underline sm:inline-flex"
            >
              View all
              <ArrowRight size={13} />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {sampleFoods.map((food) => (
              <article
                key={food.id}
                className="group overflow-hidden rounded-xl border border-[#e2e1dc] bg-white transition hover:border-[#c4c3bb] hover:shadow-[0_6px_18px_-12px_rgba(23,23,21,0.35)]"
              >
                <div className="relative h-36 overflow-hidden bg-[#efeee9]">
                  <img
                    src={food.image}
                    alt={food.name}
                    className="size-full object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                  <span className="absolute top-2.5 left-2.5 rounded-md border border-[#e2e1dc] bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-[#4b4a45]">
                    {food.tag}
                  </span>
                </div>
                <div className="p-3.5">
                  <div className="flex items-start gap-2">
                    <span className="mt-1">
                      <VegMark />
                    </span>
                    <h3 className="min-w-0 flex-1 text-sm leading-snug font-semibold">
                      {food.name}
                    </h3>
                  </div>
                  <p className="mt-1 truncate pl-5.5 text-xs text-[#6b6a63]">{food.place}</p>
                  <div className="mt-2.5 flex items-center gap-2.5 pl-5.5 text-[11px] text-[#6b6a63]">
                    <span className="inline-flex items-center gap-1 font-medium text-[#171715]">
                      <Star size={11} className="fill-[#c98a2b] text-[#c98a2b]" />
                      {food.rating}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock size={11} />
                      {food.etaMins} min
                    </span>
                  </div>
                  <div className="mt-3.5 flex items-center justify-between border-t border-[#efeee9] pt-3">
                    <span className="text-sm font-semibold tabular-nums">₹{food.price}</span>
                    <button
                      type="button"
                      className="flex size-8 items-center justify-center rounded-lg bg-[#16543f] text-white transition hover:bg-[#0f4331]"
                      aria-label={`Add ${food.name} to cart`}
                    >
                      <Plus size={15} strokeWidth={2.4} />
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

          <section className="overflow-hidden rounded-2xl border border-[#e2e1dc] bg-[#fbfbf9]">
            <div className="grid lg:grid-cols-[minmax(0,1fr)_380px]">
              <main className="flex min-w-0 flex-col">
                <div className="flex items-start justify-between gap-4 border-b border-[#e2e1dc] bg-white px-5 py-4 sm:px-6">
                  <div>
                    <h2 className="text-[17px] leading-tight font-semibold tracking-[-0.01em]">
                      Genie
                    </h2>
                    <p className="mt-1 text-xs text-[#6b6a63]">
                      Ordering for {mockOrder.user.locality}, {mockOrder.user.city} · Veg · No
                      peanuts
                    </p>
                  </div>
                  <button
                    type="button"
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#dcdbd5] bg-white px-3 text-xs font-medium text-[#171715] transition hover:bg-[#f4f4f1]"
                  >
                    <Plus size={14} />
                    New chat
                  </button>
                </div>

                <div className="flex-1 space-y-6 px-5 py-6 sm:px-6">
                  <div className="flex justify-end">
                    <div className="max-w-[82%] rounded-xl rounded-br-sm border border-[#e2e1dc] bg-white px-4 py-3 text-[15px] leading-relaxed shadow-[0_1px_2px_rgba(23,23,21,0.03)]">
                      {mockOrder.userPrompt}
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border border-[#d5e4dd] bg-[#e7f0ec] text-[#16543f]">
                      <Sprout size={14} strokeWidth={2.2} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-semibold">Genie</span>
                        <span className="text-xs text-[#6b6a63]">7:42 PM</span>
                      </div>

                      <p className="mt-1.5 text-[15px] leading-7 text-[#2e2e2a]">
                        Found a good fit at{' '}
                        <strong className="font-semibold text-[#171715]">
                          Urban Junction 109
                        </strong>
                        . Pani Puri (Regular) is spice level 3, vegetarian and peanut-free — two
                        plates come to <strong className="font-semibold text-[#171715]">₹184</strong>{' '}
                        with an ETA of about{' '}
                        <strong className="font-semibold text-[#171715]">26 minutes</strong>.
                      </p>

                      <div className="mt-3 overflow-hidden rounded-lg border border-[#e2e1dc] bg-white">
                        <div className="flex items-center justify-between border-b border-[#eceae4] px-3.5 py-2.5">
                          <span className="flex items-center gap-2 text-xs font-semibold text-[#4b4a45]">
                            <Terminal size={13} />
                            Tool calls
                          </span>
                          <span className="flex items-center gap-1.5 text-[11px] text-[#6b6a63]">
                            <span className="lab-mono">4 completed · 940ms</span>
                            <ChevronUp size={13} />
                          </span>
                        </div>
                        <div className="divide-y divide-[#f3f2ee]">
                          {mockToolCalls.map((tool) => (
                            <div
                              key={tool.name}
                              className="flex items-center gap-2.5 px-3.5 py-2 text-[11.5px]"
                            >
                              <CheckCircle2 size={13} className="shrink-0 text-[#16543f]" />
                              <span className="lab-mono w-[132px] shrink-0 overflow-hidden text-ellipsis font-medium whitespace-nowrap text-[#171715]">
                                {tool.name}
                              </span>
                              <span className="lab-mono min-w-0 flex-1 truncate text-[#6b6a63]">
                                {tool.detail}
                              </span>
                              <span className="lab-mono w-11 shrink-0 text-right text-[#77766f]">
                                {tool.duration}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {mockChecks.map((check) => (
                          <span
                            key={check.label}
                            className="inline-flex items-center gap-1 rounded-md border border-[#d5e4dd] bg-[#f4faf7] px-2.5 py-1 text-xs font-medium text-[#1c4c3a]"
                          >
                            <Check size={12} strokeWidth={2.5} />
                            {check.label}
                          </span>
                        ))}
                      </div>

                      <p className="mt-3.5 text-[15px] leading-7 text-[#2e2e2a]">
                        Cart preview is ready. Want me to place the order?
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#16543f] px-3.5 text-sm font-semibold text-white transition hover:bg-[#0f4331]"
                        >
                          <Check size={15} strokeWidth={2.3} />
                          Place order
                        </button>
                        <button
                          type="button"
                          className="inline-flex h-9 items-center rounded-lg border border-[#dcdbd5] bg-white px-3.5 text-sm font-medium text-[#171715] transition hover:bg-[#f4f4f1]"
                        >
                          Change items
                        </button>
                        <button
                          type="button"
                          className="inline-flex h-9 items-center px-2 text-sm font-medium text-[#16543f] transition hover:underline"
                        >
                          View menu
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-t border-[#e2e1dc] bg-white px-5 py-3.5 sm:px-6">
                  <div className="flex items-center gap-1.5 rounded-xl border border-[#dcdbd5] bg-white p-1.5 shadow-[0_1px_2px_rgba(23,23,21,0.04)] focus-within:border-[#9bb8ac] focus-within:ring-2 focus-within:ring-[#16543f]/10">
                    <button
                      type="button"
                      className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[#6b6a63] transition hover:bg-[#f4f4f1]"
                      aria-label="Attach to message"
                    >
                      <Paperclip size={16} />
                    </button>
                    <input
                      className="min-w-0 flex-1 bg-transparent px-1 text-sm text-[#171715] outline-none placeholder:text-[#8a8982]"
                      placeholder="Message Genie…"
                      aria-label="Message Genie"
                    />
                    <button
                      type="button"
                      className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[#6b6a63] transition hover:bg-[#f4f4f1]"
                      aria-label="Use voice input"
                    >
                      <Mic size={16} />
                    </button>
                    <button
                      type="button"
                      className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#16543f] text-white transition hover:bg-[#0f4331]"
                      aria-label="Send message"
                    >
                      <ArrowUp size={15} strokeWidth={2.3} />
                    </button>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-3 text-[11px] text-[#6b6a63]">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck size={12} />
                      Genie checks allergens, diet and budget before adding to cart.
                    </span>
                    <span className="hidden shrink-0 sm:inline">Enter to send</span>
                  </div>
                </div>
              </main>

              <aside className="flex flex-col border-t border-[#e2e1dc] bg-white lg:border-t-0 lg:border-l">
                <div className="border-b border-[#e2e1dc] p-5">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-sm font-semibold">Cart</h2>
                    <span className="lab-mono text-[11px] text-[#6b6a63]">
                      {mockOrder.item.quantity} items
                    </span>
                  </div>
                  <div className="mt-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-semibold">
                        {mockOrder.restaurant.name}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-[#6b6a63]">
                        <VegMark />
                        {mockOrder.restaurant.cuisine} · {mockOrder.restaurant.distanceKm} km
                        <Star size={11} className="fill-[#c98a2b] text-[#c98a2b]" />
                        {mockOrder.restaurant.rating}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#d5e4dd] bg-[#f4faf7] px-2 py-1 text-[11px] font-medium text-[#1c4c3a]">
                      <Lock size={10} />
                      Preview
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 divide-x divide-[#e2e1dc] border-b border-[#e2e1dc] bg-[#fafaf8]">
                  <div className="px-4 py-3">
                    <p className="text-[11px] text-[#6b6a63]">Delivery</p>
                    <p className="mt-0.5 text-sm font-semibold tabular-nums">
                      {mockOrder.restaurant.etaMins} min
                    </p>
                  </div>
                  <div className="px-4 py-3">
                    <p className="text-[11px] text-[#6b6a63]">Distance</p>
                    <p className="mt-0.5 text-sm font-semibold tabular-nums">
                      {mockOrder.restaurant.distanceKm} km
                    </p>
                  </div>
                  <div className="px-4 py-3">
                    <p className="text-[11px] text-[#6b6a63]">Total</p>
                    <p className="mt-0.5 text-sm font-semibold tabular-nums">
                      ₹{mockOrder.totals.total}
                    </p>
                  </div>
                </div>

                <div className="border-b border-[#e2e1dc] p-5">
                  <div className="flex items-start gap-3">
                    <span className="mt-1">
                      <VegMark />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-semibold">{mockOrder.item.name}</p>
                        <span className="lab-mono text-sm font-medium tabular-nums">
                          ₹{mockOrder.item.lineTotal}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#6b6a63]">
                        Spice {mockOrder.item.spiceLevel} · ₹{mockOrder.item.price} each
                      </p>
                      <div className="mt-3 inline-flex h-8 items-center rounded-lg border border-[#dcdbd5] bg-white">
                        <button
                          type="button"
                          className="flex size-8 items-center justify-center text-[#6b6a63] transition hover:bg-[#f4f4f1]"
                          aria-label="Decrease quantity"
                        >
                          <Minus size={13} />
                        </button>
                        <span className="w-7 text-center text-xs font-semibold tabular-nums">
                          {mockOrder.item.quantity}
                        </span>
                        <button
                          type="button"
                          className="flex size-8 items-center justify-center text-[#6b6a63] transition hover:bg-[#f4f4f1]"
                          aria-label="Increase quantity"
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-b border-[#e2e1dc] p-5">
                  <p className="text-sm font-semibold">Genie checks</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {mockChecks.map((check) => (
                      <span
                        key={check.label}
                        className="flex items-center gap-2 rounded-lg border border-[#d5e4dd] bg-[#f4faf7] px-3 py-2.5 text-xs font-medium text-[#1c4c3a]"
                      >
                        <CheckCircle2 size={14} className="shrink-0" />
                        {check.label}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-5">
                  <div className="space-y-2.5 text-sm">
                    <div className="flex items-center justify-between text-[#6b6a63]">
                      <span>Item total</span>
                      <span className="font-medium text-[#171715] tabular-nums">
                        ₹{mockOrder.totals.subtotal}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[#6b6a63]">
                      <span>Delivery</span>
                      <span className="font-medium text-[#16543f]">Free</span>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[#e2e1dc] pt-3">
                    <span className="text-sm font-semibold">Total</span>
                    <span className="text-base font-semibold tabular-nums">
                      ₹{mockOrder.totals.total}
                    </span>
                  </div>
                </div>

                <div className="mt-auto border-t border-[#e2e1dc] bg-[#fafaf8] p-5">
                  <button
                    type="button"
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#16543f] text-sm font-semibold text-white transition hover:bg-[#0f4331]"
                  >
                    <Lock size={14} />
                    Place order · ₹{mockOrder.totals.total}
                  </button>
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#6b6a63]">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock size={11} />
                      Confirmation expires in 4:41
                    </span>
                    <span>Waits for your yes</span>
                  </div>
                </div>
              </aside>
            </div>
          </section>
        </div>

        {/* 03 — Component kit */}
        <div className="mt-12 pb-4">
          <SectionMark index="03" title="Component kit" />

          <section className="rounded-2xl border border-[#e2e1dc] bg-white p-5 sm:p-7 lg:p-8">
            <div>
              <p className="text-xs font-semibold text-[#6b6a63]">Color palette</p>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {swatches.map((swatch) => (
                  <div
                    key={swatch.hex}
                    className="overflow-hidden rounded-lg border border-[#e2e1dc] bg-white"
                  >
                    <div className="h-14" style={{ backgroundColor: swatch.hex }} />
                    <div className="px-2.5 py-2">
                      <p className="text-xs font-semibold">{swatch.name}</p>
                      <p className="lab-mono mt-0.5 text-[10px] text-[#6b6a63]">{swatch.hex}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
              <div>
                <p className="text-xs font-semibold text-[#6b6a63]">Typography</p>
                <h3 className="mt-3 text-[30px] leading-[1.1] font-semibold tracking-[-0.03em]">
                  Find dinner in one line.
                </h3>
                <p className="mt-2 max-w-[46ch] text-sm leading-relaxed text-[#4b4a45]">
                  Instrument Sans keeps long conversations and dense order details calm and
                  readable. IBM Plex Mono marks tool calls, IDs and timings.
                </p>
                <p className="lab-mono mt-3 rounded-lg bg-[#f5f5f2] px-3 py-2 text-[11px] text-[#4b4a45]">
                  search_restaurants · 4 completed · 412ms
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#6b6a63]">Buttons</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#16543f] px-3.5 text-sm font-semibold text-white"
                  >
                    Primary
                    <ArrowRight size={14} />
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-9 items-center rounded-lg border border-[#dcdbd5] bg-white px-3.5 text-sm font-medium text-[#171715]"
                  >
                    Secondary
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-9 items-center px-2.5 text-sm font-medium text-[#16543f]"
                  >
                    Ghost
                  </button>
                  <button
                    type="button"
                    disabled
                    className="inline-flex h-9 cursor-not-allowed items-center rounded-lg bg-[#eceae4] px-3.5 text-sm font-semibold text-[#9a9890]"
                  >
                    Disabled
                  </button>
                  <button
                    type="button"
                    className="flex size-9 items-center justify-center rounded-lg bg-[#16543f] text-white"
                    aria-label="Add"
                  >
                    <Plus size={16} />
                  </button>
                  <button
                    type="button"
                    className="flex size-9 items-center justify-center rounded-lg border border-[#dcdbd5] text-[#4b4a45]"
                    aria-label="More filters"
                  >
                    <Settings size={15} />
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <p className="text-xs font-semibold text-[#6b6a63]">Badges & chips</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[#d5e4dd] bg-[#f4faf7] px-2.5 py-1 text-xs font-medium text-[#1c4c3a]">
                    <VegMark />
                    Veg
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#f0d9b5] bg-[#fdf7ec] px-2.5 py-1 text-xs font-medium text-[#7a5312]">
                    Spice 3
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#d5e4dd] bg-[#f4faf7] px-2.5 py-1 text-xs font-medium text-[#1c4c3a]">
                    <Check size={12} />
                    Peanut-free
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1 text-xs font-medium text-[#4b4a45]">
                    <Clock size={12} />
                    26 min
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1 text-xs font-medium text-[#171715]">
                    <Star size={12} className="fill-[#c98a2b] text-[#c98a2b]" />
                    4.4
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#d5e4dd] bg-[#f4faf7] px-2.5 py-1 text-[11px] font-medium text-[#1c4c3a]">
                    <Lock size={10} />
                    Preview
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {quickFilters.map((filter, i) => (
                    <button
                      key={filter}
                      type="button"
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                        i === 0
                          ? 'border-[#c9ddd4] bg-[#f4faf7] text-[#1c4c3a]'
                          : 'border-[#e2e1dc] bg-white text-[#4b4a45]'
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#6b6a63]">Inputs & steppers</p>
                <div className="mt-3 space-y-2.5">
                  <div className="flex items-center gap-2 rounded-lg border border-[#dcdbd5] bg-white px-3">
                    <Search size={14} className="text-[#6b6a63]" />
                    <input
                      className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-[#8a8982]"
                      placeholder="Search dishes…"
                      aria-label="Search dishes sample"
                    />
                    <kbd className="lab-mono rounded border border-[#e2e1dc] bg-[#f5f5f2] px-1.5 py-0.5 text-[10px] text-[#6b6a63]">
                      /
                    </kbd>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="inline-flex h-9 items-center rounded-lg border border-[#dcdbd5] bg-white">
                      <button
                        type="button"
                        className="flex size-9 items-center justify-center text-[#6b6a63]"
                        aria-label="Decrease sample quantity"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-7 text-center text-sm font-semibold tabular-nums">2</span>
                      <button
                        type="button"
                        className="flex size-9 items-center justify-center text-[#6b6a63]"
                        aria-label="Increase sample quantity"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <label className="inline-flex items-center gap-2 rounded-lg border border-[#dcdbd5] bg-white px-3 py-2 text-xs font-medium">
                      <span className="flex size-4 items-center justify-center rounded border border-[#16543f] bg-[#16543f] text-white">
                        <Check size={11} strokeWidth={3} />
                      </span>
                      No peanuts
                    </label>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#dcdbd5] bg-white px-3 py-2 text-xs font-medium text-[#4b4a45]"
                    >
                      Sort: ETA
                      <ChevronDown size={13} />
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#6b6a63]">Order status</p>
                <ol className="mt-4 space-y-0">
                  {orderStages.map((stage, i) => {
                    const done = i <= 2
                    const current = i === 2
                    return (
                      <li key={stage} className="relative flex gap-3 pb-4 last:pb-0">
                        {i < orderStages.length - 1 && (
                          <span
                            className={`absolute top-4 left-[7px] h-full w-px ${
                              i < 2 ? 'bg-[#16543f]' : 'bg-[#e2e1dc]'
                            }`}
                          />
                        )}
                        <span
                          className={`relative mt-0.5 flex size-[15px] shrink-0 items-center justify-center rounded-full border-2 ${
                            done
                              ? 'border-[#16543f] bg-[#16543f]'
                              : 'border-[#dcdbd5] bg-white'
                          }`}
                        >
                          {done && <span className="size-1 rounded-full bg-white" />}
                        </span>
                        <div className="flex items-baseline gap-2">
                          <span
                            className={`text-xs font-medium ${
                              current ? 'text-[#171715]' : done ? 'text-[#4b4a45]' : 'text-[#9a9890]'
                            }`}
                          >
                            {stage}
                          </span>
                          {current && (
                            <span className="text-[10px] text-[#6b6a63]">· in progress</span>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ol>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
