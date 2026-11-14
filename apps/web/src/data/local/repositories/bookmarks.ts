import type { Bookmark } from '@sevd/core'
import { db } from '../db'
import type { SevdDatabase } from '../db'

export function createBookmarksRepository(database: SevdDatabase = db) {
  const bookmarks = database.bookmarks

  return {
    async getById(id: string): Promise<Bookmark | undefined> {
      return await bookmarks.get(id)
    },
    async listAll(): Promise<Bookmark[]> {
      return await bookmarks.toArray()
    },
    async findByNormalizedUrl(normalizedUrl: string): Promise<Bookmark[]> {
      return await bookmarks
        .where('normalizedUrl')
        .equals(normalizedUrl)
        .toArray()
    },
    async findByCategoryId(categoryId: string): Promise<Bookmark[]> {
      return await bookmarks.where('categoryId').equals(categoryId).toArray()
    },
    async add(bookmark: Bookmark): Promise<void> {
      await bookmarks.add(bookmark)
    },
    async put(bookmark: Bookmark): Promise<void> {
      await bookmarks.put(bookmark)
    },
    async update(id: string, changes: Partial<Bookmark>): Promise<void> {
      await bookmarks.update(id, changes)
    },
    async bulkPut(bookmarksToAdd: Bookmark[]): Promise<void> {
      await bookmarks.bulkPut(bookmarksToAdd)
    },
    async bulkDelete(ids: string[]): Promise<void> {
      await bookmarks.bulkDelete(ids)
    },
    async remove(id: string): Promise<void> {
      await bookmarks.delete(id)
    },
  }
}
