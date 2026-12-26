import { useEffect, useMemo, useRef, useState, type FormEvent, type PointerEvent } from 'react'
import gsap from 'gsap'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import { CitySkylineSection } from '@/components/landing/CitySkylineSection'
import { EscalatorHero, type DraggedDishState } from '@/components/landing/EscalatorHero'
import { GenieOrderSection } from '@/components/landing/GenieOrderSection'
import { setupDeliveryRide } from '@/components/landing/delivery-ride'
import { LandingCtaSection } from '@/components/landing/LandingCtaSection'
import { LandingHeader } from '@/components/landing/LandingHeader'
import { ReceiptSection } from '@/components/landing/ReceiptSection'
import { DeliveryRoad, Rider, ScooterTrackSection } from '@/components/landing/ScooterTrackSection'
import {
  CITIES_DATA,
  LOUD_DISHES,
  parseOrderText,
  type LoudDish,
} from '@/components/landing/landing-data'
import { useThemeStore } from '@/stores/theme-store'

import './LandingPage.css'

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin)

export function LandingPage() {
  const theme = useThemeStore((state) => state.theme)

  const [activeCityIndex, setActiveCityIndex] = useState(0)
  const [cravingText, setCravingText] = useState('')
  const [isWriting, setIsWriting] = useState(false)
  const [isDispatched, setIsDispatched] = useState(false)
  const [isDispatching, setIsDispatching] = useState(false)
  const [dispatchProgress, setDispatchProgress] = useState(0)
  const [deliveryStepLabel, setDeliveryStepLabel] = useState('Genie confirming order...')
  const [deliveryCountdown, setDeliveryCountdown] = useState('10:00')
  const [receiptPrinted, setReceiptPrinted] = useState(false)
  const [orderId, setOrderId] = useState(() => `ORD-#TWG${Math.floor(100 + Math.random() * 900)}`)
  const [timestamp, setTimestamp] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  )
  const [pickedDish, setPickedDish] = useState<string | null>(null)
  const [draggedDish, setDraggedDish] = useState<DraggedDishState | null>(null)
  const [toastMsg, setToastMsg] = useState<string | null>(null)

  const rootRef = useRef<HTMLDivElement | null>(null)
  const escalatorContainerRef = useRef<HTMLDivElement | null>(null)
  const dishRefs = useRef<(HTMLDivElement | null)[]>([])
  const beltStateRef = useRef({ phase: 0 })
  const beltTweenRef = useRef<gsap.core.Tween | null>(null)
  const updateBeltPositionsRef = useRef<(phase: number) => void>(() => {})
  const dragStateRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    moved: false,
    pointerId: -1,
  })

  const cityPinRef = useRef<HTMLElement | null>(null)
  const cityTrackRef = useRef<HTMLDivElement | null>(null)
  const cityCardRefs = useRef<(HTMLDivElement | null)[]>([])
  const cityProgressBarRef = useRef<HTMLDivElement | null>(null)
  const cityScrollHintRef = useRef<HTMLParagraphElement | null>(null)

  const scooterSectionRef = useRef<HTMLElement | null>(null)
  const routePathRef = useRef<SVGPathElement | null>(null)
  const scootyRef = useRef<SVGGElement | null>(null)
  const timerRingRef = useRef<SVGCircleElement | null>(null)
  const timerHandRef = useRef<SVGLineElement | null>(null)

  const riderRef = useRef<SVGSVGElement | null>(null)
  const receiptSectionRef = useRef<HTMLElement | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)

  const writingTimeoutRef = useRef<number | null>(null)
  const dispatchIntervalRef = useRef<number | null>(null)
  const toastTimeoutRef = useRef<number | null>(null)

  const activeCity = CITIES_DATA[activeCityIndex]?.name ?? CITIES_DATA[0].name
  const parsedItems = useMemo(() => parseOrderText(cravingText), [cravingText])
  const subtotal = useMemo(() => parsedItems.reduce((sum, i) => sum + i.total, 0), [parsedItems])
  const gst = Math.round(subtotal * 0.05)
  const total = subtotal + gst

  const showToast = (msg: string) => {
    setToastMsg(msg)
    if (toastTimeoutRef.current) window.clearTimeout(toastTimeoutRef.current)
    toastTimeoutRef.current = window.setTimeout(() => setToastMsg(null), 2400)
  }

  const triggerWriting = () => {
    setIsWriting(true)
    if (writingTimeoutRef.current) window.clearTimeout(writingTimeoutRef.current)
    writingTimeoutRef.current = window.setTimeout(() => setIsWriting(false), 700)
  }

  const handleCravingChange = (val: string) => {
    setCravingText(val)
    setIsDispatched(false)
    triggerWriting()
    setTimestamp(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
  }

  const handleSelectChip = (chip: string) => {
    setCravingText(chip)
    setIsDispatched(false)
    triggerWriting()
    setTimestamp(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
    inputRef.current?.focus()
  }

  const handleDispatchSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const rawText = cravingText.trim() || '2 Masala Dosa + Filter Coffee'
    setCravingText(rawText)
    setOrderId(`ORD-#TWG${Math.floor(100 + Math.random() * 900)}`)
    setTimestamp(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
    setIsDispatched(true)
    setIsDispatching(true)
    setDispatchProgress(0)

    if (dispatchIntervalRef.current) window.clearInterval(dispatchIntervalRef.current)

    let progress = 0
    dispatchIntervalRef.current = window.setInterval(() => {
      progress += 10
      const clamped = Math.min(100, progress)
      setDispatchProgress(clamped)

      const remainingSecs = Math.max(0, Math.round((1 - clamped / 100) * 600))
      const mins = String(Math.floor(remainingSecs / 60)).padStart(2, '0')
      const secs = String(remainingSecs % 60).padStart(2, '0')
      setDeliveryCountdown(clamped >= 100 ? 'On the way!' : `${mins}:${secs}`)

      if (clamped < 40) {
        setDeliveryStepLabel('Genie stamped & confirmed order...')
      } else if (clamped < 100) {
        setDeliveryStepLabel(`Scooty zooming from ${activeCity}...`)
      } else {
        if (dispatchIntervalRef.current) window.clearInterval(dispatchIntervalRef.current)
        setDeliveryStepLabel('Dispatched! Printing your receipt below...')
        setIsDispatching(false)
        receiptSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        window.setTimeout(() => setReceiptPrinted(true), 300)
      }
    }, 70)
  }

  const handleCopyReceipt = async () => {
    const lines = [
      `Twiggy Receipt (${orderId})`,
      `City: ${activeCity} | 10-Min Express`,
      `Time: ${timestamp} | UPI Instant Pay`,
      '--------------------------------',
      ...parsedItems.map((i) => `${i.qty}x ${i.name} - ₹${i.total}`),
      '--------------------------------',
      `Subtotal: ₹${subtotal}`,
      `GST (5%): ₹${gst}`,
      `Delivery: ₹0 (FREE)`,
      `TOTAL PAID: ₹${total}`,
    ].join('\n')

    try {
      await navigator.clipboard.writeText(lines)
      showToast('Receipt copied to clipboard!')
    } catch {
      showToast('Could not copy receipt.')
    }
  }

  const handleEditOrder = () => {
    document.getElementById('order-section')?.scrollIntoView({ behavior: 'smooth' })
    window.setTimeout(() => inputRef.current?.focus(), 450)
  }

  const handleBeltPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      moved: false,
      pointerId: e.pointerId,
    }
    beltTweenRef.current?.pause()
  }

  const handleBeltPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current
    if (!drag.active) return

    const dx = e.clientX - drag.lastX
    const totalMove = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY)
    if (totalMove > 6 && !drag.moved) {
      drag.moved = true
      e.currentTarget.setPointerCapture?.(e.pointerId)
    }
    drag.lastX = e.clientX

    const width = escalatorContainerRef.current?.clientWidth || 1000
    const nextPhase = (((beltStateRef.current.phase + dx / width) % 1) + 1) % 1
    beltStateRef.current.phase = nextPhase
    updateBeltPositionsRef.current(nextPhase)
  }

  const handleBeltPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current
    if (!drag.active) return
    drag.active = false
    if (e.currentTarget.hasPointerCapture?.(drag.pointerId)) {
      e.currentTarget.releasePointerCapture(drag.pointerId)
    }
    if (beltTweenRef.current) {
      const currentPhase = beltStateRef.current.phase
      beltTweenRef.current.kill()
      beltTweenRef.current = gsap.to(beltStateRef.current, {
        phase: currentPhase + 1,
        duration: 22,
        repeat: -1,
        ease: 'none',
        onUpdate: () => updateBeltPositionsRef.current(((beltStateRef.current.phase % 1) + 1) % 1),
      })
    }
  }

  const handlePickDish = (dishName: string, pulled = false) => {
    setPickedDish(dishName)
    setCravingText((prev) => {
      const trimmed = prev.trim()
      if (!trimmed) return `1 ${dishName}`
      if (trimmed.toLowerCase().includes(dishName.toLowerCase())) return trimmed
      return `${trimmed} + 1 ${dishName}`
    })
    setIsDispatched(false)
    triggerWriting()
    setTimestamp(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
    showToast(
      pulled
        ? `Pulled ${dishName} off the belt! Added to Genie's Notepad ✨`
        : `Added ${dishName} to Genie's Notepad ✨`,
    )
  }

  const handleDishPointerDown = (e: PointerEvent<HTMLDivElement>, dish: LoudDish) => {
    e.stopPropagation()
    if (e.button !== 0 && e.pointerType === 'mouse') return

    // Keyboard activation fallback
    if (e.clientX === 0 && e.clientY === 0) {
      handlePickDish(dish.name)
      return
    }

    const startX = e.clientX
    const startY = e.clientY
    let movedFar = false

    setDraggedDish({ dish, x: startX, y: startY, readyToDrop: false })

    const onMove = (ev: globalThis.PointerEvent) => {
      const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY)
      const ready = dist >= 36
      if (dist > 6) movedFar = true
      setDraggedDish({ dish, x: ev.clientX, y: ev.clientY, readyToDrop: ready })
    }

    const onUp = (ev: globalThis.PointerEvent) => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      setDraggedDish(null)

      const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY)
      if (!movedFar || dist < 6) {
        handlePickDish(dish.name, false)
      } else if (dist >= 36) {
        handlePickDish(dish.name, true)
      }
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }

  useEffect(() => {
    const mm = gsap.matchMedia()
    let rideObserver: ResizeObserver | undefined

    const ctx = gsap.context(() => {
      const updateBeltPositions = (phase: number) => {
        const container = escalatorContainerRef.current
        if (!container) return
        const rect = container.getBoundingClientRect()
        const W = rect.width || 1200
        const H = rect.height || 460

        dishRefs.current.forEach((el, idx) => {
          if (!el) return
          const t = (idx / LOUD_DISHES.length + phase) % 1
          const inv = 1 - t
          const x = inv * inv * (-0.05 * W) + 2 * inv * t * (0.47 * W) + t * t * (1.05 * W)
          const y = inv * inv * (0.82 * H) + 2 * inv * t * (0.78 * H) + t * t * (0.14 * H)
          const distFromCenter = Math.abs(t - 0.5) * 2
          const scale = 1.44 - 0.84 * Math.pow(distFromCenter, 1.3)
          const opacity = Math.max(0, Math.min(1, 1.18 - distFromCenter * 0.85))
          const zIndex = Math.round((1 - distFromCenter) * 30)

          el.style.transform = `translate3d(${x - 63}px, ${y - 68}px, 0) scale(${scale.toFixed(3)})`
          el.style.opacity = opacity.toFixed(3)
          el.style.zIndex = String(zIndex)
        })
      }

      const updateCitiesLayout = (progress: number) => {
        const track = cityTrackRef.current
        if (!track) return
        const vw = track.parentElement!.clientWidth
        const cardW = Math.min(vw * 0.94, 1100, track.clientHeight * 2.45)
        const startX = vw / 2 - cardW / 2
        const maxShift = (CITIES_DATA.length - 1) * cardW
        const currentX = startX - progress * maxShift

        track.style.transform = `translate3d(${currentX.toFixed(1)}px, 0, 0)`
        if (cityProgressBarRef.current) {
          cityProgressBarRef.current.style.width = `${(progress * 100).toFixed(1)}%`
        }

        let nextIdx = 0
        let minNormDist = Infinity

        cityCardRefs.current.forEach((card, idx) => {
          if (!card) return
          card.style.width = `${cardW}px`
          const cardCenterX = currentX + idx * cardW + cardW / 2
          const normDist = (cardCenterX - vw / 2) / Math.max(1, cardW)
          const absD = Math.abs(normDist)
          if (absD < minNormDist) {
            minNormDist = absD
            nextIdx = idx
          }

          const scale = Math.max(0.64, 1 - absD * 0.35)
          const translateY = Math.min(44, absD * absD * 22)
          const rotateZ = Math.max(-8, Math.min(8, normDist * 4.5))
          const opacity = Math.max(0.25, 1 - absD * 0.75)

          card.style.transform = `translate3d(0, ${translateY.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotate(${rotateZ.toFixed(2)}deg)`
          card.style.opacity = opacity.toFixed(3)
          card.style.zIndex = String(Math.round(20 - absD * 10))
        })

        setActiveCityIndex((prev) => (prev === nextIdx ? prev : nextIdx))
        if (cityScrollHintRef.current) {
          cityScrollHintRef.current.textContent =
            progress > 0.94
              ? 'All cities explored! Continuing vertically ↓'
              : 'Keep scrolling to explore all cities →'
        }
      }

      // 1. Diagonal Revolving Food Belt
      updateBeltPositionsRef.current = updateBeltPositions
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        beltTweenRef.current = gsap.to(beltStateRef.current, {
          phase: 1,
          duration: 22,
          repeat: -1,
          ease: 'none',
          onUpdate: () => updateBeltPositions(((beltStateRef.current.phase % 1) + 1) % 1),
        })
      })

      mm.add('(prefers-reduced-motion: reduce)', () => {
        beltStateRef.current.phase = 0.25
        updateBeltPositions(0.25)
      })

      // 2. Pinned Horizontal Cities ScrollTrigger
      if (cityPinRef.current) {
        updateCitiesLayout(0)
        ScrollTrigger.create({
          trigger: cityPinRef.current,
          start: 'top 64px',
          end: () => `+=${Math.round(window.innerHeight * 2.4)}`,
          pin: true,
          scrub: 0.6,
          invalidateOnRefresh: true,
          onUpdate: (self) => updateCitiesLayout(self.progress),
          onRefresh: (self) => updateCitiesLayout(self.progress),
        })
      }

      // 3. Scooter Roundabout + Stopwatch MotionPath Scrub
      if (scooterSectionRef.current && routePathRef.current && scootyRef.current) {
        const routePath = routePathRef.current
        const totalLen = routePath.getTotalLength()
        const ringCircumference = 2 * Math.PI * 76

        routePath.style.strokeDasharray = String(totalLen)
        routePath.style.strokeDashoffset = String(totalLen)

        const scooterTl = gsap.timeline({
          scrollTrigger: {
            trigger: scooterSectionRef.current,
            start: 'top 65%',
            end: 'bottom 75%',
            scrub: true,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const p = self.progress
              routePath.style.strokeDashoffset = (totalLen * (1 - p)).toFixed(2)
              const loopProg = Math.max(0, Math.min(1, (p - 0.18) / 0.6))
              if (timerRingRef.current) {
                timerRingRef.current.style.strokeDashoffset = (
                  ringCircumference *
                  (1 - loopProg)
                ).toFixed(2)
              }
              if (timerHandRef.current) {
                timerHandRef.current.setAttribute('transform', `rotate(${(loopProg * 360).toFixed(1)})`)
              }
            },
          },
        })

        scooterTl.to(scootyRef.current, {
          ease: 'none',
          motionPath: {
            path: routePath,
            align: routePath,
            alignOrigin: [36 / 110, 0.5],
            autoRotate: true,
          },
        })
      }

      if (rootRef.current && routePathRef.current && scootyRef.current && riderRef.current) {
        rideObserver = setupDeliveryRide(rootRef.current, routePathRef.current, scootyRef.current, riderRef.current)
      }

      // 5. Receipt Unroll Trigger on Scroll
      if (receiptSectionRef.current) {
        ScrollTrigger.create({
          trigger: receiptSectionRef.current,
          start: 'top 80%',
          once: true,
          onEnter: () => setReceiptPrinted(true),
        })
      }
    }, rootRef)

    return () => {
      rideObserver?.disconnect()
      ctx.revert()
      mm.revert()
      if (writingTimeoutRef.current) window.clearTimeout(writingTimeoutRef.current)
      if (dispatchIntervalRef.current) window.clearInterval(dispatchIntervalRef.current)
      if (toastTimeoutRef.current) window.clearTimeout(toastTimeoutRef.current)
    }
  }, [])

  return (
    <div
      ref={rootRef}
      className={`landing-root relative ${theme === 'dark' ? 'landing-theme-dark' : 'landing-theme-light'} min-h-screen overflow-x-hidden antialiased selection:bg-[var(--lp-accent)]/35 selection:text-[var(--lp-ink)]`}
    >
      <LandingHeader activeCity={activeCity} />

      <EscalatorHero
        containerRef={escalatorContainerRef}
        dishRefs={dishRefs}
        pickedDish={pickedDish}
        draggedDish={draggedDish}
        onPointerDown={handleBeltPointerDown}
        onPointerMove={handleBeltPointerMove}
        onPointerUp={handleBeltPointerUp}
        onDishPointerDown={handleDishPointerDown}
      />

      <CitySkylineSection
        pinSectionRef={cityPinRef}
        trackRef={cityTrackRef}
        cardRefs={cityCardRefs}
        progressBarRef={cityProgressBarRef}
        scrollHintRef={cityScrollHintRef}
        activeCityIndex={activeCityIndex}
      />

      <ScooterTrackSection
        sectionRef={scooterSectionRef}
        routePathRef={routePathRef}
        scootyRef={scootyRef}
        timerRingRef={timerRingRef}
        timerHandRef={timerHandRef}
      />

      <GenieOrderSection
        inputRef={inputRef}
        cravingText={cravingText}
        parsedItems={parsedItems}
        isWriting={isWriting}
        isDispatched={isDispatched}
        isDispatching={isDispatching}
        dispatchProgress={dispatchProgress}
        deliveryStepLabel={deliveryStepLabel}
        deliveryCountdown={deliveryCountdown}
        activeCity={activeCity}
        onCravingChange={handleCravingChange}
        onSelectChip={handleSelectChip}
        onSubmit={handleDispatchSubmit}
      />

      <ReceiptSection
        sectionRef={receiptSectionRef}
        isPrinted={receiptPrinted}
        isDispatched={isDispatched}
        orderId={orderId}
        activeCity={activeCity}
        timestamp={timestamp}
        items={parsedItems}
        subtotal={subtotal}
        gst={gst}
        total={total}
        onCopyReceipt={() => void handleCopyReceipt()}
        onEditOrder={handleEditOrder}
      />

      <LandingCtaSection />
      <DeliveryRoad />

      <svg
        ref={riderRef}
        aria-hidden="true"
        viewBox="-76 -76 152 152"
        className="lp-rider pointer-events-none absolute top-0 left-0 z-30 invisible drop-shadow-md"
      >
        <Rider />
      </svg>

      {/* Toast Notification */}
      <div
        role="status"
        className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-5 py-2.5 text-xs font-semibold text-[var(--lp-ink)] shadow-xl transition-opacity duration-300 sm:text-sm ${
          toastMsg ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        {toastMsg ?? ''}
      </div>
    </div>
  )
}
