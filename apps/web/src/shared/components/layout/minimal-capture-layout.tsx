import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface MinimalCaptureLayoutProps {
  children: ReactNode
  showBackLink?: boolean
  className?: string
}

export function MinimalCaptureLayout({
  children,
  showBackLink = true,
  className,
}: MinimalCaptureLayoutProps) {
  return (
    <div className="flex min-h-dvh w-full flex-col bg-background text-foreground">
      <header className="flex items-center justify-between gap-4 border-b border-border bg-sidebar px-4 py-3">
        <div className="flex items-center gap-3">
          {showBackLink && (
            <Link
              to="/"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <ChevronLeft aria-hidden="true" className="size-4 shrink-0" />
              <span>Meus links</span>
            </Link>
          )}
          <span className="text-lg font-bold tracking-tight">SEVD</span>
        </div>
        <span className="text-sm text-muted-foreground">Salvar link</span>
      </header>

      <main className="flex flex-1 items-start justify-center overflow-y-auto p-4 sm:items-center">
        <div
          className={cn(
            'w-full max-w-3xl rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs sm:p-5',
            className,
          )}
        >
          {children}
        </div>
      </main>
    </div>
  )
}

export default MinimalCaptureLayout
