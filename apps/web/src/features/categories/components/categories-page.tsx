import { Folder, Pencil, Plus, Search, SearchX, Trash2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/shared/components/ui/button'
import { Card } from '@/shared/components/ui/card'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/shared/components/ui/input-group'
import { Skeleton } from '@/shared/components/ui/skeleton'
import AppHeader from '@/shared/components/layout/app-header'
import IconCategory from '@/shared/components/icon-category'
import { useCategories } from '../hooks/use-categories'
import type { UseCategoriesDeps } from '../hooks/use-categories'
import {
  CATEGORY_COLOR_BG_CLASSES,
  CategoryFormModal,
} from './category-form-modal'
import { DeleteCategoryDialog } from './delete-category-dialog'

export interface CategoriesPageProps {
  deps?: Partial<UseCategoriesDeps>
  onSelectCategory?: (categoryId: string) => void
}

export default function CategoriesPage({
  deps,
  onSelectCategory,
}: CategoriesPageProps) {
  const {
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
  } = useCategories(deps)

  const hasSearch = searchQuery.trim().length > 0

  return (
    <div className="flex w-full flex-col">
      <AppHeader className="flex items-center justify-between gap-4 @container">
        <InputGroup className="min-h-11 w-full max-w-md bg-muted">
          <InputGroupAddon>
            <Search
              aria-hidden="true"
              className="size-4 text-muted-foreground"
            />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            aria-label="Buscar categorias"
            placeholder="Buscar categorias..."
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            className="min-h-11"
          />
          {searchQuery && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Limpar busca"
                onClick={() => setSearchQuery('')}
                className="min-h-9 min-w-9"
              >
                <X aria-hidden="true" className="size-4" />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>

        <div>
          <Button
            type="button"
            onClick={openCreateModal}
            className="min-h-11 min-w-11 sm:px-3"
          >
            <Plus aria-hidden="true" className="size-4" />
            <span className="sr-only @xl:not-sr-only">Nova Categoria</span>
          </Button>
        </div>
      </AppHeader>

      <main className="flex-1 overflow-y-auto @container">
        <section
          className="flex flex-col gap-4 px-3 pt-4 pb-6 sm:px-4"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h1 className="text-xl font-semibold">Categorias</h1>
            {!isLoading && (
              <span className="text-xs tabular-nums text-muted-foreground" role="status" aria-live="polite">
                {filteredCategories.length}{' '}
                {filteredCategories.length === 1 ? 'categoria' : 'categorias'}
              </span>
            )}
          </div>

          {isLoading ? (
            <div
              aria-busy="true"
              aria-label="Carregando categorias"
              className="grid grid-cols-1 gap-3 @lg:grid-cols-2 @4xl:grid-cols-3"
            >
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-20 w-full rounded-xl" />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <section className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border px-6 py-12 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Folder aria-hidden="true" className="size-6" />
              </div>
              <div className="max-w-sm space-y-1">
                <h2 className="text-base font-semibold text-foreground">
                  Nenhuma categoria criada
                </h2>
                <p className="text-sm text-muted-foreground">
                  Organize seus links por assunto criando categorias com cores e
                  ícones personalizados.
                </p>
              </div>
              <Button
                type="button"
                onClick={openCreateModal}
                className="min-h-11 px-4"
              >
                <Plus aria-hidden="true" className="size-4" />
                <span>Nova Categoria</span>
              </Button>
            </section>
          ) : filteredCategories.length === 0 && hasSearch ? (
            <section className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border px-6 py-12 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <SearchX aria-hidden="true" className="size-6" />
              </div>
              <div className="max-w-sm space-y-1">
                <h2 className="text-base font-semibold text-foreground">
                  Nenhuma categoria encontrada
                </h2>
                <p className="text-sm text-muted-foreground">
                  Não encontramos categorias para &ldquo;{searchQuery.trim()}
                  &rdquo;. Tente outro termo ou limpe a busca.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSearchQuery('')}
                className="min-h-11 px-4"
              >
                Limpar busca
              </Button>
            </section>
          ) : (
            <ul className="flex flex-col bg-card rounded-xl border border-border divide-y divide-border">
              {filteredCategories.map((category) => {
                const linksCount = categoryCounts[category.id] ?? 0

                return (
                  <li key={category.id}>
                    <div className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span
                          className={cn(
                            'flex size-10 shrink-0 items-center justify-center rounded-lg',
                            CATEGORY_COLOR_BG_CLASSES[category.color],
                          )}
                        >
                          <IconCategory
                            type={category.icon}
                            color={category.color}
                            className="size-5"
                          />
                        </span>

                        <div className="min-w-0 flex-1">
                          {onSelectCategory ? (
                            <button
                              type="button"
                              onClick={() => onSelectCategory(category.id)}
                              className="block max-w-full truncate rounded-xs text-left text-sm font-medium text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                            >
                              {category.name}
                            </button>
                          ) : (
                            <p className="truncate text-sm font-medium text-foreground">
                              {category.name}
                            </p>
                          )}
                          <p className="text-xs tabular-nums text-muted-foreground">
                            {linksCount} {linksCount === 1 ? 'link' : 'links'}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-0.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Editar categoria ${category.name}`}
                          title="Editar categoria"
                          onClick={() => openEditModal(category)}
                          className="min-h-11 min-w-11"
                        >
                          <Pencil aria-hidden="true" className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Excluir categoria ${category.name}`}
                          title="Excluir categoria"
                          onClick={() => void openDeleteDialog(category)}
                          className="min-h-11 min-w-11 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 aria-hidden="true" className="size-4" />
                        </Button>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </main>

      <CategoryFormModal
        state={formModal}
        onOpenChange={handleFormModalOpenChange}
        onSubmit={saveCategory}
      />

      <DeleteCategoryDialog
        state={deleteDialog}
        isDeleting={isDeleting}
        onOpenChange={handleDeleteDialogOpenChange}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  )
}
