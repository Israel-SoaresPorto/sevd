import { cn } from '@/lib/utils'

interface CountProps {
  value: number
  max: number
}

export default function Count({ value, max }: CountProps) {
  const isLimitReached = value >= max

  return (
    <span
      aria-live="polite"
      className={cn(
        'ml-auto shrink-0 text-xs tabular-nums text-muted-foreground',
        isLimitReached && 'font-medium text-amber-600 dark:text-amber-400',
      )}
    >
      {value}/{max}
    </span>
  )
}
