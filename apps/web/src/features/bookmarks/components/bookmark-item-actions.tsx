import type { Bookmark } from '@sevd/core'
import { Copy, MoreVertical, Pencil, Star, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/shared/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'

export interface BookmarkItemActionsProps {
  bookmark: Bookmark
  layout?: 'card' | 'row'
  onToggleFavorite: (bookmark: Bookmark) => void
  onCopyUrl: (bookmark: Bookmark) => void
  onEdit: (bookmark: Bookmark) => void
  onDelete: (bookmark: Bookmark) => void
}

export function BookmarkItemActions({
  bookmark,
  layout = 'card',
  onToggleFavorite,
  onCopyUrl,
  onEdit,
  onDelete,
}: BookmarkItemActionsProps) {
  const favoriteLabel = bookmark.isFavorite
    ? 'Remover dos favoritos'
    : 'Marcar como favorito'

  return (
    <div className="relative flex shrink-0 items-center gap-0.5">
      <div
        className={cn(
          'hidden items-center gap-0.5 transition-opacity [@media(hover:hover)]:inline-flex [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100',
          layout === 'card' &&
            'bg-card/95 ring-border/70 absolute top-1/2 right-full z-10 mr-1 -translate-y-1/2 rounded-md p-0.5 shadow-sm ring-1 backdrop-blur-xs [@media(hover:hover)]:pointer-events-none [@media(hover:hover)]:group-hover:pointer-events-auto [@media(hover:hover)]:group-focus-within:pointer-events-auto',
        )}
      >
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`Copiar URL do link ${bookmark.title}`}
          title="Copiar URL"
          onClick={() => onCopyUrl(bookmark)}
        >
          <Copy aria-hidden="true" className="size-4" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`Editar link ${bookmark.title}`}
          title="Editar link"
          onClick={() => onEdit(bookmark)}
        >
          <Pencil aria-hidden="true" className="size-4" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`Excluir link ${bookmark.title}`}
          title="Excluir link"
          onClick={() => onDelete(bookmark)}
          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 aria-hidden="true" className="size-4" />
        </Button>
      </div>

      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-pressed={bookmark.isFavorite}
        aria-label={favoriteLabel}
        title={favoriteLabel}
        onClick={() => onToggleFavorite(bookmark)}
        className="min-h-11 min-w-11 [@media(hover:hover)]:min-h-8 [@media(hover:hover)]:min-w-8"
      >
        <Star
          aria-hidden="true"
          className={cn(
            'size-4',
            bookmark.isFavorite
              ? 'fill-amber-400 text-amber-500'
              : 'text-muted-foreground',
          )}
        />
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Mais ações"
              className="min-h-11 min-w-11 [@media(hover:hover)]:hidden"
            />
          }
        >
          <MoreVertical aria-hidden="true" className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem
            className="min-h-11"
            onClick={() => onCopyUrl(bookmark)}
          >
            <Copy aria-hidden="true" className="size-4" />
            <span>Copiar URL</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            className="min-h-11"
            onClick={() => onEdit(bookmark)}
          >
            <Pencil aria-hidden="true" className="size-4" />
            <span>Editar</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            className="min-h-11"
            onClick={() => onDelete(bookmark)}
          >
            <Trash2 aria-hidden="true" className="size-4" />
            <span>Excluir</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
