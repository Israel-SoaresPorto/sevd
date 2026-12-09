import type { ReactNode } from 'react'
import type { Bookmark, Category, UserPreferences } from '@sevd/core'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { BookmarkCard } from './bookmark-card'
import { BookmarkCompactRow } from './bookmark-compact-row'
import { BookmarksEmptyState } from './bookmarks-empty-state'

export interface BookmarksListProps {
  bookmarks: Bookmark[] | undefined
  categoryById: Map<string, Category>
  viewMode: UserPreferences['viewMode']
  faviconMode: UserPreferences['faviconMode']
  hasActiveFilters: boolean
  onClearFilters?: () => void
  onCreateNew?: () => void
  onTagClick?: (tag: string) => void
  onCategoryClick?: (categoryId: string | null) => void
  renderItemActions?: (bookmark: Bookmark) => ReactNode
}

export function BookmarksList({
  bookmarks,
  categoryById,
  viewMode,
  faviconMode,
  hasActiveFilters,
  onClearFilters,
  onCreateNew,
  onTagClick,
  onCategoryClick,
  renderItemActions,
}: BookmarksListProps) {
  if (bookmarks === undefined) {
    return (
      <div
        aria-busy="true"
        aria-label="Carregando links"
        className={
          viewMode === 'cards'
            ? 'grid grid-cols-1 gap-3 @lg:grid-cols-2 @4xl:grid-cols-3'
            : 'flex flex-col gap-2'
        }
      >
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton
            key={index}
            className={
              viewMode === 'cards' ? 'h-40 w-full rounded-xl' : 'h-14 w-full rounded-lg'
            }
          />
        ))}
      </div>
    )
  }

  if (bookmarks.length === 0) {
    return (
      <BookmarksEmptyState
        hasActiveFilters={hasActiveFilters}
        onClearFilters={onClearFilters}
        onCreateNew={onCreateNew}
      />
    )
  }

  if (viewMode === 'compact') {
    return (
      <ul className="flex flex-col">
        {bookmarks.map((bookmark) => {
          const category = bookmark.categoryId
            ? (categoryById.get(bookmark.categoryId) ?? null)
            : null

          return (
            <li key={bookmark.id}>
              <BookmarkCompactRow
                bookmark={bookmark}
                category={category}
                faviconMode={faviconMode}
                actions={renderItemActions?.(bookmark)}
                onTagClick={onTagClick}
                onCategoryClick={onCategoryClick}
              />
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <ul className="grid grid-cols-1 gap-3 @lg:grid-cols-2 @4xl:grid-cols-3">
      {bookmarks.map((bookmark) => {
        const category = bookmark.categoryId
          ? (categoryById.get(bookmark.categoryId) ?? null)
          : null

        return (
          <li key={bookmark.id} className="min-w-0">
            <BookmarkCard
              bookmark={bookmark}
              category={category}
              faviconMode={faviconMode}
              actions={renderItemActions?.(bookmark)}
              onTagClick={onTagClick}
              onCategoryClick={onCategoryClick}
            />
          </li>
        )
      })}
    </ul>
  )
}
