import { Clock, Plus, Star } from 'lucide-react'

import type { CatalogDish } from '@/api/schemas/catalog'
import { cn, formatRupees } from '@/lib/utils'

import { FoodImage } from './FoodImage'
import { VegTypeMark } from './VegTypeMark'

export function QuickDishCard({
  dish,
  onAdd,
  className,
}: {
  dish: CatalogDish
  onAdd: () => void
  delay?: number
  className?: string
}) {
  return (
    <article
      className={cn(
        'flex flex-col overflow-hidden rounded-xl border border-line bg-card transition-colors hover:border-line',
        className,
      )}
    >
      <div className="relative h-28 overflow-hidden bg-paper">
        <FoodImage
          dish={dish}
          cuisine={dish.restaurant_cuisine}
          className="size-full object-cover"
        />
      </div>
      <div className="flex flex-1 flex-col p-3">
        <div className="flex items-start gap-1.5">
          <span className="mt-0.5 shrink-0">
            <VegTypeMark vegType={dish.veg_type} />
          </span>
          <h3 className="line-clamp-2 text-sm leading-snug font-medium text-ink">
            {dish.name}
          </h3>
        </div>
        <p className="mt-0.5 truncate text-xs text-ink-soft">{dish.restaurant_name}</p>
        <div className="mt-1.5 flex items-center gap-2.5 text-[11px] text-ink-soft tabular-nums">
          <span className="inline-flex items-center gap-1 text-ink">
            <Star size={11} className="fill-amber text-amber" />
            {dish.rating.toFixed(1)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock size={11} />
            {dish.eta_mins ?? 28} min
          </span>
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="text-sm font-medium text-ink tabular-nums">
            {formatRupees(dish.price)}
          </span>
          <button
            type="button"
            onClick={onAdd}
            aria-label={`Add ${dish.name} to cart`}
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-mist px-2.5 text-xs font-medium text-pine transition-colors hover:bg-pine hover:text-paper"
          >
            <Plus size={13} />
            Add
          </button>
        </div>
      </div>
    </article>
  )
}
