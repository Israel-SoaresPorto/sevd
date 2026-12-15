import { useCallback, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { matchesQuery } from '@sevd/core'
import type { Category, CategoryIcon, ColorToken } from '@sevd/core'
import { bookmarkService } from '@/services/bookmark.service'
import { categoryService } from '@/services/category.service'
import { toast } from '@/shared/components/ui/toast'
import useModal from '#/shared/hooks/use-modal'

export type CategoryFormModalState =
  | { open: false }
  | { open: true; mode: 'create' }
  | { open: true; mode: 'edit'; category: Category }

export type DeleteCategoryDialogState =
  { open: false } | { open: true; category: Category; affectedCount: number }

export interface CategoryFormInput {
  name: string
  color: ColorToken
  icon: CategoryIcon
}

export interface UseCategoriesDeps {
  category: typeof categoryService
  bookmark: Pick<typeof bookmarkService, 'getBookmarkCounts'>
  toastManager: Pick<typeof toast, 'add'>
}

const DEFAULT_DEPS: UseCategoriesDeps = {
  category: categoryService,
  bookmark: bookmarkService,
  toastManager: toast,
}

export function useCategories(deps?: Partial<UseCategoriesDeps>) {
  const services = useMemo<UseCategoriesDeps>(
    () => ({
      category: deps?.category ?? DEFAULT_DEPS.category,
      bookmark: deps?.bookmark ?? DEFAULT_DEPS.bookmark,
      toastManager: deps?.toastManager ?? DEFAULT_DEPS.toastManager,
    }),
    [deps?.category, deps?.bookmark, deps?.toastManager],
  )

  const [searchQuery, setSearchQuery] = useState('')

  const {
    modal: formModal,
    setModal: setFormModal,
    openCreateModal,
    openEditModal,
  } = useModal<Category>({ open: false })

  const [deleteDialog, setDeleteDialog] = useState<DeleteCategoryDialogState>({
    open: false,
  })

  const [isDeleting, setIsDeleting] = useState(false)

  const liveData = useLiveQuery(async () => {
    const activeCategories = await services.category.listActiveCategories()
    const counts = await services.bookmark.getBookmarkCounts()

    return {
      categories: activeCategories,
      categoryCounts: counts.categoryCounts,
    }
  }, [services.category, services.bookmark])

  const categories = liveData?.categories ?? []
  const categoryCounts = liveData?.categoryCounts ?? {}
  const isLoading = liveData === undefined

  const filteredCategories = useMemo(
    () =>
      categories.filter((category) => matchesQuery(category.name, searchQuery)),
    [categories, searchQuery],
  )

  const handleFormModalOpenChange = useCallback((open: boolean) => {
    if (!open) {
      setFormModal({ open: false })
    }
  }, [])

  const saveCategory = useCallback(
    async (input: CategoryFormInput) => {
      if (formModal.open && formModal.mode === 'edit') {
        await services.category.updateCategory(formModal.data.id, {
          name: input.name,
          color: input.color,
          icon: input.icon,
        })
        setFormModal({ open: false })
        services.toastManager.add({
          title: 'Categoria atualizada',
          type: 'success',
        })
        return
      }

      await services.category.createCategory(
        input.name,
        input.color,
        input.icon,
      )
      setFormModal({ open: false })
      services.toastManager.add({
        title: 'Categoria criada',
        type: 'success',
      })
    },
    [formModal, services],
  )

  const openDeleteDialog = useCallback(
    async (category: Category) => {
      let affectedCount = categoryCounts[category.id] ?? 0
      try {
        affectedCount = await services.category.countAffectedBookmarks(
          category.id,
        )
      } catch {
        // Mantém a contagem reativa como fallback
      }

      setDeleteDialog({
        open: true,
        category,
        affectedCount,
      })
    },
    [categoryCounts, services.category],
  )

  const handleDeleteDialogOpenChange = useCallback(
    (open: boolean) => {
      if (!open && !isDeleting) {
        setDeleteDialog({ open: false })
      }
    },
    [isDeleting],
  )

  const confirmDelete = useCallback(async () => {
    if (!deleteDialog.open || isDeleting) return

    setIsDeleting(true)
    try {
      await services.category.deleteCategory(deleteDialog.category.id)
      setDeleteDialog({ open: false })
      services.toastManager.add({
        title: 'Categoria excluída',
        type: 'success',
      })
    } catch {
      services.toastManager.add({
        title: 'Não foi possível excluir a categoria',
        type: 'error',
      })
    } finally {
      setIsDeleting(false)
    }
  }, [deleteDialog, isDeleting, services])

  return {
    categories,
    filteredCategories,
    categoryCounts,
    isLoading,
    searchQuery,
    setSearchQuery,
    formModal,
    openCreateModal,
    openEditModal,
    handleFormModalOpenChange,
    saveCategory,
    deleteDialog,
    isDeleting,
    openDeleteDialog,
    handleDeleteDialogOpenChange,
    confirmDelete,
  }
}
