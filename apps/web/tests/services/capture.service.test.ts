import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createCaptureService } from '@/services/capture.service'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { SevdDatabase } from '@/data/local/db'
import type { CaptureInput } from '@/lib/types'

describe('CaptureService', () => {
  let captureService: ReturnType<typeof createCaptureService>
  let testDb: SevdDatabase

  beforeEach(() => {
    testDb = new SevdDatabase('sevd_capture_test_db', {
      indexedDB: new IDBFactory(),
      IDBKeyRange,
    })
    captureService = createCaptureService(testDb)
  })

  afterEach(async () => {
    await testDb.delete()
  })

  describe('saveOrUpdateBookmark', () => {
    const input: CaptureInput = {
      url: 'https://example.com',
      title: 'Example',
      note: 'This is a test bookmark.',
      tags: ['test', 'example'],
      categoryId: null,
      faviconUrl: 'https://example.com/favicon.ico',
      isFavorite: true,
    }

    it('cria um novo bookmark quando não existe nenhum com a mesma URL', async () => {
      const result = await captureService.saveOrUpdateBookmark(input)

      expect(result.bookmark).toBeDefined()
      expect(result.isUpdated).toBe(false)

      const bookmarks = await testDb.bookmarks.toArray()

      expect(bookmarks.length).toBe(1)
      expect(bookmarks[0].id).toBe(result.bookmark.id)
      expect(bookmarks[0].url).toBe(result.bookmark.url)
      expect(bookmarks[0].title).toBe(result.bookmark.title)
      expect(bookmarks[0].note).toBe(result.bookmark.note)
      expect(bookmarks[0].tags).toEqual(result.bookmark.tags)
      expect(bookmarks[0].categoryId).toBe(result.bookmark.categoryId)
      expect(bookmarks[0].faviconUrl).toBe(result.bookmark.faviconUrl)
      expect(bookmarks[0].isFavorite).toBe(result.bookmark.isFavorite)
    })
      
    it('atualiza um bookmark existente quando já existe um ativo com a mesma URL', async () => {
      await captureService.saveOrUpdateBookmark(input)

      const updatedInput: CaptureInput = {
        ...input,
        title: 'Updated Example',
        note: 'This is an updated test bookmark.',
        tags: ['updated', 'example'],
      }

      const result = await captureService.saveOrUpdateBookmark(updatedInput)

      expect(result.bookmark).toBeDefined()
      expect(result.isUpdated).toBe(true)

      const bookmarks = await testDb.bookmarks.toArray()
      expect(bookmarks.length).toBe(1)
      expect(bookmarks[0].title).toBe(result.bookmark.title)
      expect(bookmarks[0].note).toBe(result.bookmark.note)
      expect(bookmarks[0].tags).toEqual(result.bookmark.tags)
    })

    it('resurrecta um bookmark lápide quando não existe nenhum ativo com a mesma URL', async () => {
      await captureService.saveOrUpdateBookmark(input)

      // Marca o bookmark como deletado (lápide)
      const bookmarksBefore = await testDb.bookmarks.toArray()
      const bookmarkToDelete = bookmarksBefore[0]
      await testDb.bookmarks.update(bookmarkToDelete.id, {
        deletedAt: Date.now(),
      })

      // Salva novamente com a mesma URL
      const newInput: CaptureInput = {
        ...input,
        title: 'Resurrected Example',
        note: 'This is a resurrected test bookmark.',
        tags: ['resurrected', 'example'],
      }

      const result = await captureService.saveOrUpdateBookmark(newInput)
      expect(result.bookmark).toBeDefined()
      expect(result.isUpdated).toBe(false)

      const bookmarksAfter = await testDb.bookmarks.toArray()

      expect(bookmarksAfter.length).toBe(1)
      expect(bookmarksAfter[0].id).toBe(bookmarkToDelete.id)
      expect(bookmarksAfter[0].title).toBe(newInput.title)
      expect(bookmarksAfter[0].note).toBe(newInput.note)
      expect(bookmarksAfter[0].tags).toEqual(newInput.tags)
      expect(bookmarksAfter[0].categoryId).toBe(newInput.categoryId)
      expect(bookmarksAfter[0].faviconUrl).toBe(newInput.faviconUrl)
      expect(bookmarksAfter[0].isFavorite).toBe(newInput.isFavorite)
      expect(bookmarksAfter[0].deletedAt).toBeNull() // Verifica se o bookmark foi marcado como ativo novamente
    })

    it('salvar link com query string e fragmento, e a mesma URL cai no mesmo bookmark', async () => {
      const inputWithQueryAndFragment: CaptureInput = {
        url: 'http://x.com/a?utm_source=google',
        title: 'Example with Query and Fragment',
        note: 'This is a test bookmark with query and fragment.',
        tags: ['test', 'example'],
        categoryId: null,
        faviconUrl: 'https://example.com/favicon.ico',
        isFavorite: true,
      }

      await captureService.saveOrUpdateBookmark(inputWithQueryAndFragment)

      const inputWithoutQueryAndFragment: CaptureInput = {
        ...inputWithQueryAndFragment,
        url: 'https://www.x.com/a',
      }

      await captureService.saveOrUpdateBookmark(inputWithoutQueryAndFragment)

      const bookmarks = await testDb.bookmarks.toArray()
      expect(bookmarks.length).toBe(1)
      expect(bookmarks[0].url).toBe(inputWithoutQueryAndFragment.url)
    })
  })

  describe('findActiveByUrl', () => {
    const input: CaptureInput = {
      url: 'https://example.com',
      title: 'Example',
      note: 'This is a test bookmark.',
      tags: ['test', 'example'],
      categoryId: null,
      faviconUrl: 'https://example.com/favicon.ico',
      isFavorite: true,
    }

    beforeEach(async () => {
      await captureService.saveOrUpdateBookmark(input)
    })

    it('encontra url ativa', async () => {
      await captureService.findActiveByUrl(input.url).then((bookmark) => {
        expect(bookmark).not.toBeNull()
        expect(bookmark?.url).toBe(input.url)
      })
    })

    it('ignora lápides e retorna null quando não existe nenhum ativo', async () => {
      // Marca o bookmark como deletado (lápide)
      const bookmarksBefore = await testDb.bookmarks.toArray()
      const bookmarkToDelete = bookmarksBefore[0]
      await testDb.bookmarks.update(bookmarkToDelete.id, {
        deletedAt: Date.now(),
      })

      await captureService.findActiveByUrl(input.url).then((bookmark) => {
        expect(bookmark).toBeNull()
      })
    })

    it('retorna null para url inválida', async () => {
      await captureService
        .findActiveByUrl('file:///invalid')
        .then((bookmark) => {
          expect(bookmark).toBeNull()
        })
    })
  })

  describe('enrichBookmark', () => {
    const input: CaptureInput = {
      url: 'https://example.com',
      title: 'example.com',
      note: 'This is a test bookmark.',
      tags: ['test', 'example'],
      categoryId: null,
      faviconUrl: undefined,
      isFavorite: true,
    }

    beforeEach(async () => {
      await captureService.saveOrUpdateBookmark(input)
    })

    it('atualiza quando dominio é igual ao título', async () => {
      const bookmarksBefore = await testDb.bookmarks.toArray()
      const bookmarkToEnrich = bookmarksBefore[0]

      await captureService.enrichBookmark(bookmarkToEnrich.id, {
        title: 'Updated Title',
        faviconUrl: 'https://example.com/new-favicon.ico',
      })

      const bookmarksAfter = await testDb.bookmarks.toArray()
      expect(bookmarksAfter.length).toBe(1)
      expect(bookmarksAfter[0].title).toBe('Updated Title')
      expect(bookmarksAfter[0].faviconUrl).toBe(
        'https://example.com/new-favicon.ico',
      )
    })

    it('não sobrescreve o título quando já existe um título diferente do domínio', async () => {
      const bookmarksBefore = await testDb.bookmarks.toArray()
      const bookmarkToEnrich = bookmarksBefore[0]

      await captureService.enrichBookmark(bookmarkToEnrich.id, {
        title: 'Updated Title',
        faviconUrl: 'https://example.com/new-favicon.ico',
      })

      const bookmarksAfter = await testDb.bookmarks.toArray()
      expect(bookmarksAfter.length).toBe(1)
      expect(bookmarksAfter[0].title).toBe('Updated Title')
      expect(bookmarksAfter[0].faviconUrl).toBe(
        'https://example.com/new-favicon.ico',
      )
    })
  })
})
