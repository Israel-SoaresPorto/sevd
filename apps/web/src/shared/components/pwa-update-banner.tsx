import { RefreshCw, X } from 'lucide-react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from '@/shared/components/ui/button'

export function PwaUpdateBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  if (!needRefresh) {
    return null
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl border bg-popover px-4 py-3 text-popover-foreground shadow-lg sm:right-4 sm:left-auto sm:mx-0"
    >
      <div className="flex min-w-0 items-center gap-2 text-sm font-medium">
        <RefreshCw className="size-4 shrink-0" aria-hidden="true" />
        <span>Atualização disponível</span>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <Button
          type="button"
          size="sm"
          className="min-h-11 px-3"
          onClick={() => {
            void updateServiceWorker(true)
          }}
        >
          Recarregar
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label="Dispensar aviso de atualização"
          onClick={() => setNeedRefresh(false)}
        >
          <X className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}