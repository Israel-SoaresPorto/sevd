import type { ReactNode } from 'react'
import type { Bookmark, Category, UserPreferences } from '@sevd/core'
import { Inbox, Star } from 'lucide-react'
import { formatBookmarkDate } from '@/lib/date'
import { cn } from '@/lib/utils'
import { Badge } from '@/shared/components/ui/badge'
import { FaviconAvatar } from '@/shared/components/favicon-avatar'
import IconCategory from '@/shared/components/icon-category'
import TagBadge from '@/shared/components/tag-badge'

const MAX_VISIBLE_TAGS = 2

export interface BookmarkCompactRowProps {
  bookmark: Bookmark
  category: Category | null
  faviconMode: UserPreferences['faviconMode']
  actions?: ReactNode
  onTagClick?: (tag: string) => void
  onCategoryClick?: (categoryId: string | null) => void
  className?: string
}

export function BookmarkCompactRow({
  bookmark,
  category,
  faviconMode,
  actions,
  onTagClick,
  onCategoryClick,
  className,
}: BookmarkCompactRowProps) {
  const visibleTags = bookmark.tags.slice(0, MAX_VISIBLE_TAGS)
  const hiddenTags = bookmark.tags.slice(MAX_VISIBLE_TAGS)
  const extraTagsCount = hiddenTags.length
  const formattedDate = formatBookmarkDate(bookmark.createdAt)

  return (
    <article
      className={cn(
        'relative group flex flex-col gap-2 p-3 text-card-foreground transition-colors hover:bg-secondary/50 @2xl:flex-row @2xl:items-center @2xl:gap-3 after:absolute after:bottom-0 after:w-[calc(100%-1.5rem)] after:h-px after:shadow-[inset_0_-1px_0_0] after:shadow-border',
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <FaviconAvatar
          domain={bookmark.domain}
          faviconUrl={bookmark.faviconUrl}
          faviconMode={faviconMode}
          size="md"
        />

        <div className="min-w-0 flex-1 flex flex-col gap-1 @2xl:flex">
          <div className="flex items-center gap-2">
            <a
              href={bookmark.url}
              target="_blank"
              rel="noopener noreferrer"
              className="min-w-0 truncate rounded-xs text-sm font-medium text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {bookmark.title}
              <span className="sr-only">(abre em nova aba)</span>
            </a>
            <Badge
              variant="outline"
              className="shrink-0 font-normal text-muted-foreground"
            >
              {bookmark.domain}
            </Badge>
          </div>

          {bookmark.note && (
            <p className="truncate text-xs text-muted-foreground">
              {bookmark.note}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {onCategoryClick ? (
                <button
                  type="button"
                  onClick={() => onCategoryClick(category?.id ?? null)}
                  className="rounded-4xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <CompactCategoryBadge category={category} />
                </button>
              ) : (
                <CompactCategoryBadge category={category} />
              )}

              {visibleTags.map((tag) =>
                onTagClick ? (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onTagClick(tag)}
                    className="rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <TagBadge
                      name={tag}
                      className="cursor-pointer px-1.5 py-0.5"
                    />
                  </button>
                ) : (
                  <TagBadge key={tag} name={tag} className="px-1.5 py-0.5" />
                ),
              )}

              {extraTagsCount > 0 && (
                <Badge
                  variant="outline"
                  title={hiddenTags.map((tag) => `#${tag}`).join(', ')}
                  className="rounded-sm px-1.5 text-xs text-muted-foreground"
                >
                  +{extraTagsCount}
                </Badge>
              )}

              <time
                dateTime={new Date(bookmark.createdAt).toISOString()}
                className="shrink-0 text-xs tabular-nums text-muted-foreground"
              >
                {formattedDate}
              </time>
            </div>
          </div>
        </div>

        <div className="flex items-center self-start gap-2">
          {actions ??
            (bookmark.isFavorite && (
              <Star
                aria-label="Favorito"
                className="size-3.5 shrink-0 fill-amber-400 text-amber-500"
              />
            ))}
        </div>
      </div>
    </article>
  )
}

function CompactCategoryBadge({ category }: { category: Category | null }) {
  if (!category) {
    return (
      <Badge
        variant="secondary"
        className="gap-1 font-normal text-muted-foreground"
      >
        <Inbox aria-hidden="true" className="size-3" />
        <span>Inbox</span>
      </Badge>
    )
  }

  return (
    <Badge variant="secondary" className="gap-1 font-normal">
      <IconCategory
        type={category.icon}
        color={category.color}
        className="size-3"
      />
      <span className="max-w-24 truncate">{category.name}</span>
    </Badge>
  )
}
