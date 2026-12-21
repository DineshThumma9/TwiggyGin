import { Clock, Plus, Star } from 'lucide-react'

import type { Dish } from '@/api/schemas/catalog'
import { formatRupees, restaurantById } from '@/data/demo-catalog'
import { cn } from '@/lib/utils'

import { FoodImage } from './FoodImage'
import { VegTypeMark } from './VegTypeMark'

export function QuickDishCard({
  dish,
  onAdd,
  delay = 0,
  className,
}: {
  dish: Dish
  onAdd: () => void
  delay?: number
  className?: string
}) {
  const restaurant = restaurantById.get(dish.restaurant_id)

  return (
    <article
      className={cn(
        'rise-in group flex flex-col rounded-[22px] bg-card p-2.5 shadow-soft transition duration-200 hover:-translate-y-0.5 hover:shadow-card',
        className,
      )}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="relative h-28 overflow-hidden rounded-[16px] bg-mist">
        <FoodImage
          dish={dish}
          cuisine={restaurant?.cuisine}
          className="size-full object-cover transition duration-300 group-hover:scale-[1.04]"
        />
      </div>
      <div className="flex flex-1 flex-col px-1 pt-2.5 pb-0.5">
        <div className="flex items-start gap-1.5">
          <span className="mt-0.5">
            <VegTypeMark vegType={dish.veg_type} />
          </span>
          <h3 className="line-clamp-2 font-display text-[14.5px] leading-snug font-bold tracking-[-0.015em] text-ink">
            {dish.name}
          </h3>
        </div>
        <p className="mt-0.5 truncate text-[11px] text-ink-soft">{restaurant?.name}</p>
        <div className="mt-1.5 flex items-center gap-2.5 text-[10.5px] text-ink-soft">
          <span className="inline-flex items-center gap-1 font-semibold text-ink">
            <Star size={10} className="fill-amber text-amber" />
            {dish.rating.toFixed(1)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock size={10} className="text-pine" />
            {dish.eta_mins ?? 28} min
          </span>
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2.5">
          <span className="font-display text-[16px] leading-none font-bold tracking-[-0.02em] text-ink tabular-nums">
            {formatRupees(dish.price)}
          </span>
          <button
            type="button"
            onClick={onAdd}
            aria-label={`Add ${dish.name} to cart`}
            className="inline-flex h-8 items-center gap-1 rounded-full bg-mist px-3 text-[11px] font-semibold text-pine transition hover:bg-pine hover:text-paper"
          >
            <Plus size={12} strokeWidth={2.5} />
            Add
          </button>
        </div>
      </div>
    </article>
  )
}
