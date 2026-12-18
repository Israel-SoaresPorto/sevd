import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Filter, LayoutGrid, Menu, Plus, X } from 'lucide-react'
import type { UserPreferences } from '@sevd/core'
import { bookmarkService } from '@/services/bookmark.service'
import { categoryService } from '@/services/category.service'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import {
  NativeSelect,
  NativeSelectOption,
} from '@/shared/components/ui/native-select'
import AppHeader from '@/shared/components/layout/app-header'
import usePreferences from '@/features/preferences/hooks/use-preferences'
import { useDashboardFilters } from '@/features/dashboard/hooks/use-dashboard-filters'
import { DashboardSearchBar } from '@/features/dashboard/components/dashboard-search-bar'
import { useBookmarkCrud } from '../hooks/use-bookmark-crud'
import { BookmarkItemActions } from './bookmark-item-actions'
import { BookmarkModal } from './bookmark-modal'
import { BookmarksList } from './bookmarks-list'
import { cn } from '@/lib/utils'

export default function BookmarksPage() {
  const { preferences, updatePreferences } = usePreferences()
  const {
    modal,
    openCreateModal,
    openEditModal,
    handleModalOpenChange,
    handleSaved,
    handleToggleFavorite,
    handleCopyUrl,
    handleDelete,
  } = useBookmarkCrud()
  const {
    q,
    view,
    cat,
    selectedTags,
    hasActiveFilters,
    setSearchQuery,
    selectAll,
    selectView,
    selectCategory,
    toggleTag,
    clearAllFilters,
  } = useDashboardFilters()

  const categories = useLiveQuery(
    () => categoryService.listActiveCategories(),
    [],
    [],
  )

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  )

  const tagsKey = selectedTags.join(',')
  const bookmarks = useLiveQuery(
    () =>
      bookmarkService.queryBookmarks({
        q: q || undefined,
        view,
        cat,
        tags: selectedTags.length > 0 ? selectedTags : undefined,
        sortBy: preferences.sortBy,
      }),
    [q, view, cat, tagsKey, preferences.sortBy],
  )

  const activeCategory = cat ? (categoryById.get(cat) ?? null) : null

  const headingLabel =
    view === 'inbox'
      ? 'Inbox'
      : view === 'favorites'
        ? 'Favoritos'
        : activeCategory
          ? activeCategory.name
          : 'Todos os Links'

  const handleCategoryClick = (categoryId: string | null) => {
    if (categoryId) {
      selectCategory(categoryId)
    } else {
      selectView('inbox')
    }
  }

  return (
    <div className="flex w-full flex-col">
      <AppHeader className="flex items-center justify-between gap-4">
        <DashboardSearchBar
          value={q}
          onChange={setSearchQuery}
          shortcutEnabled={!modal.open}
        />
        <div>
          <Button
            type="button"
            onClick={openCreateModal}
            className="min-h-11 min-w-11 sm:px-3"
          >
            <Plus aria-hidden="true" className="size-4" />
            <span className="sr-only sm:not-sr-only">Novo Link</span>
          </Button>
        </div>
      </AppHeader>

      <main className="flex-1 overflow-y-auto @container">
        <section className="flex flex-col items-start gap-3 p-3 @xl:flex-row @xl:items-center @xl:justify-between border-b border-border">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Filter aria-hidden="true" className="size-4" />
              <span>{headingLabel}</span>
            </div>

            {q && (
              <Badge variant="secondary" className="gap-1">
                <span>Busca: &ldquo;{q}&rdquo;</span>
                <button
                  type="button"
                  aria-label="Remover filtro de busca"
                  onClick={() => setSearchQuery('')}
                  className="min-h-8 inline-flex items-center rounded-sm hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <X aria-hidden="true" className="size-3" />
                </button>
              </Badge>
            )}

            {(view || activeCategory) && (
              <Badge variant="secondary" className="gap-1">
                <span>
                  {view === 'inbox'
                    ? 'Inbox'
                    : view === 'favorites'
                      ? 'Favoritos'
                      : activeCategory?.name}
                </span>
                <button
                  type="button"
                  aria-label="Remover filtro de visão"
                  onClick={selectAll}
                  className="inline-flex items-center rounded-sm hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <X aria-hidden="true" className="size-3" />
                </button>
              </Badge>
            )}

            {selectedTags.map((tag) => (
              <Badge key={tag} variant="secondary" className="gap-1">
                <span>#{tag}</span>
                <button
                  type="button"
                  aria-label={`Remover filtro da tag ${tag}`}
                  onClick={() => toggleTag(tag)}
                  className="inline-flex items-center rounded-sm hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <X aria-hidden="true" className="size-3" />
                </button>
              </Badge>
            ))}

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearAllFilters}
                className="min-h-8 text-xs text-muted-foreground"
              >
                Limpar filtros
              </Button>
            )}
          </div>

          <div className="flex w-full items-center justify-between gap-2 @xl:w-auto">
            <div
              role="group"
              aria-label="Modo de visualização"
              className="flex items-center gap-1 rounded-md bg-muted p-1"
            >
              <Button
                type="button"
                variant={preferences.viewMode === 'cards' ? 'outline' : 'ghost'}
                size="icon-sm"
                aria-label="Visualização em cards"
                aria-pressed={preferences.viewMode === 'cards'}
                onClick={() => updatePreferences({ viewMode: 'cards' })}
              >
                <LayoutGrid aria-hidden="true" className="size-4" />
              </Button>
              <Button
                type="button"
                variant={
                  preferences.viewMode === 'compact' ? 'outline' : 'ghost'
                }
                size="icon-sm"
                aria-label="Visualização compacta"
                aria-pressed={preferences.viewMode === 'compact'}
                onClick={() => updatePreferences({ viewMode: 'compact' })}
              >
                <Menu aria-hidden="true" className="size-4" />
              </Button>
            </div>

            <NativeSelect
              aria-label="Ordenar links"
              value={preferences.sortBy}
              onChange={(event) =>
                updatePreferences({
                  sortBy: event.target.value as UserPreferences['sortBy'],
                })
              }
              className="bg-muted text-sm"
            >
              <NativeSelectOption value="newest">
                Mais recentes
              </NativeSelectOption>
              <NativeSelectOption value="oldest">
                Mais antigos
              </NativeSelectOption>
              <NativeSelectOption value="alpha">
                Ordem alfabética (A-Z)
              </NativeSelectOption>
            </NativeSelect>
          </div>
        </section>

        <section
          className={cn(
            'flex flex-col gap-3 pt-3 pb-6',
            preferences.viewMode === 'cards' && 'px-3',
          )}
        >
          <div
            className={cn(
              'flex items-baseline justify-between gap-2',
              preferences.viewMode === 'compact' && 'px-4',
            )}
          >
            <h1 className="text-xl font-semibold">{headingLabel}</h1>
            {bookmarks !== undefined && (
              <span className="text-xs tabular-nums text-muted-foreground" role="status" aria-live="polite">
                {bookmarks.length} {bookmarks.length === 1 ? 'link' : 'links'}
              </span>
            )}
          </div>

          <BookmarksList
            bookmarks={bookmarks}
            categoryById={categoryById}
            viewMode={preferences.viewMode}
            faviconMode={preferences.faviconMode}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={clearAllFilters}
            onCreateNew={openCreateModal}
            onTagClick={toggleTag}
            onCategoryClick={handleCategoryClick}
            renderItemActions={(bookmark) => (
              <BookmarkItemActions
                bookmark={bookmark}
                layout={preferences.viewMode === 'cards' ? 'card' : 'row'}
                onToggleFavorite={handleToggleFavorite}
                onCopyUrl={handleCopyUrl}
                onEdit={openEditModal}
                onDelete={handleDelete}
              />
            )}
          />
        </section>
      </main>

      <BookmarkModal
        state={modal}
        onOpenChange={handleModalOpenChange}
        onSaved={handleSaved}
      />
    </div>
  )
}
