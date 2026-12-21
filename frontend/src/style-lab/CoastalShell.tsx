import {
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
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
  Sun,
  Terminal,
  Waves,
} from 'lucide-react'

import { mockChecks, mockOrder, mockToolCalls, quickFilters, sampleFoods } from './data'

const swatches = [
  { name: 'Sand', hex: '#F4F0E2', dark: false },
  { name: 'Paper', hex: '#FFFDF7', dark: false },
  { name: 'Deep sea', hex: '#1D4A68', dark: true },
  { name: 'Ocean', hex: '#619DC6', dark: true },
  { name: 'Sky', hex: '#A6C8E2', dark: false },
  { name: 'Apricot', hex: '#F4BAA3', dark: false },
] as const

const orderStages = ['Placed', 'Accepted', 'Preparing', 'On the way', 'Delivered'] as const

function VegMark({ light = false }: { light?: boolean }) {
  return (
    <span
      className={`flex size-3.5 shrink-0 items-center justify-center rounded-[4px] border ${
        light ? 'border-[#9be2b8]' : 'border-[#2f7d52]'
      }`}
    >
      <span
        className={`size-1.5 rounded-full ${light ? 'bg-[#9be2b8]' : 'bg-[#2f7d52]'}`}
      />
    </span>
  )
}

function SectionMark({ index, title }: { index: string; title: string }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <span className="lab-mono rounded-full bg-[#1d4a68] px-2.5 py-1 text-[10px] font-medium tracking-wide text-[#f4f0e2]">
        {index}
      </span>
      <span className="text-sm font-semibold text-[#163247]">{title}</span>
      <span className="h-px flex-1 bg-[#dcd6c4]" />
    </div>
  )
}

