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
  Terminal,
} from 'lucide-react'

import { mockChecks, mockOrder, mockToolCalls, quickFilters, sampleFoods } from './data'

const swatches = [
  { name: 'Cream', hex: '#F7EEE5' },
  { name: 'Paper', hex: '#FFF9F4' },
  { name: 'Plum', hex: '#713B4B' },
  { name: 'Rose', hex: '#A65F70' },
  { name: 'Dusty', hex: '#DDAEAD' },
  { name: 'Ink', hex: '#2E1C22' },
] as const

const orderStages = ['Placed', 'Accepted', 'Preparing', 'On the way', 'Delivered'] as const

function VegMark() {
  return (
    <span className="flex size-3.5 shrink-0 items-center justify-center rounded-[3px] border border-[#56704c]">
      <span className="size-1.5 rounded-full bg-[#56704c]" />
    </span>
  )
}

function SectionMark({ index, title }: { index: string; title: string }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <span className="lab-display text-[13px] font-semibold text-[#713b4b] italic">
        {index}
      </span>
      <span className="text-sm font-semibold text-[#2e1c22]">{title}</span>
      <span className="h-px flex-1 bg-[#dcc9bd]" />
    </div>
  )
}

export function BerryShell() {
  return (
    <div className="theme-berry min-h-full bg-[#f7eee5] text-[#2e1c22] antialiased">
      <header className="sticky top-0 z-20 border-b border-[#dcc9bd] bg-[#f7eee5]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="lab-display text-[26px] leading-none font-semibold tracking-[-0.02em]">
              Twiggy
            </span>
            <span className="lab-display rounded-full border border-[#713b4b] px-2.5 py-0.5 text-[11px] font-medium text-[#713b4b] italic">
              Genie
            </span>
            <nav className="ml-7 hidden items-center gap-6 md:flex">
              {['Home', 'Menus', 'Orders'].map((item, i) => (
                <button
                  key={item}
                  type="button"
                  className={`border-b pb-0.5 text-[13px] font-medium transition ${
                    i === 0
                      ? 'border-[#713b4b] text-[#2e1c22]'
                      : 'border-transparent text-[#7d666d] hover:text-[#2e1c22]'
                  }`}
                >
                  {item}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden items-center gap-1.5 text-xs text-[#7d666d] lg:inline-flex">
              <MapPin size={13} className="text-[#a65f70]" />
              {mockOrder.user.locality}, {mockOrder.user.city}
            </span>
            <span className="lab-mono hidden rounded-sm border border-[#dcc9bd] bg-[#fff9f4] px-2 py-1 text-[10px] text-[#713b4b] sm:inline">
              MCP · 8 tools
            </span>
            <button
              type="button"
              className="flex size-9 items-center justify-center rounded-full bg-[#713b4b] text-[11px] font-semibold text-[#f7eee5]"
              aria-label="Open profile for Aarav"
            >
              AS
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
        {/* 01 — Homepage sample */}
        <SectionMark index="01" title="Homepage sample" />

        <section className="border border-[#dcc9bd] bg-[#fff9f4] p-5 sm:p-8 lg:p-10">
          <div className="grid items-center gap-9 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-12">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-medium text-[#7d666d]">
                <MapPin size={13} className="text-[#a65f70]" />
                Serving {mockOrder.user.locality}, {mockOrder.user.city}
              </p>
              <h1 className="lab-display mt-3 max-w-[15ch] text-[42px] leading-[0.98] font-semibold tracking-[-0.025em] sm:text-[54px]">
                A good meal, picked like a{' '}
                <span className="font-medium text-[#713b4b] italic">favorite dish.</span>
              </h1>
              <p className="mt-4 max-w-[46ch] text-[15px] leading-relaxed text-[#655158]">
                Browse the kitchen shelf, or let Genie read every menu against your diet, allergies
                and budget before it recommends a plate.
              </p>

              <div className="mt-7 flex items-center border border-[#713b4b] bg-[#fff9f4] p-1.5 shadow-[4px_4px_0_#ddaead]">
                <Search size={17} className="ml-2.5 shrink-0 text-[#713b4b]" />
                <input
                  className="min-w-0 flex-1 bg-transparent px-2.5 py-2 text-sm text-[#2e1c22] outline-none placeholder:text-[#9b868b]"
                  placeholder="Search biryani, chaat, ramen…"
                  aria-label="Search dishes"
                />
                <button
                  type="button"
                  className="hidden size-9 shrink-0 items-center justify-center text-[#7d666d] transition hover:text-[#713b4b] sm:flex"
                  aria-label="Use voice input"
                >
                  <Mic size={16} />
                </button>
                <button
                  type="button"
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-sm bg-[#713b4b] px-4 text-xs font-semibold text-[#f7eee5] transition hover:bg-[#5d2f3d]"
                >
                  Search
                  <ArrowRight size={13} />
                </button>
              </div>

              <div className="mt-4 flex flex-wrap gap-x-2 gap-y-2">
                {quickFilters.map((filter, i) => (
                  <button
                    key={filter}
                    type="button"
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      i < 2
                        ? 'border-[#713b4b] bg-[#713b4b] text-[#f7eee5]'
                        : 'border-[#d8c3b8] bg-[#fff9f4] text-[#655158] hover:border-[#a65f70]'
                    }`}
                  >
                    {i < 2 && <Check size={11} strokeWidth={2.8} />}
                    {filter}
                  </button>
                ))}
              </div>
            </div>

            <div className="mx-auto w-full max-w-[380px]">
              <div className="overflow-hidden rounded-t-[170px] rounded-b-lg border border-[#dcc9bd] bg-[#eadfd6]">
                <img
                  src="/food/salad.jpg"
                  alt="Garden protein bowl"
                  className="h-[290px] w-full object-cover"
                />
              </div>
              <div className="relative -mt-6 mx-3 flex items-end justify-between gap-3 border border-[#dcc9bd] bg-[#f7eee5] px-4 py-3.5">
                <div>
                  <p className="lab-mono text-[10px] text-[#a65f70]">No. 01 · Today's pick</p>
                  <p className="lab-display mt-1 text-[20px] leading-tight font-semibold">
                    Garden Protein Bowl
                  </p>
                  <p className="mt-1 text-xs text-[#7d666d]">Green Fork · 22 min · ₹219</p>
                </div>
                <button
                  type="button"
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#713b4b] text-[#f7eee5] transition hover:bg-[#5d2f3d]"
                  aria-label="Add Garden Protein Bowl to cart"
                >
                  <Plus size={18} />
                </button>
              </div>
            </div>
          </div>

          <div className="mt-12 border-t border-[#dcc9bd] pt-7">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="lab-display text-[27px] leading-none font-semibold tracking-[-0.02em]">
                  Today's picks
                </h2>
                <p className="mt-2 text-xs text-[#7d666d]">
                  Vegetarian · Peanut-free · From kitchens near you
                </p>
              </div>
              <button
                type="button"
                className="lab-display hidden items-center gap-1.5 text-sm font-medium text-[#713b4b] italic hover:underline sm:inline-flex"
              >
                View the full menu
                <ArrowRight size={14} />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-4">
              {sampleFoods.map((food, i) => (
                <article key={food.id} className="group">
                  <div className="relative overflow-hidden rounded-md border border-[#dcc9bd] bg-[#eadfd6]">
                    <img
                      src={food.image}
                      alt={food.name}
                      className="h-44 w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                    <span className="lab-mono absolute top-2.5 left-2.5 rounded-sm bg-[#f7eee5] px-2 py-0.5 text-[10px] font-medium text-[#713b4b]">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="absolute right-2.5 bottom-2.5 rounded-full bg-[#fff9f4] px-2.5 py-1 text-[10px] font-semibold text-[#713b4b]">
                      {food.tag}
                    </span>
                  </div>
                  <div className="mt-3">
                    <div className="flex items-start gap-2">
                      <span className="mt-1.5">
                        <VegMark />
                      </span>
                      <h3 className="lab-display min-w-0 flex-1 text-[20px] leading-tight font-semibold tracking-[-0.01em]">
                        {food.name}
                      </h3>
                    </div>
                    <p className="mt-1 pl-5.5 text-xs text-[#7d666d]">{food.place}</p>
                    <div className="mt-2 flex items-center gap-3 pl-5.5 text-[11px] text-[#7d666d]">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#2e1c22]">
                        <Star size={11} className="fill-[#c28a4b] text-[#c28a4b]" />
                        {food.rating}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={11} />
                        {food.etaMins} min
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-[#e3d3c8] pt-3">
                      <span className="lab-display text-[20px] font-semibold tabular-nums">
                        ₹{food.price}
                      </span>
                      <button
                        type="button"
                        className="inline-flex h-8 items-center gap-1 rounded-sm border border-[#713b4b] px-3 text-xs font-semibold text-[#713b4b] transition hover:bg-[#713b4b] hover:text-[#f7eee5]"
                        aria-label={`Add ${food.name} to cart`}
                      >
                        <Plus size={13} />
                        Add
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 02 — Ordering sample */}
        <div className="mt-12">
          <SectionMark index="02" title="Genie ordering sample" />

          <section className="overflow-hidden border border-[#dcc9bd] bg-[#fbf5ee]">
            <div className="grid lg:grid-cols-[minmax(0,1fr)_372px]">
              <main className="flex min-w-0 flex-col">
                <div className="flex items-start justify-between gap-4 border-b border-[#dcc9bd] bg-[#fff9f4] px-5 py-4 sm:px-6">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="lab-display text-[21px] leading-none font-semibold italic">
                        Genie
                      </span>
                      <span className="text-[11px] text-[#7d666d]">your menu reader</span>
                    </div>
                    <p className="mt-1.5 text-xs text-[#7d666d]">
                      Ordering for {mockOrder.user.locality} · Veg · No peanuts
                    </p>
                  </div>
                  <button
                    type="button"
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-sm border border-[#d8c3b8] bg-[#f7eee5] px-3 text-xs font-medium text-[#713b4b] transition hover:border-[#713b4b]"
                  >
                    <Plus size={13} />
                    New chat
                  </button>
                </div>

                <div className="flex-1 space-y-6 px-5 py-6 sm:px-6">
                  <div className="flex justify-end">
                    <div className="max-w-[82%] rounded-md rounded-br-none bg-[#713b4b] px-4 py-3 text-[15px] leading-relaxed text-[#f7eee5]">
                      {mockOrder.userPrompt}
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border border-[#713b4b] bg-[#fff9f4] text-[#713b4b]">
                      <Sparkles size={14} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-semibold">Genie</span>
                        <span className="text-xs text-[#9b868b]">just now</span>
                      </div>

                      <p className="mt-1.5 text-[15px] leading-7 text-[#4d3b41]">
                        A lovely match at{' '}
                        <strong className="font-semibold text-[#2e1c22]">
                          Urban Junction 109
                        </strong>
                        . Pani Puri (Regular) is spice level 3, vegetarian and peanut-free — two
                        plates come to <strong className="font-semibold text-[#2e1c22]">₹184</strong>{' '}
                        and arrive in about{' '}
                        <strong className="font-semibold text-[#2e1c22]">26 minutes</strong>.
                      </p>

                      <div className="mt-3.5 border border-[#dcc9bd] bg-[#fff9f4]">
                        <div className="flex items-center justify-between border-b border-[#e3d3c8] px-3.5 py-2.5">
                          <span className="flex items-center gap-2 text-xs font-semibold text-[#713b4b]">
                            <Terminal size={13} />
                            Tool calls
                          </span>
                          <span className="flex items-center gap-1.5 text-[11px] text-[#7d666d]">
                            <span className="lab-mono">4 completed · 940ms</span>
                            <ChevronDown size={13} />
                          </span>
                        </div>
                        <div className="divide-y divide-[#eee1d8]">
                          {mockToolCalls.map((tool) => (
                            <div
                              key={tool.name}
                              className="flex items-center gap-2.5 px-3.5 py-2 text-[11.5px]"
                            >
                              <CheckCircle2 size={13} className="shrink-0 text-[#56704c]" />
                              <span className="lab-mono w-[128px] shrink-0 overflow-hidden text-ellipsis font-medium whitespace-nowrap text-[#2e1c22]">
                                {tool.name}
                              </span>
                              <span className="lab-mono min-w-0 flex-1 truncate text-[#7d666d]">
                                {tool.detail}
                              </span>
                              <span className="lab-mono w-11 shrink-0 text-right text-[#9b868b]">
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
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#c6d4bc] bg-[#f3f7ef] px-3 py-1.5 text-xs font-medium text-[#425c39]"
                          >
                            <Check size={12} strokeWidth={2.6} />
                            {check.label}
                          </span>
                        ))}
                      </div>

                      <p className="mt-4 text-[15px] leading-7 text-[#4d3b41]">
                        The basket preview is ready. Shall I place the order?
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          className="inline-flex h-10 items-center gap-1.5 rounded-sm bg-[#713b4b] px-4 text-sm font-semibold text-[#f7eee5] transition hover:bg-[#5d2f3d]"
                        >
                          <Check size={15} strokeWidth={2.4} />
                          Place order
                        </button>
                        <button
                          type="button"
                          className="inline-flex h-10 items-center rounded-sm border border-[#713b4b] bg-[#fff9f4] px-4 text-sm font-semibold text-[#713b4b] transition hover:bg-[#f2e4dc]"
                        >
                          Change items
                        </button>
                        <button
                          type="button"
                          className="lab-display inline-flex h-10 items-center px-2 text-sm font-medium text-[#713b4b] italic transition hover:underline"
                        >
                          View menu
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-t border-[#dcc9bd] bg-[#fff9f4] px-5 py-4 sm:px-6">
                  <div className="flex items-center gap-2 border border-[#d8c3b8] bg-[#f7eee5] p-1.5 pl-4 focus-within:border-[#713b4b]">
                    <input
                      className="min-w-0 flex-1 bg-transparent text-sm text-[#2e1c22] outline-none placeholder:text-[#9b868b]"
                      placeholder="Ask Genie for something else…"
                      aria-label="Message Genie"
                    />
                    <button
                      type="button"
                      className="flex size-9 shrink-0 items-center justify-center text-[#7d666d] transition hover:text-[#713b4b]"
                      aria-label="Use voice input"
                    >
                      <Mic size={16} />
                    </button>
                    <button
                      type="button"
                      className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-[#713b4b] text-[#f7eee5] transition hover:bg-[#5d2f3d]"
                      aria-label="Send message"
                    >
                      <ArrowUp size={16} strokeWidth={2.3} />
                    </button>
                  </div>
                  <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-[#7d666d]">
                    <ShieldCheck size={12} />
                    Genie checks allergens, diet and budget before adding to cart.
                  </p>
                </div>
              </main>

              <aside className="flex flex-col border-t border-[#dcc9bd] bg-[#fff9f4] lg:border-t-0 lg:border-l">
                <div className="p-5">
                  <div className="flex items-center justify-between gap-3 border-b border-[#dcc9bd] pb-4">
                    <div>
                      <p className="lab-display text-[23px] leading-none font-semibold">
                        Your order
                      </p>
                      <p className="mt-1.5 text-xs text-[#7d666d]">{mockOrder.restaurant.name}</p>
                    </div>
                    <span className="lab-mono rounded-sm border border-[#d8c3b8] bg-[#f7eee5] px-2 py-1 text-[10px] text-[#713b4b]">
                      preview · {mockOrder.item.quantity} items
                    </span>
                  </div>

                  <div className="mt-4 flex items-center gap-3 rounded-md border border-[#dcc9bd] bg-[#f7eee5] px-3.5 py-3 text-xs">
                    <VegMark />
                    <span className="text-[#655158]">
                      {mockOrder.restaurant.cuisine} · {mockOrder.restaurant.distanceKm} km
                    </span>
                    <span className="ml-auto inline-flex items-center gap-1 font-semibold">
                      <Star size={11} className="fill-[#c28a4b] text-[#c28a4b]" />
                      {mockOrder.restaurant.rating}
                    </span>
                  </div>

                  <div className="mt-5 flex items-start justify-between gap-4">
                    <div className="flex min-w-0 gap-2.5">
                      <span className="mt-1">
                        <VegMark />
                      </span>
                      <div className="min-w-0">
                        <p className="lab-display text-[18px] leading-tight font-semibold">
                          {mockOrder.item.name}
                        </p>
                        <p className="mt-1 text-xs text-[#7d666d]">
                          Spice {mockOrder.item.spiceLevel} · ₹{mockOrder.item.price} each
                        </p>
                      </div>
                    </div>
                    <span className="lab-mono text-sm font-medium tabular-nums">
                      ₹{mockOrder.item.lineTotal}
                    </span>
                  </div>

                  <div className="mt-3 inline-flex h-8 items-center rounded-sm border border-[#d8c3b8] bg-[#f7eee5]">
                    <button
                      type="button"
                      className="flex size-8 items-center justify-center text-[#7d666d] transition hover:text-[#713b4b]"
                      aria-label="Decrease quantity"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="w-7 text-center text-xs font-semibold tabular-nums">
                      {mockOrder.item.quantity}
                    </span>
                    <button
                      type="button"
                      className="flex size-8 items-center justify-center text-[#7d666d] transition hover:text-[#713b4b]"
                      aria-label="Increase quantity"
                    >
                      <Plus size={13} />
                    </button>
                  </div>

                  <div className="mt-5 border-t border-dashed border-[#d8c3b8] pt-5">
                    <p className="lab-mono text-[10px] font-medium text-[#a65f70]">
                      Genie checks
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {mockChecks.map((check) => (
                        <span
                          key={check.label}
                          className="flex items-center gap-1.5 rounded-sm border border-[#c6d4bc] bg-[#f3f7ef] px-2.5 py-2 text-[11px] font-medium text-[#425c39]"
                        >
                          <CheckCircle2 size={12} className="shrink-0" />
                          {check.label}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 border-t border-dashed border-[#d8c3b8] pt-4 text-sm">
                    <div className="flex items-center justify-between text-[#7d666d]">
                      <span>Item total</span>
                      <span className="text-[#2e1c22] tabular-nums">₹{mockOrder.totals.subtotal}</span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[#7d666d]">
                      <span>Delivery</span>
                      <span className="font-medium text-[#56704c]">Free</span>
                    </div>
                    <div className="mt-3 flex items-end justify-between border-t border-[#dcc9bd] pt-3">
                      <span className="text-sm font-semibold">Total</span>
                      <span className="lab-display text-[30px] leading-none font-semibold tabular-nums">
                        ₹{mockOrder.totals.total}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-sm bg-[#713b4b] text-sm font-semibold text-[#f7eee5] transition hover:bg-[#5d2f3d]"
                  >
                    Place order · ₹{mockOrder.totals.total}
                    <ArrowRight size={15} />
                  </button>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-[#7d666d]">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock size={11} />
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

          <section className="border border-[#dcc9bd] bg-[#fff9f4] p-5 sm:p-7 lg:p-8">
            <div>
              <p className="text-xs font-semibold text-[#7d666d]">
                Color palette · Color Hunt #713B4B
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {swatches.map((swatch) => (
                  <div key={swatch.hex} className="border border-[#dcc9bd] bg-[#fff9f4]">
                    <div className="h-16" style={{ backgroundColor: swatch.hex }} />
                    <div className="px-2.5 py-2">
                      <p className="text-xs font-semibold">{swatch.name}</p>
                      <p className="lab-mono mt-0.5 text-[10px] text-[#7d666d]">{swatch.hex}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
              <div>
                <p className="text-xs font-semibold text-[#7d666d]">Typography</p>
                <h3 className="lab-display mt-3 text-[36px] leading-[1.02] font-semibold tracking-[-0.02em]">
                  An old-world table, <span className="font-medium text-[#713b4b] italic">one tap away.</span>
                </h3>
                <p className="mt-3 max-w-[48ch] text-sm leading-relaxed text-[#655158]">
                  Fraunces brings an editorial, supper-club warmth to headings and dish names. DM
                  Sans keeps conversation and cart details clear; IBM Plex Mono handles tool logs.
                </p>
                <p className="lab-mono mt-3 inline-block rounded-sm bg-[#f7eee5] px-3 py-2 text-[11px] text-[#713b4b]">
                  search_restaurants · 4 completed · 412ms
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#7d666d]">Buttons</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    className="inline-flex h-10 items-center gap-1.5 rounded-sm bg-[#713b4b] px-4 text-sm font-semibold text-[#f7eee5]"
                  >
                    Primary
                    <ArrowRight size={14} />
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-10 items-center rounded-sm border border-[#713b4b] bg-[#fff9f4] px-4 text-sm font-semibold text-[#713b4b]"
                  >
                    Secondary
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-10 items-center rounded-sm bg-[#ddaead] px-4 text-sm font-semibold text-[#3a1e26]"
                  >
                    Dusty
                  </button>
                  <button
                    type="button"
                    className="lab-display inline-flex h-10 items-center px-2.5 text-sm font-medium text-[#713b4b] italic"
                  >
                    Ghost
                  </button>
                  <button
                    type="button"
                    disabled
                    className="inline-flex h-10 cursor-not-allowed items-center rounded-sm bg-[#eadfd6] px-4 text-sm font-semibold text-[#b09a9e]"
                  >
                    Disabled
                  </button>
                  <button
                    type="button"
                    className="flex size-10 items-center justify-center rounded-full bg-[#713b4b] text-[#f7eee5]"
                    aria-label="Add sample item"
                  >
                    <Plus size={17} />
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <p className="text-xs font-semibold text-[#7d666d]">Badges & chips</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c6d4bc] bg-[#f3f7ef] px-3 py-1.5 text-xs font-medium text-[#425c39]">
                    <VegMark />
                    Veg
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#ddaead] bg-[#f8e4e3] px-3 py-1.5 text-xs font-medium text-[#713b4b]">
                    Spice 3
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#c6d4bc] bg-[#f3f7ef] px-3 py-1.5 text-xs font-medium text-[#425c39]">
                    <Check size={12} />
                    Peanut-free
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#d8c3b8] bg-[#f7eee5] px-3 py-1.5 text-xs font-medium text-[#655158]">
                    <Clock size={12} />
                    26 min
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#d8c3b8] bg-[#f7eee5] px-3 py-1.5 text-xs font-medium text-[#655158]">
                    <Star size={12} className="fill-[#c28a4b] text-[#c28a4b]" />
                    4.4
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-sm border border-[#d8c3b8] bg-[#fff9f4] px-2.5 py-1.5 text-[11px] font-medium text-[#713b4b]">
                    <Lock size={10} />
                    Preview
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {quickFilters.map((filter, i) => (
                    <button
                      key={filter}
                      type="button"
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                        i === 0
                          ? 'border-[#713b4b] bg-[#713b4b] text-[#f7eee5]'
                          : 'border-[#d8c3b8] bg-[#fff9f4] text-[#655158]'
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#7d666d]">Inputs & steppers</p>
                <div className="mt-3 space-y-3">
                  <div className="flex items-center gap-2 border border-[#d8c3b8] bg-[#f7eee5] px-3.5 focus-within:border-[#713b4b]">
                    <Search size={14} className="text-[#a65f70]" />
                    <input
                      className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none placeholder:text-[#9b868b]"
                      placeholder="Search dishes…"
                      aria-label="Search dishes sample"
                    />
                    <span className="lab-mono text-[10px] text-[#9b868b]">/</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex h-9 items-center rounded-sm border border-[#d8c3b8] bg-[#fff9f4]">
                      <button
                        type="button"
                        className="flex size-9 items-center justify-center text-[#7d666d]"
                        aria-label="Decrease sample quantity"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-7 text-center text-sm font-semibold tabular-nums">2</span>
                      <button
                        type="button"
                        className="flex size-9 items-center justify-center text-[#7d666d]"
                        aria-label="Increase sample quantity"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <label className="inline-flex items-center gap-2 rounded-sm border border-[#d8c3b8] bg-[#fff9f4] px-3 py-2 text-xs font-medium">
                      <span className="flex size-4 items-center justify-center rounded-sm bg-[#713b4b] text-[#f7eee5]">
                        <Check size={11} strokeWidth={3} />
                      </span>
                      No peanuts
                    </label>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 rounded-sm border border-[#d8c3b8] bg-[#fff9f4] px-3 py-2 text-xs font-medium text-[#655158]"
                    >
                      Sort: ETA
                      <ChevronDown size={13} />
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#7d666d]">Order status</p>
                <ol className="mt-4">
                  {orderStages.map((stage, i) => {
                    const done = i <= 2
                    const current = i === 2
                    return (
                      <li key={stage} className="relative flex gap-3 pb-3.5 last:pb-0">
                        {i < orderStages.length - 1 && (
                          <span
                            className={`absolute top-3.5 left-[5px] h-full w-px ${
                              i < 2 ? 'bg-[#713b4b]' : 'bg-[#dcc9bd]'
                            }`}
                          />
                        )}
                        <span
                          className={`relative mt-1 size-[11px] shrink-0 rounded-full border ${
                            done ? 'border-[#713b4b] bg-[#713b4b]' : 'border-[#cfbab0] bg-[#fff9f4]'
                          }`}
                        />
                        <span
                          className={`text-xs ${
                            current
                              ? 'font-semibold text-[#2e1c22]'
                              : done
                                ? 'text-[#655158]'
                                : 'text-[#b09a9e]'
                          }`}
                        >
                          {stage}
                          {current && (
                            <span className="lab-display ml-1.5 text-[11px] text-[#a65f70] italic">
                              in progress
                            </span>
                          )}
                        </span>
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
