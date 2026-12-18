import { useCallback, useMemo, useState } from 'react'
import { Bookmark, Check, Copy, GripVertical } from 'lucide-react'
import { generateBookmarkletUrl } from '@/lib/bookmarklet'
import { copyTextToClipboard } from '@/lib/clipboard'
import { Button } from '@/shared/components/ui/button'
import { toast } from '@/shared/components/ui/toast'

export interface BookmarkletSectionProps {
  origin?: string
  copyText?: (text: string) => Promise<boolean>
}

export function BookmarkletSection({
  origin,
  copyText,
}: BookmarkletSectionProps) {
  const [copied, setCopied] = useState(false)

  const resolvedOrigin =
    origin ?? (typeof window !== 'undefined' ? window.location.origin : '')

  const bookmarkletUrl = useMemo(
    () => (resolvedOrigin ? generateBookmarkletUrl(resolvedOrigin) : ''),
    [resolvedOrigin],
  )

  const setAnchorRef = useCallback(
    (node: HTMLAnchorElement | null) => {
      if (node && bookmarkletUrl) {
        node.setAttribute('href', bookmarkletUrl)
      }
    },
    [bookmarkletUrl],
  )

  const handleAnchorClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    toast.add({
      title: 'Arraste o botão para a barra de favoritos',
      type: 'info',
    })
  }

  const handleCopy = async () => {
    if (!bookmarkletUrl) return
    const success = copyText
      ? await copyText(bookmarkletUrl)
      : await copyTextToClipboard(bookmarkletUrl)
    if (success) {
      setCopied(true)
      toast.add({
        title: 'Código do bookmarklet copiado',
        type: 'success',
      })
    } else {
      toast.add({
        title: 'Não foi possível copiar o código do bookmarklet',
        type: 'error',
      })
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/30 p-3.5">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Bookmark
            aria-hidden="true"
            className="size-4 text-muted-foreground"
          />
          <h3 className="text-sm font-medium text-foreground">
            Bookmarklet para navegadores
          </h3>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Salve a página atual em 1 clique abrindo a janela rápida de captura já
          com URL, título, texto selecionado e ícone.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <a
          ref={setAnchorRef}
          draggable
          onClick={handleAnchorClick}
          aria-label="Salvar no SEVD (arraste para a barra de favoritos)"
          className="inline-flex min-h-11 cursor-grab items-center gap-2 rounded-md border border-primary/30 bg-primary px-3.5 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:cursor-grabbing"
        >
          <GripVertical aria-hidden="true" className="size-4 opacity-80" />
          <span>Salvar no SEVD</span>
        </a>

        <Button
          type="button"
          variant="outline"
          onClick={() => void handleCopy()}
          className="min-h-11 gap-2 px-3.5"
        >
          {copied ? (
            <Check aria-hidden="true" className="size-4" />
          ) : (
            <Copy aria-hidden="true" className="size-4" />
          )}
          <span>{copied ? 'Código copiado' : 'Copiar código'}</span>
        </Button>
      </div>

      <ol className="list-decimal space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">
        <li>
          Exiba a barra de favoritos (<strong>Ctrl+Shift+B</strong> ou{' '}
          <strong>Cmd+Shift+B</strong>) e arraste o botão{' '}
          <strong>Salvar no SEVD</strong> até ela.
        </li>
        <li>
          Se preferir adicionar manualmente, clique em{' '}
          <strong>Copiar código</strong>, crie um favorito e cole o código no
          campo de URL.
        </li>
        <li>
          Em sites com políticas restritivas que bloqueiem popups, use o botão{' '}
          <strong>Novo Link</strong> no Dashboard.
        </li>
      </ol>
    </div>
  )
}
