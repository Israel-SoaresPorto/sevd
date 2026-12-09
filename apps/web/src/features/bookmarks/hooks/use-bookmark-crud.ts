import { useCallback, useMemo, useState } from 'react'
import type { Bookmark } from '@sevd/core'
import { copyTextToClipboard } from '@/lib/clipboard'
import { bookmarkService } from '@/services/bookmark.service'
import { toast } from '@/shared/components/ui/toast'
import type { CaptureSavedResult } from '@/features/capture/types'

export const UNDO_DELETE_TIMEOUT_MS = 5000

export type BookmarkModalState =
  | { open: false }
  | { open: true; mode: 'create' }
  | { open: true; mode: 'edit'; bookmark: Bookmark }

export interface UseBookmarkCrudDeps {
  bookmark: Pick<
    typeof bookmarkService,
    'toggleFavorite' | 'softDelete' | 'undoDelete'
  >
  toastManager: Pick<typeof toast, 'add' | 'close'>
  copyText: (text: string) => Promise<boolean>
}

export function useBookmarkCrud(deps?: Partial<UseBookmarkCrudDeps>) {
  const services = useMemo<UseBookmarkCrudDeps>(
    () => ({
      bookmark: deps?.bookmark ?? bookmarkService,
      toastManager: deps?.toastManager ?? toast,
      copyText: deps?.copyText ?? copyTextToClipboard,
    }),
    [deps?.bookmark, deps?.toastManager, deps?.copyText],
  )

  const [modal, setModal] = useState<BookmarkModalState>({ open: false })

  const openCreateModal = useCallback(() => {
    setModal({ open: true, mode: 'create' })
  }, [])

  const openEditModal = useCallback((bookmark: Bookmark) => {
    setModal({ open: true, mode: 'edit', bookmark })
  }, [])

  const handleModalOpenChange = useCallback((open: boolean) => {
    if (!open) {
      setModal({ open: false })
    }
  }, [])

  const handleSaved = useCallback(
    (result: CaptureSavedResult) => {
      setModal({ open: false })
      services.toastManager.add({
        title: result.isUpdated ? 'Link atualizado' : 'Link salvo',
        type: 'success',
      })
    },
    [services],
  )

  const handleToggleFavorite = useCallback(
    async (bookmark: Bookmark) => {
      try {
        await services.bookmark.toggleFavorite(bookmark.id)
      } catch {
        services.toastManager.add({
          title: 'Não foi possível atualizar favorito',
          type: 'error',
        })
      }
    },
    [services],
  )

  const handleCopyUrl = useCallback(
    async (bookmark: Bookmark) => {
      const copied = await services.copyText(bookmark.url)
      if (copied) {
        services.toastManager.add({
          title: 'URL copiada',
          type: 'success',
        })
      } else {
        services.toastManager.add({
          title: 'Não foi possível copiar a URL',
          type: 'error',
        })
      }
    },
    [services],
  )

  const handleDelete = useCallback(
    async (bookmark: Bookmark) => {
      let result: null | undefined | number
      try {
        result = await services.bookmark.softDelete(bookmark.id)
      } catch {
        services.toastManager.add({
          title: 'Não foi possível excluir o link',
          type: 'error',
        })
        return
      }

      if (result === null) {
        return
      }

      setModal((prev) =>
        prev.open && prev.mode === 'edit' && prev.bookmark.id === bookmark.id
          ? { open: false }
          : prev,
      )

      const toastId = `bookmark-delete-${bookmark.id}-${Date.now()}`
      let undone = false

      services.toastManager.add({
        id: toastId,
        title: `Link excluído · '${bookmark.title}'`,
        timeout: UNDO_DELETE_TIMEOUT_MS,
        actionProps: {
          children: 'Desfazer',
          onClick: () => {
            if (undone) return
            undone = true
            services.toastManager.close(toastId)
            void services.bookmark.undoDelete(bookmark.id)
          },
        },
      })
    },
    [services],
  )

  return {
    modal,
    openCreateModal,
    openEditModal,
    handleModalOpenChange,
    handleSaved,
    handleToggleFavorite,
    handleCopyUrl,
    handleDelete,
  }
}
