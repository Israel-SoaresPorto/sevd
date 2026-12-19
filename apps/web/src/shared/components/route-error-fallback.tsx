import { useRouter } from '@tanstack/react-router'
import type { ErrorComponentProps } from '@tanstack/react-router'
import { AlertTriangle, Database, Home, RefreshCw, RotateCcw } from 'lucide-react'
import { classifyAppError } from '@/lib/storage-error'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'

export interface RouteErrorViewProps {
  error: unknown
  onRetry?: () => void
  onReload?: () => void
  onGoHome?: () => void
}

export function RouteErrorView({
  error,
  onRetry,
  onReload,
  onGoHome,
}: RouteErrorViewProps) {
  const classified = classifyAppError(error)
  const isStorageError = classified.kind !== 'unexpected'

  return (
    <div
      role="alert"
      className="flex min-h-[60dvh] w-full items-center justify-center p-4"
    >
      <Card className="w-full max-w-lg">
        <CardHeader className="gap-3">
          <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            {isStorageError ? (
              <Database aria-hidden="true" className="size-6" />
            ) : (
              <AlertTriangle aria-hidden="true" className="size-6" />
            )}
          </div>
          <div className="space-y-1">
            <CardTitle className="text-lg">{classified.title}</CardTitle>
            <CardDescription>{classified.description}</CardDescription>
          </div>
        </CardHeader>

        <CardContent className="gap-4">
          {classified.hints.length > 0 && (
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
              {classified.hints.map((hint) => (
                <li key={hint}>{hint}</li>
              ))}
            </ul>
          )}
        </CardContent>

        <CardFooter className="flex-wrap gap-2">
          {onRetry && (
            <Button
              type="button"
              onClick={onRetry}
              className="min-h-11 gap-2 px-4"
            >
              <RotateCcw aria-hidden="true" className="size-4" />
              <span>Tentar novamente</span>
            </Button>
          )}

          {onReload && (
            <Button
              type="button"
              variant="outline"
              onClick={onReload}
              className="min-h-11 gap-2 px-4"
            >
              <RefreshCw aria-hidden="true" className="size-4" />
              <span>Recarregar página</span>
            </Button>
          )}

          {onGoHome && (
            <Button
              type="button"
              variant="ghost"
              onClick={onGoHome}
              className="min-h-11 gap-2 px-4"
            >
              <Home aria-hidden="true" className="size-4" />
              <span>Ir para o início</span>
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  )
}

export function RouteErrorFallback({ error, reset }: ErrorComponentProps) {
  const router = useRouter()

  return (
    <RouteErrorView
      error={error}
      onRetry={() => {
        reset()
        void router.invalidate()
      }}
      onReload={() => {
        window.location.reload()
      }}
      onGoHome={() => {
        void router.navigate({ to: '/' })
      }}
    />
  )
}
