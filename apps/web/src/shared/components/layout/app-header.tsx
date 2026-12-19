import { Menu } from 'lucide-react'
import { Button } from '../ui/button'
import { useSidebar } from '../ui/sidebar'
import { cn } from '@/lib/utils'

interface AppHeaderProps {
  children?: React.ReactNode
  className?: string
}

export default function AppHeader({ children, className }: AppHeaderProps) {
  const { toggleSidebar } = useSidebar()

  return (
    <header
      className={cn(
        'flex items-center justify-between p-4 gap-4 border-b-border border-b',
        className,
      )}
    >
      <Button
        aria-label="Abrir menu lateral"
        variant="ghost"
        size="icon"
        className="md:hidden size-11"
        onClick={toggleSidebar}
      >
        <Menu className="size-4" aria-hidden="true" />
      </Button>
      {children}
    </header>
  )
}
