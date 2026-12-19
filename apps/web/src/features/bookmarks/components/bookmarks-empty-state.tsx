import { Bookmark, Plus, SearchX } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'

export interface BookmarksEmptyStateProps {
  hasActiveFilters: boolean
  onClearFilters?: () => void
  onCreateNew?: () => void
}

export function BookmarksEmptyState({
  hasActiveFilters,
  onClearFilters,
  onCreateNew,
}: BookmarksEmptyStateProps) {
  if (hasActiveFilters) {
    return (
      <section className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border px-6 py-12 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <SearchX aria-hidden="true" className="size-6" />
        </div>
        <div className="max-w-sm space-y-1">
          <h2 className="text-base font-semibold text-foreground">
            Nenhum link encontrado
          </h2>
          <p className="text-sm text-muted-foreground">
            Não encontramos links com a busca ou os filtros selecionados. Tente
            ajustar o termo ou limpar os filtros.
          </p>
        </div>
        {onClearFilters && (
          <Button
            type="button"
            variant="outline"
            onClick={onClearFilters}
            className="min-h-11 px-4"
          >
            Limpar filtros
          </Button>
        )}
      </section>
    )
  }

  return (
    <section className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border px-6 py-12 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Bookmark aria-hidden="true" className="size-6" />
      </div>
      <div className="max-w-sm space-y-1">
        <h2 className="text-base font-semibold text-foreground">
          Sua coleção está vazia
        </h2>
        <p className="text-sm text-muted-foreground">
          Salve seus primeiros links usando o botão Novo Link, o bookmarklet no
          desktop ou compartilhando diretamente pelo celular.
        </p>
      </div>
      {onCreateNew && (
        <Button
          type="button"
          onClick={onCreateNew}
          className="min-h-11 px-4"
        >
          <Plus aria-hidden="true" className="size-4" />
          <span>Novo Link</span>
        </Button>
      )}
    </section>
  )
}