export function CoastalShell() {
  return (
    <div className="theme-coastal min-h-full bg-[#f4f0e2] text-[#163247] antialiased">
      <header className="sticky top-0 z-20 border-b border-[#ded7c5] bg-[#f4f0e2]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-2xl bg-[#f4baa3] text-[#1d4a68]">
              <Sun size={19} strokeWidth={2.2} />
            </span>
            <span className="lab-display text-[24px] leading-none font-bold tracking-[-0.03em]">
              twiggy
            </span>
            <span className="rounded-full border border-[#c9dfef] bg-[#dceaf4] px-2.5 py-1 text-[11px] font-semibold text-[#1d4a68]">
              Genie
            </span>
            <nav className="ml-6 hidden items-center gap-1 lg:flex">
              {['Home', 'Discover', 'Orders'].map((item, i) => (
                <button
                  key={item}
                  type="button"
                  className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition ${
                    i === 0
                      ? 'bg-[#fffdf7] text-[#163247] shadow-[0_1px_2px_rgba(29,74,104,0.08)]'
                      : 'text-[#5d7386] hover:text-[#163247]'
                  }`}
                >
                  {item}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-full border border-[#ded7c5] bg-[#fffdf7] px-3.5 py-2 text-xs font-medium text-[#3f5b70] md:inline-flex">
              <MapPin size={13} className="text-[#619dc6]" />
              {mockOrder.user.locality}, {mockOrder.user.city}
            </span>
            <span className="hidden items-center gap-2 text-xs text-[#5d7386] xl:inline-flex">
              <Waves size={14} className="text-[#619dc6]" />
              MCP · 8 tools
            </span>
            <button
              type="button"
              className="flex size-9 items-center justify-center rounded-full bg-[#1d4a68] text-[11px] font-semibold text-[#fffdf7]"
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

        <section className="overflow-hidden rounded-[32px] border border-[#ded7c5] bg-[#fffdf7] p-5 sm:p-8 lg:p-10">
          <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:gap-12">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[#5d7386]">
                <MapPin size={13} className="text-[#619dc6]" />
                Fresh delivery in {mockOrder.user.locality}
              </p>
              <h1 className="lab-display mt-3 max-w-[14ch] text-[40px] leading-[0.98] font-bold tracking-[-0.045em] sm:text-[54px]">
                What sounds
                <br />
                <span className="text-[#619dc6]">good today?</span>
              </h1>
              <p className="mt-4 max-w-[44ch] text-[15px] leading-relaxed text-[#5d7386]">
                Search a dish, or tell Genie your mood, budget and timing. It checks every rule
                before anything lands in your basket.
              </p>

              <div className="mt-6 flex items-center gap-2 rounded-full border border-[#d9d2c0] bg-[#f4f0e2] p-1.5 pl-2 shadow-[0_14px_34px_-24px_rgba(29,74,104,0.5)]">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#fffdf7] text-[#619dc6]">
                  <Search size={17} />
                </span>
                <input
                  className="min-w-0 flex-1 bg-transparent px-1 text-sm text-[#163247] outline-none placeholder:text-[#8296a6]"
                  placeholder="Search biryani, pani puri, ramen…"
                  aria-label="Search dishes"
                />
                <button
                  type="button"
                  className="hidden size-10 shrink-0 items-center justify-center rounded-full text-[#5d7386] transition hover:bg-[#fffdf7] sm:flex"
                  aria-label="Use voice input"
                >
                  <Mic size={17} />
                </button>
                <button
                  type="button"
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#1d4a68] px-4 text-xs font-semibold text-[#fffdf7] transition hover:bg-[#163c56]"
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
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                      i < 2
                        ? 'border-[#f4baa3] bg-[#f9d9cc] text-[#6b3a2a]'
                        : 'border-[#e0dac9] bg-[#fffdf7] text-[#42607a] hover:bg-[#f4f0e2]'
                    }`}
                  >
                    {i < 2 && <Check size={12} strokeWidth={2.8} />}
                    {filter}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative overflow-hidden rounded-[28px] border border-[#e5dfcf] bg-[#f4f0e2]">
              <img
                src="/food/pav-bhaji.jpg"
                alt="Pav Bhaji special with buttered buns"
                className="h-[280px] w-full object-cover sm:h-[310px]"
              />
              <div className="absolute inset-x-3 bottom-3 rounded-[22px] border border-white/60 bg-[#fffdf7] p-4 shadow-[0_16px_34px_-20px_rgba(29,74,104,0.55)]">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#a05a3e]">Today's pick</p>
                    <p className="lab-display mt-0.5 truncate text-[19px] font-bold tracking-[-0.02em]">
                      Pav Bhaji (Special)
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5d7386]">
                      <span className="inline-flex items-center gap-1.5">
                        <VegMark />
                        Urban Junction 109
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={12} />
                        32 min
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#619dc6] text-[#fffdf7] transition hover:bg-[#4e8bb5]"
                    aria-label="Add Pav Bhaji to cart"
                  >
                    <Plus size={19} strokeWidth={2.4} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 flex items-end justify-between gap-4">
            <div>
              <h2 className="lab-display text-[26px] font-bold tracking-[-0.03em]">
                Popular near you
              </h2>
              <p className="mt-1 text-xs text-[#5d7386]">
                Matched to your rules · Open now · Under 40 min
              </p>
            </div>
            <button
              type="button"
              className="hidden items-center gap-1.5 rounded-full border border-[#dcd6c4] bg-[#f4f0e2] px-3.5 py-2 text-xs font-semibold text-[#1d4a68] transition hover:bg-[#ebe4cf] sm:inline-flex"
            >
              See all
              <ArrowRight size={13} />
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {sampleFoods.map((food) => (
              <article
                key={food.id}
                className="group rounded-[26px] border border-[#e7e1d2] bg-[#f4f0e2] p-3 transition hover:-translate-y-0.5 hover:border-[#d3c9b3] hover:shadow-[0_16px_34px_-24px_rgba(29,74,104,0.55)]"
              >
                <div className="relative h-36 overflow-hidden rounded-[20px] bg-[#e8e2d2]">
                  <img
                    src={food.image}
                    alt={food.name}
                    className="size-full object-cover transition duration-300 group-hover:scale-[1.04]"
                  />
                  <span className="absolute top-2.5 left-2.5 rounded-full bg-[#fffdf7] px-2.5 py-1 text-[10px] font-semibold text-[#1d4a68] shadow-[0_2px_8px_rgba(29,74,104,0.12)]">
                    {food.tag}
                  </span>
                </div>
                <div className="px-1 pt-3.5 pb-1">
                  <div className="flex items-start gap-2">
                    <span className="mt-1">
                      <VegMark />
                    </span>
                    <h3 className="min-w-0 flex-1 text-[15px] leading-snug font-semibold">
                      {food.name}
                    </h3>
                  </div>
                  <p className="mt-1 truncate pl-5.5 text-xs text-[#5d7386]">{food.place}</p>
                  <div className="mt-2.5 flex items-center gap-2.5 pl-5.5 text-[11px] text-[#5d7386]">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#163247]">
                      <Star size={11} className="fill-[#e2a056] text-[#e2a056]" />
                      {food.rating}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock size={11} />
                      {food.etaMins} min
                    </span>
                  </div>
                  <div className="mt-3.5 flex items-center justify-between border-t border-[#e0dac9] pt-3">
                    <span className="lab-display text-[19px] font-bold tracking-[-0.02em] tabular-nums">
                      ₹{food.price}
                    </span>
                    <button
                      type="button"
                      className="inline-flex h-8 items-center gap-1 rounded-full bg-[#fffdf7] px-3 text-xs font-semibold text-[#1d4a68] ring-1 ring-[#d9d2c0] transition hover:bg-[#1d4a68] hover:text-[#fffdf7] hover:ring-[#1d4a68]"
                      aria-label={`Add ${food.name} to cart`}
                    >
                      <Plus size={13} strokeWidth={2.4} />
                      Add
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

          <section className="overflow-hidden rounded-[32px] border border-[#ded7c5] bg-[#faf7ec]">
            <div className="grid lg:grid-cols-[minmax(0,1fr)_376px]">
              <main className="flex min-w-0 flex-col">
                <div className="flex items-start justify-between gap-4 border-b border-[#e6e0d0] bg-[#fffdf7] px-5 py-4 sm:px-6">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#f4baa3] text-[#1d4a68]">
                      <Sparkles size={17} />
                    </span>
                    <div>
                      <h2 className="lab-display text-[18px] leading-tight font-bold tracking-[-0.02em]">
                        Genie
                      </h2>
                      <p className="mt-0.5 text-xs text-[#5d7386]">
                        Ordering for {mockOrder.user.locality} · Veg · No peanuts
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[#dcd6c4] bg-[#fffdf7] px-3.5 text-xs font-semibold text-[#1d4a68] transition hover:bg-[#f4f0e2]"
                  >
                    <Plus size={14} />
                    New chat
                  </button>
                </div>

                <div className="flex-1 space-y-6 px-5 py-6 sm:px-6">
                  <div className="flex justify-end">
                    <div className="max-w-[82%] rounded-[24px] rounded-br-md bg-[#1d4a68] px-4 py-3 text-[15px] leading-relaxed text-[#fffdf7]">
                      {mockOrder.userPrompt}
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f4baa3] text-[#1d4a68]">
                      <Sparkles size={14} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-semibold">Genie</span>
                        <span className="text-xs text-[#758a9b]">just now</span>
                      </div>

                      <p className="mt-1.5 text-[15px] leading-7 text-[#3b556a]">
                        Found something sunny at{' '}
                        <strong className="font-semibold text-[#163247]">
                          Urban Junction 109
                        </strong>
                        . Pani Puri (Regular) is spice level 3, vegetarian and peanut-free — two
                        plates come to <strong className="font-semibold text-[#163247]">₹184</strong>{' '}
                        and arrive in about{' '}
                        <strong className="font-semibold text-[#163247]">26 minutes</strong>.
                      </p>

                      <div className="mt-3.5 overflow-hidden rounded-[20px] border border-[#e4decd] bg-[#fffdf7]">
                        <div className="flex items-center justify-between border-b border-[#eee8d8] px-4 py-2.5">
                          <span className="flex items-center gap-2 text-xs font-semibold text-[#3b556a]">
                            <Terminal size={13} className="text-[#619dc6]" />
                            Tool calls
                          </span>
                          <span className="flex items-center gap-1.5 text-[11px] text-[#758a9b]">
                            <span className="lab-mono">4 completed · 940ms</span>
                            <ChevronDown size={13} />
                          </span>
                        </div>
                        <div className="divide-y divide-[#f2eddf]">
                          {mockToolCalls.map((tool) => (
                            <div
                              key={tool.name}
                              className="flex items-center gap-2.5 px-4 py-2 text-[11.5px]"
                            >
                              <CheckCircle2 size={13} className="shrink-0 text-[#3f8f66]" />
                              <span className="lab-mono w-[128px] shrink-0 overflow-hidden text-ellipsis font-medium whitespace-nowrap text-[#163247]">
                                {tool.name}
                              </span>
                              <span className="lab-mono min-w-0 flex-1 truncate text-[#5d7386]">
                                {tool.detail}
                              </span>
                              <span className="lab-mono w-11 shrink-0 text-right text-[#8296a6]">
                                {tool.duration}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="mt-3.5 flex flex-wrap gap-2">
                        {mockChecks.map((check) => (
                          <span
                            key={check.label}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#bfe0cf] bg-[#eef8f2] px-3 py-1.5 text-xs font-semibold text-[#256a47]"
                          >
                            <Check size={12} strokeWidth={2.7} />
                            {check.label}
                          </span>
                        ))}
                      </div>

                      <p className="mt-4 text-[15px] leading-7 text-[#3b556a]">
                        Basket preview is ready. Shall I place the order?
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1d4a68] px-4 text-sm font-semibold text-[#fffdf7] transition hover:bg-[#163c56]"
                        >
                          <Check size={15} strokeWidth={2.4} />
                          Place order
                        </button>
                        <button
                          type="button"
                          className="inline-flex h-10 items-center rounded-full border border-[#d9d2c0] bg-[#fffdf7] px-4 text-sm font-semibold text-[#1d4a68] transition hover:bg-[#f4f0e2]"
                        >
                          Change items
                        </button>
                        <button
                          type="button"
                          className="inline-flex h-10 items-center px-2.5 text-sm font-semibold text-[#619dc6] transition hover:underline"
                        >
                          View menu
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-t border-[#e6e0d0] bg-[#fffdf7] px-5 py-4 sm:px-6">
                  <div className="flex items-center gap-2 rounded-full border border-[#e0dac9] bg-[#f4f0e2] p-1.5 pl-4">
                    <input
                      className="min-w-0 flex-1 bg-transparent text-sm text-[#163247] outline-none placeholder:text-[#8296a6]"
                      placeholder="Tell Genie what you're craving…"
                      aria-label="Message Genie"
                    />
                    <button
                      type="button"
                      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#fffdf7] text-[#5d7386] transition hover:text-[#1d4a68]"
                      aria-label="Use voice input"
                    >
                      <Mic size={16} />
                    </button>
                    <button
                      type="button"
                      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#619dc6] text-[#fffdf7] transition hover:bg-[#4e8bb5]"
                      aria-label="Send message"
                    >
                      <ArrowUp size={16} strokeWidth={2.4} />
                    </button>
                  </div>
                  <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-[#758a9b]">
                    <ShieldCheck size={12} />
                    Genie checks diet, allergens and budget before adding to cart.
                  </p>
                </div>
              </main>

              <aside className="flex flex-col border-t border-[#e6e0d0] bg-[#fffdf7] lg:border-t-0 lg:border-l">
                <div className="p-5">
                  <div className="rounded-[24px] bg-[#1d4a68] p-5 text-[#fffdf7]">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-semibold text-[#a6c8e2]">Your basket</p>
                        <p className="lab-display mt-0.5 text-[19px] font-bold tracking-[-0.02em]">
                          {mockOrder.restaurant.name}
                        </p>
                      </div>
                      <span className="rounded-full bg-[#2b5d7e] px-3 py-1 text-[11px] font-semibold text-[#dceaf4]">
                        {mockOrder.item.quantity} items
                      </span>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2b5d7e] px-3 py-1.5 font-semibold text-[#fffdf7]">
                        <Clock size={12} className="text-[#a6c8e2]" />
                        {mockOrder.restaurant.etaMins} min
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2b5d7e] px-3 py-1.5 font-semibold text-[#fffdf7]">
                        <Star size={11} className="fill-[#f4baa3] text-[#f4baa3]" />
                        {mockOrder.restaurant.rating}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[#b9d2e2]">
                        <VegMark light />
                        {mockOrder.restaurant.cuisine}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-start justify-between gap-3 rounded-[20px] border border-[#e7e1d2] bg-[#f4f0e2] p-4">
                    <div className="flex min-w-0 gap-2.5">
                      <span className="mt-1">
                        <VegMark />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">{mockOrder.item.name}</p>
                        <p className="mt-1 text-xs text-[#5d7386]">
                          Spice {mockOrder.item.spiceLevel} · ₹{mockOrder.item.price} each
                        </p>
                        <div className="mt-3 inline-flex items-center rounded-full border border-[#d9d2c0] bg-[#fffdf7]">
                          <button
                            type="button"
                            className="flex size-8 items-center justify-center rounded-full text-[#5d7386] transition hover:bg-[#f4f0e2]"
                            aria-label="Decrease quantity"
                          >
                            <Minus size={13} />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold tabular-nums">
                            {mockOrder.item.quantity}
                          </span>
                          <button
                            type="button"
                            className="flex size-8 items-center justify-center rounded-full text-[#5d7386] transition hover:bg-[#f4f0e2]"
                            aria-label="Increase quantity"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                    <span className="text-sm font-semibold tabular-nums">
                      ₹{mockOrder.item.lineTotal}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {mockChecks.map((check) => (
                      <span
                        key={check.label}
                        className="inline-flex items-center gap-1 rounded-full border border-[#bfe0cf] bg-[#eef8f2] px-2.5 py-1 text-[11px] font-semibold text-[#256a47]"
                      >
                        <Check size={11} strokeWidth={2.7} />
                        {check.label}
                      </span>
                    ))}
                  </div>

                  <div className="mt-4 rounded-[20px] border border-[#e7e1d2] bg-[#faf7ec] p-4 text-sm">
                    <div className="flex items-center justify-between text-[#5d7386]">
                      <span>Item total</span>
                      <span className="font-medium text-[#163247] tabular-nums">
                        ₹{mockOrder.totals.subtotal}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[#5d7386]">
                      <span>Delivery</span>
                      <span className="font-semibold text-[#256a47]">Free</span>
                    </div>
                    <div className="mt-3 flex items-end justify-between border-t border-[#e2dccb] pt-3">
                      <span className="text-sm font-semibold">To pay</span>
                      <span className="lab-display text-[28px] leading-none font-bold tabular-nums">
                        ₹{mockOrder.totals.total}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1d4a68] text-sm font-semibold text-[#fffdf7] transition hover:bg-[#163c56]"
                  >
                    Place order · ₹{mockOrder.totals.total}
                    <ArrowRight size={15} />
                  </button>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-[#758a9b]">
                    <span className="inline-flex items-center gap-1.5">
                      <Lock size={11} />
                      Confirmation held for 5 min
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

          <section className="rounded-[32px] border border-[#ded7c5] bg-[#fffdf7] p-5 sm:p-7 lg:p-8">
            <div>
              <p className="text-xs font-semibold text-[#5d7386]">Color palette · Color Hunt #619DC6</p>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {swatches.map((swatch) => (
                  <div
                    key={swatch.hex}
                    className="overflow-hidden rounded-[18px] border border-[#e7e1d2] bg-[#fffdf7]"
                  >
                    <div
                      className="flex h-16 items-end justify-end p-2"
                      style={{ backgroundColor: swatch.hex }}
                    >
                      <span
                        className={`size-2 rounded-full ${
                          swatch.dark ? 'bg-[#fffdf7]/70' : 'bg-[#1d4a68]/20'
                        }`}
                      />
                    </div>
                    <div className="px-3 py-2.5">
                      <p className="text-xs font-semibold">{swatch.name}</p>
                      <p className="lab-mono mt-0.5 text-[10px] text-[#5d7386]">{swatch.hex}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
              <div>
                <p className="text-xs font-semibold text-[#5d7386]">Typography</p>
                <h3 className="lab-display mt-3 text-[34px] leading-[1.02] font-bold tracking-[-0.04em]">
                  A brighter way to order.
                </h3>
                <p className="mt-2.5 max-w-[48ch] text-sm leading-relaxed text-[#3b556a]">
                  Bricolage Grotesque gives headings a warm, editorial bounce. Figtree keeps chat
                  and cart details light and legible; IBM Plex Mono marks tool calls.
                </p>
                <p className="lab-mono mt-3 inline-block rounded-full bg-[#f4f0e2] px-3.5 py-2 text-[11px] text-[#3b556a]">
                  search_restaurants · 4 completed · 412ms
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#5d7386]">Buttons</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1d4a68] px-4 text-sm font-semibold text-[#fffdf7]"
                  >
                    Primary
                    <ArrowRight size={14} />
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-10 items-center rounded-full bg-[#f4baa3] px-4 text-sm font-semibold text-[#4a271c]"
                  >
                    Apricot
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-10 items-center rounded-full border border-[#d9d2c0] bg-[#fffdf7] px-4 text-sm font-semibold text-[#1d4a68]"
                  >
                    Secondary
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-10 items-center px-2.5 text-sm font-semibold text-[#619dc6]"
                  >
                    Ghost
                  </button>
                  <button
                    type="button"
                    disabled
                    className="inline-flex h-10 cursor-not-allowed items-center rounded-full bg-[#e8e2d2] px-4 text-sm font-semibold text-[#9b988c]"
                  >
                    Disabled
                  </button>
                  <button
                    type="button"
                    className="flex size-10 items-center justify-center rounded-full bg-[#619dc6] text-[#fffdf7]"
                    aria-label="Add sample item"
                  >
                    <Plus size={17} />
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <p className="text-xs font-semibold text-[#5d7386]">Badges & chips</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#bfe0cf] bg-[#eef8f2] px-3 py-1.5 text-xs font-semibold text-[#256a47]">
                    <VegMark />
                    Veg
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#f4baa3] bg-[#f9d9cc] px-3 py-1.5 text-xs font-semibold text-[#6b3a2a]">
                    Spice 3
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#bfe0cf] bg-[#eef8f2] px-3 py-1.5 text-xs font-semibold text-[#256a47]">
                    <Check size={12} />
                    Peanut-free
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#d9d2c0] bg-[#f4f0e2] px-3 py-1.5 text-xs font-semibold text-[#3f5b70]">
                    <Clock size={12} />
                    26 min
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#d9d2c0] bg-[#f4f0e2] px-3 py-1.5 text-xs font-semibold text-[#3f5b70]">
                    <Star size={12} className="fill-[#e2a056] text-[#e2a056]" />
                    4.4
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#c9dfef] bg-[#dceaf4] px-3 py-1.5 text-[11px] font-semibold text-[#1d4a68]">
                    <Lock size={10} />
                    Preview
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {quickFilters.map((filter, i) => (
                    <button
                      key={filter}
                      type="button"
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                        i === 0
                          ? 'border-[#f4baa3] bg-[#f9d9cc] text-[#6b3a2a]'
                          : 'border-[#e0dac9] bg-[#fffdf7] text-[#42607a]'
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#5d7386]">Inputs & steppers</p>
                <div className="mt-3 space-y-3">
                  <div className="flex items-center gap-2 rounded-full border border-[#d9d2c0] bg-[#f4f0e2] px-4 py-2.5">
                    <Search size={15} className="text-[#619dc6]" />
                    <input
                      className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#8296a6]"
                      placeholder="Search dishes…"
                      aria-label="Search dishes sample"
                    />
                    <span className="lab-mono rounded-full bg-[#fffdf7] px-2 py-0.5 text-[10px] text-[#5d7386]">
                      /
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center rounded-full border border-[#d9d2c0] bg-[#fffdf7]">
                      <button
                        type="button"
                        className="flex size-9 items-center justify-center rounded-full text-[#5d7386]"
                        aria-label="Decrease sample quantity"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-7 text-center text-sm font-semibold tabular-nums">2</span>
                      <button
                        type="button"
                        className="flex size-9 items-center justify-center rounded-full text-[#5d7386]"
                        aria-label="Increase sample quantity"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <label className="inline-flex items-center gap-2 rounded-full border border-[#d9d2c0] bg-[#fffdf7] px-3.5 py-2.5 text-xs font-semibold">
                      <span className="flex size-4 items-center justify-center rounded-full bg-[#619dc6] text-white">
                        <Check size={11} strokeWidth={3} />
                      </span>
                      No peanuts
                    </label>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#d9d2c0] bg-[#fffdf7] px-3.5 py-2.5 text-xs font-semibold text-[#42607a]"
                    >
                      Sort: ETA
                      <ChevronDown size={13} />
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#5d7386]">Order status</p>
                <div className="mt-4 flex items-center">
                  {orderStages.map((stage, i) => {
                    const done = i <= 2
                    return (
                      <div key={stage} className="flex flex-1 items-center last:flex-none">
                        <div className="flex flex-col items-center gap-1.5">
                          <span
                            className={`flex size-5 items-center justify-center rounded-full ${
                              done ? 'bg-[#619dc6] text-[#fffdf7]' : 'bg-[#ece6d6] text-[#9b988c]'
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
                              done ? 'text-[#163247]' : 'text-[#9b988c]'
                            }`}
                          >
                            {stage}
                          </span>
                        </div>
                        {i < orderStages.length - 1 && (
                          <span
                            className={`mx-1.5 mb-5 h-0.5 flex-1 rounded-full ${
                              i < 2 ? 'bg-[#619dc6]' : 'bg-[#ece6d6]'
                            }`}
                          />
                        )}
                      </div>
                    )
                  })}
                </div>
                <div className="mt-5 rounded-[18px] border border-[#e7e1d2] bg-[#f4f0e2] p-3.5">
                  <p className="text-[11px] font-semibold text-[#5d7386]">Tool call row</p>
                  <div className="mt-2 flex items-center gap-2 text-[11px]">
                    <CheckCircle2 size={13} className="shrink-0 text-[#3f8f66]" />
                    <span className="lab-mono font-medium">get_menu</span>
                    <span className="min-w-0 flex-1 truncate text-[#5d7386]">
                      8 veg dishes, peanut-free
                    </span>
                    <span className="lab-mono text-[#8296a6]">218ms</span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
