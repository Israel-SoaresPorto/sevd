import { cn } from '@/lib/utils'
import { Badge } from './ui/badge'

interface IconCategoryProps {
  name: string
  className?: string
}

export default function TagBadge({ name, className }: IconCategoryProps) {
  return (
    <Badge
      variant="secondary"
      className={cn('rounded-sm p-2 text-xs font-medium', className)}
    >
      {'#' + name}
    </Badge>
  )
}
