import { createBookmarksRepository } from '@/data/local/repositories/bookmarks'
import type { SevdDatabase } from '@/data/local/db'
import { db } from '@/data/local/db'
import { matchesQuery, normalizeTag, normalizeText } from '@sevd/core'

export function createBookmarkService(database: SevdDatabase = db) {
  const bookmarkRepository = createBookmarksRepository(database)

  const getActiveBookmarks = async () => {
    const bookmarks = await bookmarkRepository.listAll()
    return bookmarks.filter((bookmark) => !bookmark.deletedAt)
  }

  return {
    async queryBookmarks({
      q,
      view,
      cat,
      tags,
      sortBy,
    }: {
      q?: string
      view?: 'inbox' | 'favorites'
      cat?: string
      tags?: string[]
      sortBy?: 'newest' | 'oldest' | 'alpha'
    }) {
      let activeBookmarks = await getActiveBookmarks()

      if (view || cat) {
        if (view === 'inbox') {
          activeBookmarks = activeBookmarks.filter(
            (bookmark) => !bookmark.categoryId,
          )
        } else if (view === 'favorites') {
          activeBookmarks = activeBookmarks.filter(
            (bookmark) => bookmark.isFavorite,
          )
        } else {
          activeBookmarks = activeBookmarks.filter(
            (bookmark) => bookmark.categoryId === cat,
          )
        }
      }

      if (tags) {
        const normalizedTags = tags.map(normalizeTag)

        activeBookmarks = activeBookmarks.filter((bookmark) =>
          normalizedTags.every((tag) => bookmark.tags.includes(tag)),
        )
      }

      if (q) {
        const normalizedQuery = normalizeText(q)

        activeBookmarks = activeBookmarks.filter(
          (bookmark) =>
            matchesQuery(bookmark.title, normalizedQuery) ||
            matchesQuery(bookmark.domain, normalizedQuery) ||
            matchesQuery(bookmark.note, normalizedQuery),
        )
      }

      if (sortBy) {
        activeBookmarks.sort((a, b) => {
          if (sortBy === 'newest') {
            return b.createdAt - a.createdAt
          } else if (sortBy === 'oldest') {
            return a.createdAt - b.createdAt
          } else if (sortBy === 'alpha') {
            return a.title.localeCompare(b.title, 'pt-BR', {
              sensitivity: 'base',
            })
          }
          return 0
        })
      }

      return activeBookmarks
    },
    async toggleFavorite(bookmarkId: string) {
      return await database.transaction('rw', database.bookmarks, async () => {
        const bookmark = await bookmarkRepository.getById(bookmarkId)
        if (!bookmark || bookmark.deletedAt !== null) {
          return null
        }

        await bookmarkRepository.update(bookmark.id, {
          isFavorite: !bookmark.isFavorite,
          updatedAt: Date.now(),
        })
      })
    },
    async softDelete(bookmarkId: string) {
      return await database.transaction('rw', database.bookmarks, async () => {
        const bookmark = await bookmarkRepository.getById(bookmarkId)

        if (!bookmark || bookmark.deletedAt !== null) {
          return null
        }

        const now = Date.now()
        await bookmarkRepository.update(bookmark.id, {
          deletedAt: now,
          updatedAt: now,
        })
      })
    },
    async undoDelete(bookmarkId: string) {
      return await database.transaction('rw', database.bookmarks, async () => {
        const bookmark = await bookmarkRepository.getById(bookmarkId)
        if (!bookmark || bookmark.deletedAt === null) {
          return null
        }
        await bookmarkRepository.update(bookmark.id, {
          deletedAt: null,
          updatedAt: Date.now(),
        })
      })
    },
    async listActiveTags() {
      const activeBookmarks = await getActiveBookmarks()

      const tagCounts: Map<string, number> = new Map()

      activeBookmarks.forEach((bookmark) => {
        bookmark.tags.forEach((tag) => {
          const normalizedTag = normalizeTag(tag)
          tagCounts.set(normalizedTag, (tagCounts.get(normalizedTag) || 0) + 1)
        })
      })

      const sortedTagCounts = Array.from(tagCounts.entries()).sort(
        (a, b) => b[1] - a[1],
      )

      const countedTags = sortedTagCounts.map(([tag, count]) => ({
        tag,
        count,
      }))

      return countedTags
    },
    async getBookmarkCounts() {
      const activeBookmarks = await getActiveBookmarks()

      const inboxCount = activeBookmarks.filter(
        (bookmark) => !bookmark.categoryId,
      ).length

      const favoritesCount = activeBookmarks.filter(
        (bookmark) => bookmark.isFavorite,
      ).length

      const categoryCounts: Record<string, number> = {}

      activeBookmarks.forEach((bookmark) => {
        if (bookmark.categoryId) {
          categoryCounts[bookmark.categoryId] =
            (categoryCounts[bookmark.categoryId] || 0) + 1
        }
      })

      return {
        total: activeBookmarks.length,
        inboxCount,
        favoritesCount,
        categoryCounts,
      }
    },
  }
}

export const bookmarkService = createBookmarkService(db)
