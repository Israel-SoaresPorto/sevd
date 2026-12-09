import { X } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { CaptureForm } from '@/features/capture/components/capture-form'
import type { CaptureFormDeps, CaptureSavedResult } from '@/features/capture/types'
import type { BookmarkModalState } from '../hooks/use-bookmark-crud'

export interface BookmarkModalProps {
  state: BookmarkModalState
  onOpenChange: (open: boolean) => void
  onSaved: (result: CaptureSavedResult) => void
  deps?: Partial<CaptureFormDeps>
  lookupDebounceMs?: number
}

export function BookmarkModal({
  state,
  onOpenChange,
  onSaved,
  deps,
  lookupDebounceMs,
}: BookmarkModalProps) {
  const isEdit = state.open && state.mode === 'edit'

  return (
    <Dialog open={state.open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[90dvh] flex-col gap-4 overflow-hidden sm:max-w-lg"
      >
        <DialogClose
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Fechar modal"
              className="absolute top-3 right-3 min-h-11 min-w-11"
            />
          }
        >
          <X aria-hidden="true" className="size-4" />
        </DialogClose>

        {state.open && (
          <>
            <DialogHeader className="shrink-0 pr-10">
              <DialogTitle>{isEdit ? 'Editar link' : 'Novo link'}</DialogTitle>
              <DialogDescription>
                {isEdit
                  ? 'Atualize título, categoria, tags ou nota. A URL não pode ser alterada.'
                  : 'Cole uma URL para salvar na sua coleção.'}
              </DialogDescription>
            </DialogHeader>

            <CaptureForm
              key={state.mode === 'edit' ? state.bookmark.id : 'create'}
              mode={state.mode}
              existingBookmark={
                state.mode === 'edit' ? state.bookmark : undefined
              }
              lookupDebounceMs={lookupDebounceMs}
              onSaved={onSaved}
              onCancel={() => onOpenChange(false)}
              deps={deps}
              className="min-h-0 flex-1"
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
