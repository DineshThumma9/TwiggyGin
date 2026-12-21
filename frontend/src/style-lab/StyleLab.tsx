import { useEffect, useState } from 'react'

import { BerryShell } from './BerryShell'
import { CalmShell } from './CalmShell'
import { CoastalShell } from './CoastalShell'
import { MidnightShell } from './MidnightShell'
import './style-lab.css'

const directions = [
  {
    id: 'calm',
    label: 'Calm precision',
    swatch: '#16543f',
    dots: ['#16543f', '#f5f5f2', '#d5e4dd'],
    note: 'Swiss ops console · Instrument Sans + IBM Plex Mono',
  },
  {
    id: 'coastal',
    label: 'Coastal air',
    swatch: '#619dc6',
    dots: ['#619dc6', '#f4baa3', '#f4f0e2'],
    note: 'Color Hunt #619DC6 · Bricolage Grotesque + Figtree',
  },
  {
    id: 'berry',
    label: 'Berry press',
    swatch: '#713b4b',
    dots: ['#713b4b', '#ddaead', '#f7eee5'],
    note: 'Color Hunt #713B4B · Fraunces + DM Sans',
  },
  {
    id: 'midnight',
    label: 'Midnight craving',
    swatch: '#ff7a3d',
    dots: ['#ff7a3d', '#f5c26b', '#100d0b'],
    note: 'Warm midnight · Instrument Serif + Manrope',
  },
] as const

type DirectionId = (typeof directions)[number]['id']

function isDirectionId(value: string | null): value is DirectionId {
  return directions.some((direction) => direction.id === value)
}

function readDirectionFromUrl(): DirectionId {
  const value = new URLSearchParams(window.location.search).get('style')
  return isDirectionId(value) ? value : 'calm'
}

export default function StyleLab() {
  const [direction, setDirection] = useState<DirectionId>(readDirectionFromUrl)

  useEffect(() => {
    const url = new URL(window.location.href)
    url.searchParams.set('style', direction)
    window.history.replaceState(null, '', url)
  }, [direction])

  const current = directions.find((item) => item.id === direction) ?? directions[0]

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#0b0b0b] text-white">
      <div className="flex shrink-0 flex-col gap-3 border-b border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
          <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-white">
            <span className="size-2 rounded-full bg-[#ff7a3d]" />
            Style lab
          </span>
          <span className="text-white/30">/</span>
          <span className="text-white/60">
            Homepage + order chat + component kit — pick one or mix elements.
          </span>
          <span className="hidden text-white/35 xl:inline">{current.note}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {directions.map((item) => {
            const active = item.id === direction
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setDirection(item.id)}
                aria-pressed={active}
                title={item.note}
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-white text-[#111111]'
                    : 'bg-white/[0.06] text-white/70 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-0.5">
                  {item.dots.map((dot) => (
                    <span
                      key={dot}
                      className="size-2 rounded-full ring-1 ring-black/10"
                      style={{ backgroundColor: dot }}
                    />
                  ))}
                </span>
                {item.label}
              </button>
            )
          })}
        </div>
      </div>

      <div
        className="min-h-0 flex-1 overflow-y-auto"
        aria-label={`Style sample: ${current.label}`}
      >
        {direction === 'calm' && <CalmShell />}
        {direction === 'coastal' && <CoastalShell />}
        {direction === 'berry' && <BerryShell />}
        {direction === 'midnight' && <MidnightShell />}
      </div>
    </div>
  )
}
