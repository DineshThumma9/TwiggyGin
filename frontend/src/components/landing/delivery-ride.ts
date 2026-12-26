import { flushSync } from 'react-dom'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import { navigate } from '@/lib/navigation'

// Keep turns aligned with the gaps between sections, even after the receipt grows.
export function setupDeliveryRide(
  root: HTMLElement,
  road: SVGPathElement,
  roadRider: SVGGElement,
  rider: SVGSVGElement,
) {
  const order = root.querySelector<HTMLElement>('#order-section')!
  const receipt = root.querySelector<HTMLElement>('#inline-receipt-section')!
  const signup = root.querySelector<HTMLElement>('[data-signup]')!

  const extension = root.querySelector<SVGPathElement>('#lp-delivery-road')!
  const ahead = root.querySelector<SVGUseElement>('#lp-road-ahead')!
  const trail = root.querySelector<SVGUseElement>('#lp-road-trail')!

  function measure() {
    const bounds = root.getBoundingClientRect()
    const endpoint = road.getPointAtLength(road.getTotalLength()).matrixTransform(road.getScreenCTM()!)
    const x = endpoint.x - bounds.left
    const y = endpoint.y - bounds.top
    // Trim the starting cap flush with the straight lane at the end of the loop.
    extension.ownerSVGElement!.style.clipPath = `inset(${y}px 0 0)`
    const size = rider.clientWidth
    const gutter = order.getBoundingClientRect().left - bounds.left + size * 0.31
    const orderTop = order.getBoundingClientRect().top - bounds.top
    const receiptTop = receipt.getBoundingClientRect().top - bounds.top
    const receiptX = Math.max(size * 0.31, x - 200 - size * 0.34)
    const button = signup.getBoundingClientRect()
    const finishX = button.left - bounds.left - size * 0.46
    const finishY = button.top - bounds.top + button.height / 2
    const approachX = Math.max(size * 0.3, x - 384 - size * 0.32)
    const radius = Math.min(46, finishX - approachX - 6)
    const turnY = receipt.getBoundingClientRect().bottom - bounds.top
    const end = Math.min(root.offsetHeight - window.innerHeight, finishY - window.innerHeight * 0.78)
    const start = orderTop - window.innerHeight * 0.75
    const atReceipt = Math.min(end - 320, receiptTop - window.innerHeight * 0.56)
    const atCard = Math.min(end - 200, turnY - window.innerHeight * 0.62)
    const pastTurn = orderTop - window.innerHeight * 0.42
    const segments = [
      [start, pastTurn,
        `V${orderTop + 24} Q${x} ${orderTop + 80} ${x - 56} ${orderTop + 80}
         H${gutter + 48} Q${gutter} ${orderTop + 80} ${gutter} ${orderTop + 128}`],
      [pastTurn, atReceipt, `V${receiptTop - 36}`],
      [atReceipt, atCard,
        `C${gutter} ${receiptTop + 52} ${receiptX} ${receiptTop} ${receiptX} ${receiptTop + 110}
         V${turnY - 64} C${receiptX} ${turnY} ${approachX} ${turnY} ${approachX} ${turnY + 64}`],
      [atCard, end,
        `V${finishY - radius} Q${approachX} ${finishY} ${approachX + radius} ${finishY} H${finishX}`],
    ] as const

    // Measure cumulative distances on the very same curve that paints the road.
    let d = `M${x} ${y}`
    let length = 0
    const sections = segments.map(([from, to, commands]) => {
      const offset = length
      d += commands
      extension.setAttribute('d', d)
      length = extension.getTotalLength()
      return { from, to, offset, distance: length - offset }
    })
    return { sections, length, preview: size * 1.4 }
  }

  let route = measure()
  function render(scroll: number) {
    const { sections, length, preview } = route
    const riding = scroll >= sections[0].from
    roadRider.style.visibility = riding ? 'hidden' : 'visible'
    rider.style.visibility = riding ? 'visible' : 'hidden'
    const segment = sections.find(({ to }) => scroll <= to) ?? sections[sections.length - 1]
    const progress = Math.max(0, Math.min(1, (scroll - segment.from) / (segment.to - segment.from)))
    const distance = segment.offset + progress * segment.distance
    ahead.style.strokeDasharray = `${distance + preview} ${length + 1}`
    trail.style.strokeDasharray = `${distance} ${length + 1}`
    if (!riding) return

    const { x, y } = extension.getPointAtLength(distance)
    const before = extension.getPointAtLength(distance - 1)
    const after = extension.getPointAtLength(distance + 1)
    const angle = Math.atan2(after.y - before.y, after.x - before.x)
    rider.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) rotate(${angle}rad)`
  }

  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onRefresh: self => {
      route = measure()
      render(self.scroll())
    },
    onUpdate: self => render(self.scroll()),
  })
  const observer = new ResizeObserver(() => ScrollTrigger.refresh())
  observer.observe(receipt)
  observer.observe(order)
  return observer
}

export function rideToAuth(destination: '/login' | '/signup') {
  const rider = document.querySelector<SVGSVGElement>('.landing-root .lp-rider')
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const bounds = rider?.getBoundingClientRect()
  const copy = rider && bounds && !reduced ? rider.cloneNode(true) as SVGSVGElement : null
  if (copy && bounds) {
    Object.assign(copy.style, {
      position: 'fixed', left: bounds.left + 'px', top: bounds.top + 'px',
      transform: 'none', visibility: 'visible', zIndex: '100',
    })
    document.body.append(copy)
  }

  flushSync(() => navigate(destination))
  window.scrollTo({ top: 0, behavior: 'instant' })
  if (!copy) return
  document.getElementById('root')?.animate(
    [{ opacity: 0, transform: 'translateX(5%)' }, { opacity: 1, transform: 'none' }],
    { duration: 450, easing: 'ease-out' },
  )
  const ride = copy.animate([
    { transform: 'translateX(0)', opacity: 1 },
    { transform: 'translateX(32vw)', opacity: 1, offset: 0.65 },
    { transform: 'translateX(65vw)', opacity: 0 },
  ], { duration: 720, easing: 'ease-in' })
  ride.onfinish = ride.oncancel = () => copy.remove()
}
