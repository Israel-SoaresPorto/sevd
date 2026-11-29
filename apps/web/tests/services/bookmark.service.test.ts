import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { SevdDatabase } from '@/data/local/db'
import { createBookmarkService } from '@/services/bookmark.service'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'

describe('BookmarkService', () => {
  let testDb: SevdDatabase
  let bookmarkService: ReturnType<typeof createBookmarkService>

  beforeEach(async () => {
    testDb = new SevdDatabase('sevd_bookmark_test_db', {
      indexedDB: new IDBFactory(),
      IDBKeyRange,
    })
    bookmarkService = createBookmarkService(testDb)

    await testDb.bookmarks.bulkAdd([
      {
        id: '1',
        url: 'https://example.com',
        normalizedUrl: 'https://example.com',
        domain: 'example.com',
        title: 'Example',
        note: 'This is a test bookmark.',
        tags: ['test', 'example'],
        categoryId: 'some-cat',
        faviconUrl: 'https://example.com/favicon.ico',
        isFavorite: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deletedAt: null,
      },
      {
        id: '2',
        url: 'https://example.org',
        normalizedUrl: 'https://example.org',
        domain: 'example.org',
        title: 'Example Org',
        note: 'This is another test bookmark.',
        tags: ['test', 'org'],
        categoryId: null,
        faviconUrl: 'https://example.org/favicon.ico',
        isFavorite: false,
        createdAt: Date.now() + 1000, // Ensure different timestamps for sorting tests
        updatedAt: Date.now() + 2000,
        deletedAt: null,
      },
      {
        id: '3',
        url: 'https://example.net',
        normalizedUrl: 'https://example.net',
        domain: 'example.net',
        title: 'Example Net',
        note: 'This is yet another test bookmark.',
        tags: ['test', 'net'],
        categoryId: 'some-cat',
        faviconUrl: 'https://example.net/favicon.ico',
        isFavorite: true,
        createdAt: Date.now() + 3000, // Ensure different timestamps for sorting tests
        updatedAt: Date.now() + 4000,
        deletedAt: Date.now(), // This bookmark is soft-deleted
      },
    ])
  })

  afterEach(async () => {
    await testDb.delete()
  })

  describe('queryBookmarks', () => {
    it('retorna apenas os bookmarks ativos quando não há filtros aplicados', async () => {
      const result = await bookmarkService.queryBookmarks({})
      expect(result.length).toBe(2)
      expect(result.every((bookmark) => bookmark.deletedAt === null)).toBe(true)
    })
    it('retorna apenas os bookmarks ativos que correspondem à view especificada', async () => {
      const result = await bookmarkService.queryBookmarks({ view: 'favorites' })
      expect(result.length).toBe(1)
      expect(result[0].isFavorite).toBe(true)

      const inboxResult = await bookmarkService.queryBookmarks({
        view: 'inbox',
      })
      expect(inboxResult.length).toBe(1)
      expect(inboxResult.every((bookmark) => !bookmark.categoryId)).toBe(true)
    })
    it('retorna apenas os bookmarks ativos que correspondem à categoria especificada', async () => {
      const result = await bookmarkService.queryBookmarks({ cat: 'some-cat' })
      expect(result.length).toBe(1)
    })
    it('retorna apenas os bookmarks ativos que correspondem às tags especificadas', async () => {
      const result = await bookmarkService.queryBookmarks({
        tags: ['test'],
      })
      expect(result.length).toBe(2)

      const resultWithMultipleTags = await bookmarkService.queryBookmarks({
        tags: ['test', 'example'],
      })
      expect(resultWithMultipleTags.length).toBe(1)

      const resultWithNonMatchingTags = await bookmarkService.queryBookmarks({
        tags: ['nonexistent'],
      })
      expect(resultWithNonMatchingTags.length).toBe(0)
    })
    it('retorna apenas os bookmarks ativos que correspondem à consulta de pesquisa', async () => {
      const result = await bookmarkService.queryBookmarks({ q: 'example' })
      expect(result.length).toBe(2)

      const resultWithTitleQuery = await bookmarkService.queryBookmarks({
        q: 'Example Org',
      })
      expect(resultWithTitleQuery.length).toBe(1)

      const resultWithUrlQuery = await bookmarkService.queryBookmarks({
        q: 'example',
      })
      expect(resultWithUrlQuery.length).toBe(2)

      const resultWithNoteQuery = await bookmarkService.queryBookmarks({
        q: 'another test',
      })
      expect(resultWithNoteQuery.length).toBe(1)

      const resultWithNonMatchingQuery = await bookmarkService.queryBookmarks({
        q: 'nonexistent',
      })
      expect(resultWithNonMatchingQuery.length).toBe(0)
    })
    it('retorna apenas os bookmarks ativos que correspondem à ordenação especificada', async () => {
      const resultNewest = await bookmarkService.queryBookmarks({
        sortBy: 'newest',
      })
      expect(resultNewest.length).toBe(2)
      expect(resultNewest[0].createdAt).toBeGreaterThanOrEqual(
        resultNewest[1].createdAt,
      )

      const resultOldest = await bookmarkService.queryBookmarks({
        sortBy: 'oldest',
      })
      expect(resultOldest.length).toBe(2)
      expect(resultOldest[0].createdAt).toBeLessThanOrEqual(
        resultOldest[1].createdAt,
      )

      const resultAlpha = await bookmarkService.queryBookmarks({
        sortBy: 'alpha',
      })
      expect(resultAlpha.length).toBe(2)
      expect(
        resultAlpha[0].title.localeCompare(resultAlpha[1].title),
      ).toBeLessThanOrEqual(0)
    })
    it('retorna apenas os bookmarks ativos que correspondem a todos os filtros aplicados', async () => {
      const result = await bookmarkService.queryBookmarks({
        view: 'favorites',
        cat: 'some-cat',
        tags: ['test', 'example'],
        q: 'Example',
        sortBy: 'newest',
      })
      expect(result.length).toBe(1)
      expect(result[0].isFavorite).toBe(true)
      expect(result[0].categoryId).toBe('some-cat')
      expect(result[0].tags).toContain('test')
      expect(result[0].tags).toContain('example')
      expect(result[0].title).toContain('Example')
    })
  })

  describe('getBookmarkCounts', () => {
    it('retorna contagens corretas de bookmarks ativos', async () => {
      const counts = await bookmarkService.getBookmarkCounts()
      expect(counts.total).toBe(2)
      expect(counts.inboxCount).toBe(1)
      expect(counts.favoritesCount).toBe(1)
      expect(counts.categoryCounts).toEqual({ 'some-cat': 1 })
    })
  })

  describe('listActiveTags', () => {
    it('retorna apenas as tags de bookmarks ativos com suas contagens', async () => {
      const tags = await bookmarkService.listActiveTags()

      expect(tags.length).toBe(3)
      expect(tags).toEqual(
        expect.arrayContaining([
          { tag: 'test', count: 2 },
          { tag: 'example', count: 1 },
          { tag: 'org', count: 1 },
        ]),
      )
    })
  })

  describe('toggleFavorite', () => {
    it('alterna o status de favorito de um bookmark ativo', async () => {
      const bookmarkId = '2'
      const initialBookmark = await testDb.bookmarks.get(bookmarkId)
      expect(initialBookmark?.isFavorite).toBe(false)

      await bookmarkService.toggleFavorite(bookmarkId)

      const updatedBookmark = await testDb.bookmarks.get(bookmarkId)
      expect(updatedBookmark?.isFavorite).toBe(true)

      await bookmarkService.toggleFavorite(bookmarkId)

      const revertedBookmark = await testDb.bookmarks.get(bookmarkId)
      expect(revertedBookmark?.isFavorite).toBe(false)
    })
  })

  describe('softDelete', () => {
    it('marca um bookmark como excluído', async () => {
      const bookmarkId = '2'
      const initialBookmark = await testDb.bookmarks.get(bookmarkId)
      expect(initialBookmark?.deletedAt).toBeNull()

      await bookmarkService.softDelete(bookmarkId)

      const updatedBookmark = await testDb.bookmarks.get(bookmarkId)
      expect(updatedBookmark?.deletedAt).not.toBeNull()
    })
  })

  describe('undoDelete', () => {
    it('desfaz a exclusão de um bookmark', async () => {
      const bookmarkId = '3'
      const initialBookmark = await testDb.bookmarks.get(bookmarkId)
      expect(initialBookmark?.deletedAt).not.toBeNull()

      await bookmarkService.undoDelete(bookmarkId)

      const updatedBookmark = await testDb.bookmarks.get(bookmarkId)
      expect(updatedBookmark?.deletedAt).toBeNull()
    })
  })
})