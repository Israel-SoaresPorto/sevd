import { useNavigate } from '@tanstack/react-router'
import { Compass, Home } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'

export interface NotFoundViewProps {
  onGoHome: () => void
}

export function NotFoundView({ onGoHome }: NotFoundViewProps) {
  return (
    <main className="flex min-h-[60dvh] w-full items-center justify-center p-4">
      <section className="flex max-w-md flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-border px-6 py-12 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Compass aria-hidden="true" className="size-6" />
        </div>
        <div className="space-y-1">
          <h1 className="text-lg font-semibold text-foreground">
            Página não encontrada
          </h1>
          <p className="text-sm text-muted-foreground">
            O endereço acessado não existe ou foi movido. Volte para o Dashboard
            para acessar seus links salvos.
          </p>
        </div>
        <Button
          type="button"
          onClick={onGoHome}
          className="min-h-11 gap-2 px-4"
        >
          <Home aria-hidden="true" className="size-4" />
          <span>Voltar para o Dashboard</span>
        </Button>
      </section>
    </main>
  )
}

export function NotFoundFallback() {
  const navigate = useNavigate()

  return (
    <NotFoundView
      onGoHome={() => {
        void navigate({ to: '/' })
      }}
    />
  )
}
