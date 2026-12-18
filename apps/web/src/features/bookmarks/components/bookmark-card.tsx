import type { ReactNode } from 'react'
import type { Bookmark, Category, UserPreferences } from '@sevd/core'
import { ExternalLink, Inbox, Star } from 'lucide-react'
import { formatBookmarkDate } from '@/lib/date'
import { cn } from '@/lib/utils'
import { Badge } from '@/shared/components/ui/badge'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { FaviconAvatar } from '@/shared/components/favicon-avatar'
import IconCategory from '@/shared/components/icon-category'
import TagBadge from '@/shared/components/tag-badge'

const MAX_VISIBLE_TAGS = 2

export interface BookmarkCardProps {
  bookmark: Bookmark
  category: Category | null
  faviconMode: UserPreferences['faviconMode']
  actions?: ReactNode
  onTagClick?: (tag: string) => void
  onCategoryClick?: (categoryId: string | null) => void
  className?: string
}

export function BookmarkCard({
  bookmark,
  category,
  faviconMode,
  actions,
  onTagClick,
  onCategoryClick,
  className,
}: BookmarkCardProps) {
  const visibleTags = bookmark.tags.slice(0, MAX_VISIBLE_TAGS)
  const hiddenTags = bookmark.tags.slice(MAX_VISIBLE_TAGS)
  const extraTagsCount = hiddenTags.length
  const formattedDate = formatBookmarkDate(bookmark.createdAt)

  return (
    <Card
      size="sm"
      role="article"
      className={cn(
        'group h-full gap-3 transition-colors hover:ring-foreground/20',
        className,
      )}
    >
      <CardHeader className="gap-x-3 gap-y-1">
        <div className="flex min-w-0 items-start gap-3">
          <FaviconAvatar
            domain={bookmark.domain}
            faviconUrl={bookmark.faviconUrl}
            faviconMode={faviconMode}
            size="md"
            className="mt-0.5"
          />

          <div className="min-w-0 flex-1 space-y-1">
            <CardTitle className="leading-snug">
              <a
                href={bookmark.url}
                target="_blank"
                rel="noopener noreferrer"
                className="line-clamp-2 rounded-xs font-semibold text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <span className="sr-only">Abrir link {bookmark.title} em nova aba</span>
                <span>{bookmark.title}</span>
                <ExternalLink
                  aria-hidden="true"
                  className="ml-1 inline-block size-3 align-baseline text-muted-foreground opacity-70"
                />
              </a>
            </CardTitle>

            <CardDescription>
              <Badge
                variant="outline"
                className="max-w-full font-normal text-muted-foreground"
              >
                <span className="truncate">{bookmark.domain}</span>
              </Badge>
            </CardDescription>
          </div>
        </div>

        {(actions || bookmark.isFavorite) && (
          <CardAction>
            {actions ?? (
              <Star
                aria-label="Favorito"
                className="mt-0.5 size-4 shrink-0 fill-amber-400 text-amber-500"
              />
            )}
          </CardAction>
        )}
      </CardHeader>

      {bookmark.note && (
        <CardContent className="gap-0">
          <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
            {bookmark.note}
          </p>
        </CardContent>
      )}

      <CardFooter className="mt-auto flex-wrap justify-between gap-2 border-t border-border/60 pt-3">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {onCategoryClick ? (
            <button
              type="button"
              onClick={() => onCategoryClick(category?.id ?? null)}
              className="rounded-4xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <CategoryChip category={category} />
            </button>
          ) : (
            <CategoryChip category={category} />
          )}

          {visibleTags.map((tag) =>
            onTagClick ? (
              <button
                key={tag}
                type="button"
                onClick={() => onTagClick(tag)}
                className="rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <TagBadge name={tag} className="cursor-pointer px-1.5 py-0.5" />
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
        </div>

        <time
          dateTime={new Date(bookmark.createdAt).toISOString()}
          className="shrink-0 text-xs tabular-nums text-muted-foreground"
        >
          {formattedDate}
        </time>
      </CardFooter>
    </Card>
  )
}

function CategoryChip({ category }: { category: Category | null }) {
  if (!category) {
    return (
      <Badge variant="secondary" className="gap-1 font-normal text-muted-foreground">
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
      <span className="max-w-28 truncate">{category.name}</span>
    </Badge>
  )
}
