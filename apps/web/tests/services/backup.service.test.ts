import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { SevdDatabase } from '@/data/local/db'
import { createBackupService } from '@/services/backup.service'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { LIMITS } from '@sevd/core'
import type {
  BackupPayloadV1,
  Bookmark,
  Category,
  CategoryIcon,
  ColorToken,
  UserPreferences,
} from '@sevd/core'
import { PREFERENCES_STORAGE_KEY } from '#/data/local/repositories/preferences'

describe('BackupService', () => {
  let testDb: SevdDatabase
  let backupService: ReturnType<typeof createBackupService>
  let categories: Category[]
  let bookmarks: Bookmark[]

  beforeEach(async () => {
    testDb = new SevdDatabase('sevd_backup_test_db', {
      indexedDB: new IDBFactory(),
      IDBKeyRange,
    })
    backupService = createBackupService(testDb)

    await testDb.categories.bulkAdd([
      {
        id: 'category-1',
        name: 'Category 1',
        color: 'blue',
        icon: 'Folder',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deletedAt: null,
      },
      {
        id: 'category-2',
        name: 'Category 2',
        color: 'indigo',
        icon: 'Folder',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deletedAt: null,
      },
      {
        id: 'category-3',
        name: 'Category 3',
        color: 'violet',
        icon: 'Bookmark',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deletedAt: Date.now(), // Simulating a soft-deleted category
      },
    ])

    categories = await testDb.categories.toArray()

    await testDb.bookmarks.bulkAdd([
      {
        id: 'bookmark-1',
        url: 'https://example.com',
        normalizedUrl: 'https://example.com',
        title: 'Example',
        domain: 'example.com',
        faviconUrl: 'https://example.com/favicon.ico',
        categoryId: categories[0].id,
        note: 'Note for example bookmark',
        tags: ['tag1', 'tag2'],
        isFavorite: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deletedAt: null,
      },
      {
        id: 'bookmark-2',
        url: 'https://another-example.com',
        normalizedUrl: 'https://another-example.com',
        title: 'Another Example',
        domain: 'another-example.com',
        faviconUrl: 'https://another-example.com/favicon.ico',
        categoryId: categories[1].id,
        note: 'Note for another example bookmark',
        tags: ['tag3', 'tag4'],
        isFavorite: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deletedAt: Date.now(), // Simulating a soft-deleted bookmark
      },
      {
        id: 'bookmark-3',
        url: 'https://third-example.com',
        normalizedUrl: 'https://third-example.com',
        title: 'Third Example',
        domain: 'third-example.com',
        faviconUrl: 'https://third-example.com/favicon.ico',
        categoryId: null,
        note: 'Note for third example bookmark',
        tags: ['tag5'],
        isFavorite: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deletedAt: null,
      }
    ])

    bookmarks = await testDb.bookmarks.toArray()
  })

  afterEach(async () => {
    await testDb.close()
  })

  describe('exportBackupJson', () => {
    it('exporta corretamente os dados de backup em formato JSON', async () => {
      const { payload, json } = await backupService.exportBackupJson()
      expect(payload).toBeDefined()
      expect(() => JSON.parse(json)).not.toThrow()

      expect(payload.bookmarks.length).toBe(3)
      expect(payload.categories.length).toBe(3)
    })
    it('atualiza a preferência lastBackupAt após exportação', async () => {
      const { payload } = await backupService.exportBackupJson()

      const preferences = JSON.parse(
        localStorage.getItem(PREFERENCES_STORAGE_KEY) as string,
      ) as UserPreferences

      expect(preferences.lastBackupAt).toBe(payload.exportedAt)
    })
  })

  describe('exportBackupMarkdown', () => {
    it('exporta corretamente os dados de backup em formato Markdown', async () => {
      const { markdown } = await backupService.exportBackupMarkdown()
      expect(markdown).toBeDefined()
      expect(markdown).toContain('# Backup Exportado em')
      expect(markdown).toContain('## Caixa de Entrada')
      expect(markdown).toContain('## Category 1')
    })
    it('não inclui bookmarks que foram soft-deleted', async () => {
      const { markdown } = await backupService.exportBackupMarkdown()
      expect(markdown).not.toContain('- [Another Example](https://another-example.com)')
    })
    it('não inclui "Caixa de Entrada" quando não há bookmarks sem categoria', async () => {
      await testDb.bookmarks.update('bookmark-3', { categoryId: 'category-1' })  
      const { markdown } = await backupService.exportBackupMarkdown()
      expect(markdown).not.toContain('## Caixa de Entrada')
    })
  })

  describe('importBackupJson', () => {
    it('importa corretamente os dados de backup em formato JSON', async () => {
      const bookmarkToIgnore = {
        ...bookmarks.find((b) => b.id == 'bookmark-2'),
        updatedAt: Date.now() - 5000, // Simulating a later update time
      } as Bookmark
      const categoryToIgnore = {
        ...categories.find((c) => c.id == 'category-2'),
        updatedAt: Date.now() - 5000, // Simulating a later update time
      } as Category
      const dataToImport: BackupPayloadV1 = {
        version: 1,
        exportedAt: Date.now(),
        bookmarks: [
          bookmarkToIgnore,
          {
            id: 'bookmark-4',
            url: 'https://imported-example.com',
            normalizedUrl: 'https://imported-example.com',
            title: 'Imported Example',
            domain: 'imported-example.com',
            faviconUrl: 'https://imported-example.com/favicon.ico',
            categoryId: 'category-4',
            note: 'Note for imported example bookmark',
            tags: [],
            isFavorite: false,
            createdAt: Date.now(),
            updatedAt: Date.now(),
            deletedAt: null,
          },
          {
            id: 'bookmark-1',
            url: 'https://imported-example-2.com',
            normalizedUrl: 'https://imported-example-2.com',
            title: 'Imported Example 2',
            domain: 'imported-example-2.com',
            faviconUrl: 'https://imported-example-2.com/favicon.ico',
            categoryId: 'category-1',
            note: 'Note for imported example 2 bookmark',
            tags: ['imported'],
            isFavorite: false,
            createdAt: Date.now() + 1000, // Simulating a later creation time
            updatedAt: Date.now() + 2000, // Simulating a later update time
            deletedAt: null,
          },
          {
            id: 'bookmark-5',
            url: 'https://imported-example-3.com',
            normalizedUrl: 'https://imported-example-3.com',
            title: 'a'.repeat(LIMITS.TITLE_MAX_LENGTH + 1), // Simulating a title that exceeds the limit
            domain: 'imported-example-3.com',
            faviconUrl: 'https://imported-example-3.com/favicon.ico',
            categoryId: null,
            note: 'n'.repeat(LIMITS.NOTE_MAX_LENGTH + 1), // Simulating a note that exceeds the limit
            tags: ['imported', 'new', 'TEST', 'test', 'Test', 'More-test'], // Simulating tags that exceed the limit
            isFavorite: true,
            createdAt: Date.now(),
            updatedAt: Date.now(),
            deletedAt: null,
          },
          {
            id: 'bookmark-6',
            url: 'invalid-url',
            normalizedUrl: 'invalid-url',
            title: 'Invalid URL Bookmark',
            domain: 'invalid-url',
            faviconUrl: '',
            categoryId: null,
            note: '',
            tags: [],
            isFavorite: false,
            createdAt: Date.now(),
            updatedAt: Date.now(),
            deletedAt: null,
          },
        ],
        categories: [
          categoryToIgnore,
          {
            id: 'category-4',
            name: 'Imported Category',
            color: 'emerald',
            icon: 'Folder',
            createdAt: Date.now(),
            updatedAt: Date.now(),
            deletedAt: null,
          },
          {
            id: 'category-1',
            name: 'Updated Category Name',
            color: 'blue',
            icon: 'Folder',
            createdAt: Date.now(),
            updatedAt: Date.now() + 1000, // Simulating a later update time
            deletedAt: null,
          },
          {
            id: 'category-5',
            name: 't'.repeat(LIMITS.CATEGORY_NAME_MAX_LENGTH + 1), // Simulating a name that exceeds the limit
            color: 'not-a-color' as unknown as ColorToken, // Simulating an invalid color
            icon: 'Not an Icon' as unknown as CategoryIcon, // Simulating an invalid icon
            createdAt: Date.now(),
            updatedAt: Date.now(),
            deletedAt: null,
          },
        ],
      }

      const importResult = await backupService.importBackupJson(
        JSON.stringify(dataToImport),
      )

      expect(importResult.summary).toBeDefined()
      expect(importResult.summary.bookmarksCreated).toBe(2)
      expect(importResult.summary.bookmarksUpdated).toBe(1)
      expect(importResult.summary.bookmarksIgnored).toBe(1)
      expect(importResult.summary.categoriesCreated).toBe(2)
      expect(importResult.summary.categoriesUpdated).toBe(1)
      expect(importResult.summary.categoriesIgnored).toBe(1)

      expect(importResult.report).toBeDefined()
      expect(importResult.report.categoryNamesTruncated).toBe(1)
      expect(importResult.report.colorsNormalized).toBe(1)
      expect(importResult.report.iconsNormalized).toBe(1)
      expect(importResult.report.invalidUrlsDropped).toBe(1)
      expect(importResult.report.notesTruncated).toBe(1)
      expect(importResult.report.tagsNormalized).toBe(1)
      expect(importResult.report.titlesTruncated).toBe(1)
    })
    it('retorna sumário com ignorados ao importar mesmo backup novamente', async () => {
      const { json } = await backupService.exportBackupJson()
      const importResult = await backupService.importBackupJson(json)
      expect(importResult.summary.bookmarksCreated).toBe(0)
      expect(importResult.summary.bookmarksUpdated).toBe(0)
      expect(importResult.summary.bookmarksIgnored).toBe(3)
      expect(importResult.summary.categoriesCreated).toBe(0)
      expect(importResult.summary.categoriesUpdated).toBe(0)
      expect(importResult.summary.categoriesIgnored).toBe(3)
    })
    it('retorna erro ao importar backup com JSON inválido', async () => {
      const invalidJson = '{ invalid json }'
      await expect(
        backupService.importBackupJson(invalidJson),
      ).rejects.toThrow('Falha ao analisar JSON de backup')
    })
    it('retorna erro ao tentar importar backup com versão não suportada', async () => {
      const invalidVersionPayload = {
        version: 2,
        exportedAt: Date.now(),
        bookmarks: [],
        categories: [],
      }
      await expect(
        backupService.importBackupJson(JSON.stringify(invalidVersionPayload)),
      ).rejects.toThrow('JSON de backup inválido')
    })
    it('retorna erro ao tentar importar backup com payload inválido', async () => {
      const invalidPayload = {
        version: 1,
        exportedAt: "89778979",
        bookmarks: {},
        categories: {}
      }
      await expect(
        backupService.importBackupJson(JSON.stringify(invalidPayload)),
      ).rejects.toThrow('JSON de backup inválido')
    })
  })
})
