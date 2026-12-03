import { createFileRoute, Link } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import { validateSaveSearchParams } from './-search-params'

export const Route = createFileRoute('/save')({
  component: SaveCapturePage,
  validateSearch: validateSaveSearchParams,
})

function SaveCapturePage() {
  return (
    <div className="flex flex-col w-full min-h-dvh">
      <header className="flex items-center p-4 gap-8 border-b-border border-b bg-sidebar">
        <Link
          to="/"
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors border-border border rounded-md px-3 py-2 hover:bg-accent"
        >
          <ChevronLeft className="size-4" />
          <span>Ir para os Links</span>
        </Link>
        <span className="text-xl font-bold">SEVD</span>
        <p>Salvar links</p>
      </header>
      <main className="flex-1 overflow-y-auto p-4">
        <p>Conteúdo da página de salvamento de links</p>
      </main>
    </div>
  )
}
