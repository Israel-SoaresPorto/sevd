import { useEffect, useMemo, useState } from 'react'
import { extractShareTarget, isValidHttpUrl } from '@sevd/core'
import { AlertTriangle, CheckCircle2, ExternalLink, X } from 'lucide-react'
import type { SaveSearchParams } from '@/routes/-search-params'
import { Button } from '@/shared/components/ui/button'
import { CaptureForm } from './capture-form'
import type { CaptureFormDeps, CaptureSavedResult } from '../types'

export const BOOKMARKLET_AUTO_CLOSE_MS = 1200

export interface ExternalCaptureViewProps {
  search: SaveSearchParams
  onOpenDashboard: () => void
  onCloseWindow: () => void
  deps?: Partial<CaptureFormDeps>
  autoCloseDelayMs?: number
}

interface SavedState {
  forUrl: string
  result: CaptureSavedResult
}

export function ExternalCaptureView({
  search,
  onOpenDashboard,
  onCloseWindow,
  deps,
  autoCloseDelayMs = BOOKMARKLET_AUTO_CLOSE_MS,
}: ExternalCaptureViewProps) {
  const [savedState, setSavedState] = useState<SavedState | null>(null)

  const extracted = useMemo(
    () =>
      extractShareTarget({
        url: search.url,
        title: search.title,
        text: search.text,
      }),
    [search.url, search.title, search.text],
  )

  const faviconUrl = useMemo(() => {
    const rawIcon = search.icon?.trim()
    return rawIcon && isValidHttpUrl(rawIcon) ? rawIcon : undefined
  }, [search.icon])

  const savedResult =
    savedState && extracted && savedState.forUrl === extracted.url
      ? savedState.result
      : null

  const isBookmarklet = search.source === 'bookmarklet'

  useEffect(() => {
    if (!savedResult || !isBookmarklet) {
      return
    }

    const timer = setTimeout(() => {
      onCloseWindow()
    }, autoCloseDelayMs)

    return () => {
      clearTimeout(timer)
    }
  }, [savedResult, isBookmarklet, autoCloseDelayMs, onCloseWindow])

  if (!extracted) {
    return (
      <section
        role="alert"
        className="flex flex-col items-center gap-4 py-4 text-center"
      >
        <div className="flex size-12 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
          <AlertTriangle aria-hidden="true" className="size-6" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-lg font-semibold text-foreground">
            Nenhum link válido encontrado
          </h1>
          <p className="text-sm text-muted-foreground">
            Apenas URLs começando com <code>http://</code> ou{' '}
            <code>https://</code> podem ser salvas. Compartilhe uma página
            válida ou adicione o link diretamente no Dashboard.
          </p>
        </div>
        <Button
          type="button"
          onClick={onOpenDashboard}
          className="min-h-11 w-full px-4 sm:w-auto"
        >
          <ExternalLink aria-hidden="true" className="size-4" />
          <span>Abrir meus links</span>
        </Button>
      </section>
    )
  }

  if (savedResult) {
    return (
      <section
        aria-live="polite"
        className="flex flex-col items-center gap-4 py-4 text-center"
      >
        <div className="flex size-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 aria-hidden="true" className="size-6" />
        </div>
        <div className="w-full space-y-1">
          <h1 className="text-lg font-semibold text-foreground">
            {savedResult.isUpdated ? 'Link atualizado!' : 'Link salvo!'}
          </h1>
          <p className="truncate text-sm font-medium text-foreground">
            {savedResult.bookmark.title}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {savedResult.bookmark.domain}
          </p>
          {isBookmarklet && (
            <p className="pt-1 text-xs text-muted-foreground">
              Fechando janela automaticamente...
            </p>
          )}
        </div>

        {isBookmarklet ? (
          <Button
            type="button"
            variant="outline"
            onClick={onCloseWindow}
            className="min-h-11 w-full px-4 sm:w-auto"
          >
            <X aria-hidden="true" className="size-4" />
            <span>Fechar janela</span>
          </Button>
        ) : (
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Button
              type="button"
              onClick={onOpenDashboard}
              className="min-h-11 px-4"
            >
              <ExternalLink aria-hidden="true" className="size-4" />
              <span>Abrir meus links</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onCloseWindow}
              className="min-h-11 px-4"
            >
              <X aria-hidden="true" className="size-4" />
              <span>Fechar</span>
            </Button>
          </div>
        )}
      </section>
    )
  }

  return (
    <CaptureForm
      key={extracted.url}
      mode="external"
      initialValues={{
        url: extracted.url,
        title: extracted.title,
        note: extracted.note,
        faviconUrl,
      }}
      onSaved={(result) =>
        setSavedState({
          forUrl: extracted.url,
          result,
        })
      }
      deps={deps}
    />
  )
}

export default ExternalCaptureView
