import type { RefObject } from 'react'

interface ScooterTrackSectionProps {
  sectionRef: RefObject<HTMLElement | null>
  routePathRef: RefObject<SVGPathElement | null>
  scootyRef: RefObject<SVGGElement | null>
  timerRingRef: RefObject<SVGCircleElement | null>
  timerHandRef: RefObject<SVGLineElement | null>
}

const ROAD_PATH =
  'M 300 10 L 300 370 C 300 440, 465 440, 465 590 C 465 735, 135 735, 135 590 C 135 440, 300 440, 300 760 L 300 1165'

export function ScooterTrackSection({
  sectionRef,
  routePathRef,
  scootyRef,
  timerRingRef,
  timerHandRef,
}: ScooterTrackSectionProps) {
  return (
    <section
      ref={sectionRef}
      id="scooter-track-section"
      className="relative mx-auto w-full max-w-4xl px-4"
      style={{ height: '1180px' }}
    >
      <svg viewBox="0 0 600 1180" className="h-full w-full overflow-visible" preserveAspectRatio="xMidYMid meet">
        <defs>
          <filter id="lpSoftShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#09090B" floodOpacity="0.28" />
          </filter>
          <filter id="lpRoadShadow" x="-15%" y="-5%" width="130%" height="110%">
            <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#09090B" floodOpacity="0.28" />
          </filter>
        </defs>

        {/* Outer Concrete Curb / Shoulder Base */}
        <path
          d={ROAD_PATH}
          fill="none"
          stroke="var(--lp-road-curb)"
          strokeWidth="78"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#lpRoadShadow)"
        />

        {/* Dark Charcoal Asphalt Roadbed */}
        <path
          d={ROAD_PATH}
          fill="none"
          stroke="var(--lp-road-asphalt)"
          strokeWidth="64"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Subtle Inner Asphalt Texture */}
        <path
          d={ROAD_PATH}
          fill="none"
          stroke="var(--lp-road-groove)"
          strokeWidth="44"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Crisp Outer Shoulder Edge Lines */}
        <path
          d={ROAD_PATH}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="56"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.7"
        />
        <path
          d={ROAD_PATH}
          fill="none"
          stroke="var(--lp-road-asphalt)"
          strokeWidth="51"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Dashed Golden-Yellow Center Lane Divider */}
        <path
          d={ROAD_PATH}
          fill="none"
          stroke="#FACC15"
          strokeWidth="3.5"
          strokeDasharray="16 14"
          strokeLinecap="round"
          opacity="0.88"
        />

        {/* Subtle Directional Road Arrows */}
        <g fill="#FFFFFF" opacity="0.28">
          <polygon points="300,210 291,192 297,192 297,174 303,174 303,192 309,192" />
          <polygon points="465,610 456,592 462,592 462,574 468,574 468,592 474,592" />
          <polygon points="135,570 126,588 132,588 132,606 138,606 138,588 144,588" />
          <polygon points="300,980 291,962 297,962 297,944 303,944 303,962 309,962" />
        </g>

        {/* Active Highlighted Express Trail */}
        <path
          ref={routePathRef}
          id="delivery-route-active"
          d={ROAD_PATH}
          fill="none"
          stroke="var(--lp-sky)"
          strokeWidth="4.5"
          strokeLinecap="round"
          opacity="0.9"
        />

        {/* Centerpiece: 10min Stopwatch Graphic inside the Roundabout Island */}
        <g transform="translate(300, 590)">
          <circle cx="0" cy="0" r="112" fill="var(--lp-island-bg)" stroke="var(--lp-border)" strokeWidth="4" strokeDasharray="10 6" />
          <circle
            cx="0"
            cy="0"
            r="98"
            fill="var(--lp-island-inner)"
            stroke="var(--lp-primary)"
            strokeWidth="2.5"
            filter="url(#lpSoftShadow)"
          />
          <rect x="-12" y="-116" width="24" height="12" rx="4" fill="var(--lp-primary)" />
          <rect x="-5" y="-106" width="10" height="10" fill="var(--lp-primary)" />
          <rect
            x="64"
            y="-78"
            width="14"
            height="10"
            rx="3"
            transform="rotate(42 64 -78)"
            fill="var(--lp-accent)"
            stroke="var(--lp-border)"
            strokeWidth="2"
          />

          <circle cx="0" cy="0" r="76" fill="var(--lp-bg)" stroke="var(--lp-border-soft)" strokeWidth="12" />
          <circle
            ref={timerRingRef}
            cx="0"
            cy="0"
            r="76"
            fill="none"
            stroke="var(--lp-accent)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray="477.5"
            strokeDashoffset="477.5"
            transform="rotate(-90)"
          />
          <line
            ref={timerHandRef}
            x1="0"
            y1="0"
            x2="0"
            y2="-46"
            stroke="var(--lp-ink)"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle cx="0" cy="0" r="7" fill="var(--lp-primary)" stroke="var(--lp-ink)" strokeWidth="2" />

          <text
            x="0"
            y="34"
            textAnchor="middle"
            fontFamily="var(--lp-font-display)"
            fontWeight="700"
            fontSize="31"
            fill="var(--lp-ink)"
          >
            10min
          </text>
          <text
            x="0"
            y="52"
            textAnchor="middle"
            fontFamily="Inter, sans-serif"
            fontWeight="800"
            fontSize="11"
            fill="var(--lp-sky)"
            letterSpacing="1"
          >
            EXPRESS LOOP
          </text>
        </g>

        {/* Top-Down Delivery Scooter ("Scooty") SVG Group */}
        <g ref={scootyRef} transform="translate(300, 10)" filter="url(#lpSoftShadow)">
          <polygon points="34,-8 74,-24 74,24 34,8" fill="#FDE68A" opacity="0.5" />
          <rect x="24" y="-5" width="16" height="10" rx="5" fill="#1B2240" />
          <rect x="-36" y="-6" width="16" height="12" rx="5" fill="#1B2240" />
          <path
            d="M -28 -14 C -10 -18, 18 -16, 30 -8 C 34 -4, 34 4, 30 8 C 18 16, -10 18, -28 14 C -34 10, -34 -10, -28 -14 Z"
            fill="#38BDF8"
            stroke="#1B2240"
            strokeWidth="2.5"
          />
          <rect x="-32" y="-12" width="18" height="24" rx="4" fill="#16543F" stroke="#1B2240" strokeWidth="2.2" />
          <text
            x="-23"
            y="3"
            textAnchor="middle"
            fontSize="7"
            fontWeight="800"
            fill="#FFFFFF"
            transform="rotate(-90 -23 0)"
          >
            TWG
          </text>
          <line x1="16" y1="-22" x2="16" y2="22" stroke="#1B2240" strokeWidth="4" strokeLinecap="round" />
          <circle cx="16" cy="-22" r="3" fill="#F59E0B" />
          <circle cx="16" cy="22" r="3" fill="#F59E0B" />
          <path d="M -2 -14 C 6 -18, 12 -18, 16 -16" stroke="#6D28D9" strokeWidth="6" strokeLinecap="round" fill="none" />
          <path d="M -2 14 C 6 18, 12 18, 16 16" stroke="#6D28D9" strokeWidth="6" strokeLinecap="round" fill="none" />
          <ellipse cx="-4" cy="0" rx="11" ry="15" fill="#7C3AED" stroke="#1B2240" strokeWidth="2.2" />
          <circle cx="1" cy="0" r="10.5" fill="#F59E0B" stroke="#1B2240" strokeWidth="2.5" />
          <path d="M 7 -7 C 12 -4, 12 4, 7 7" fill="none" stroke="#1B2240" strokeWidth="3" strokeLinecap="round" />
        </g>
      </svg>
    </section>
  )
}
