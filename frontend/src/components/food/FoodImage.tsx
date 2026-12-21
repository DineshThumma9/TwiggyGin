import { useState } from 'react'
import { UtensilsCrossed } from 'lucide-react'

import { resolveDishImage } from '@/lib/dish-images'
import { cn } from '@/lib/utils'

export function FoodImage({
  dish,
  cuisine,
  className,
  iconClassName,
}: {
  dish: { id: string; name: string }
  cuisine?: string | null
  className?: string
  iconClassName?: string
}) {
  const [failed, setFailed] = useState(false)
  const src = failed ? null : resolveDishImage(dish, cuisine)

  if (!src) {
    return (
      <div
        className={cn(
          'flex items-center justify-center bg-mist text-pine/60',
          className,
        )}
        aria-label={dish.name}
      >
        <UtensilsCrossed className={cn('size-7', iconClassName)} strokeWidth={1.6} />
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={dish.name}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  )
}
