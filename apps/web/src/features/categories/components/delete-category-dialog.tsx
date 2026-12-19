import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog'
import type { DeleteCategoryDialogState } from '../hooks/use-categories'

export interface DeleteCategoryDialogProps {
  state: DeleteCategoryDialogState
  isDeleting: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}

function getAffectedMessage(affectedCount: number): string {
  if (affectedCount === 0) {
    return 'Nenhum link está vinculado a esta categoria. Ela será removida da sua lista.'
  }
  if (affectedCount === 1) {
    return '1 link vinculado a esta categoria será movido para a Inbox.'
  }
  return `${affectedCount} links vinculados a esta categoria serão movidos para a Inbox.`
}

export function DeleteCategoryDialog({
  state,
  isDeleting,
  onOpenChange,
  onConfirm,
}: DeleteCategoryDialogProps) {
  return (
    <AlertDialog open={state.open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        {state.open && (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>
                Excluir categoria &ldquo;{state.category.name}&rdquo;?
              </AlertDialogTitle>
              <AlertDialogDescription>
                {getAffectedMessage(state.affectedCount)}
              </AlertDialogDescription>
            </AlertDialogHeader>

            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting} className="min-h-11">
                Cancelar
              </AlertDialogCancel>
              <AlertDialogAction
                type="button"
                variant="destructive"
                disabled={isDeleting}
                onClick={onConfirm}
                className="min-h-11"
              >
                {isDeleting ? 'Excluindo...' : 'Excluir categoria'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  )
}
