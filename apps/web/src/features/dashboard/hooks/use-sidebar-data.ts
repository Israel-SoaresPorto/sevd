import { useLiveQuery } from 'dexie-react-hooks'
import type { Category } from '@sevd/core'
import { bookmarkService } from '@/services/bookmark.service'
import { categoryService } from '@/services/category.service'
import type {
  SidebarCounts,
  SidebarTagItem,
} from '@/shared/components/layout/app-sidebar'

export interface SidebarDataDeps {
  bookmark: Pick<
    typeof bookmarkService,
    'getBookmarkCounts' | 'listActiveTags'
  >
  category: Pick<typeof categoryService, 'listActiveCategories'>
}

const DEFAULT_DEPS: SidebarDataDeps = {
  bookmark: bookmarkService,
  category: categoryService,
}

const EMPTY_COUNTS: SidebarCounts = {
  total: 0,
  inbox: 0,
  favorites: 0,
  categories: {},
}

export interface SidebarDataResult {
  counts: SidebarCounts
  categories: Category[]
  tags: SidebarTagItem[]
  isLoading: boolean
}

export function useSidebarData(
  deps: Partial<SidebarDataDeps> = {},
): SidebarDataResult {
  const bookmark = deps.bookmark ?? DEFAULT_DEPS.bookmark
  const category = deps.category ?? DEFAULT_DEPS.category

  const data = useLiveQuery(async () => {
    const rawCounts = await bookmark.getBookmarkCounts()
    const activeCategories = await category.listActiveCategories()
    const activeTags = await bookmark.listActiveTags()

    return {
      counts: {
        total: rawCounts.total,
        inbox: rawCounts.inboxCount,
        favorites: rawCounts.favoritesCount,
        categories: rawCounts.categoryCounts,
      } satisfies SidebarCounts,
      categories: activeCategories,
      tags: activeTags,
    }
  }, [bookmark, category])

  if (!data) {
    return {
      counts: EMPTY_COUNTS,
      categories: [],
      tags: [],
      isLoading: true,
    }
  }

  return {
    ...data,
    isLoading: false,
  }
}
