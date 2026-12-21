import type { VegType } from '@/api/schemas/common'

import { VegMark } from './VegMark'

export function VegTypeMark({ vegType }: { vegType: VegType }) {
  if (vegType === 'veg') return <VegMark />
  const egg = vegType === 'egg'
  return (
    <span
      className={`inline-flex size-3.5 shrink-0 items-center justify-center rounded-[4px] ${
        egg ? 'bg-amber/25' : 'bg-destructive/20'
      }`}
      aria-label={egg ? 'Contains egg' : 'Non-vegetarian'}
    >
      <span className={`size-1.5 rounded-full ${egg ? 'bg-amber' : 'bg-destructive'}`} />
    </span>
  )
}
