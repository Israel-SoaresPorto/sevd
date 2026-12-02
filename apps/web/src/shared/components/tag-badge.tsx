import { cn } from '@/lib/utils'
import { Badge } from './ui/badge'

interface TagBadgeProps {
  name: string
  className?: string
}

export default function TagBadge({ name, className }: TagBadgeProps) {
  return (
    <Badge
      variant="secondary"
      className={cn('rounded-sm p-2 text-xs font-medium', className)}
    >
      {'#' + name}
    </Badge>
  )
}
