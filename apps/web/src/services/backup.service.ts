import { createBookmarksRepository } from '@/data/local/repositories/bookmarks'
import { createCategoriesRepository } from '@/data/local/repositories/categories'
import { createPreferencesRepository } from '@/data/local/repositories/preferences'
import { db } from '@/data/local/db'
import type { SevdDatabase } from '@/data/local/db'
import type { BackupPayloadV1 } from '@sevd/core'
import { sanitizePayload, mergeBackup } from '@sevd/core'

export function createBackupService(database: SevdDatabase = db) {
  const bookmarkRepository = createBookmarksRepository(database)
  const categoryRepository = createCategoriesRepository(database)
  const preferencesRepository = createPreferencesRepository()

  const getDataToBackup = async () => {
    const bookmarks = await bookmarkRepository.listAll()
    const categories = await categoryRepository.listAll()

    return {
      bookmarks,
      categories,
    }
  }

  return {
    async exportBackupJson() {
      const { bookmarks, categories } = await getDataToBackup()

      const now = Date.now()
      const payload: BackupPayloadV1 = {
        version: 1,
        exportedAt: now,
        bookmarks,
        categories,
      }

      preferencesRepository.save({ lastBackupAt: now })

      return {
        payload,
        json: JSON.stringify(payload, null, 2),
      }
    },
    async exportBackupMarkdown() {
      const { bookmarks, categories } = await getDataToBackup()
      const activeBookmarks = bookmarks.filter((b) => b.deletedAt === null)
      const activeCategories = categories.filter((c) => c.deletedAt === null)

      const now = Date.now()
      const payload: BackupPayloadV1 = {
        version: 1,
        exportedAt: now,
        bookmarks,
        categories,
      }

      let markdown = `# Backup Exportado em ${new Date(now).toISOString()}\n\n`

      const inboxBookmarks = activeBookmarks.filter(
        (b) => b.categoryId === null,
      )

      if (inboxBookmarks.length > 0) {
        markdown += '## Caixa de Entrada\n\n'
        for (const bookmark of inboxBookmarks) {
          markdown += `- [${bookmark.title}](${bookmark.url})\n`
        }
        markdown += '\n'
      }

      for (const category of activeCategories) {
        markdown += `## ${category.name}\n\n`

        const categoryBookmarks = activeBookmarks.filter(
          (b) => b.categoryId === category.id,
        )
        for (const bookmark of categoryBookmarks) {
          markdown += `- [${bookmark.title}](${bookmark.url})\n`
        }
        markdown += '\n'
      }

      return {
        payload,
        markdown,
      }
    },
    async importBackupJson(rawJson: string) {
      let payload: BackupPayloadV1

      try {
        payload = JSON.parse(rawJson) as BackupPayloadV1
      } catch (error) {
        throw new Error('Falha ao analisar JSON de backup')
      }

      const { backupPayloadV1Schema } = await import('@sevd/core/backup-schema')

      const parsedPayload = backupPayloadV1Schema.safeParse(payload)

      if (!parsedPayload.success) {
        const firstIssue = parsedPayload.error.issues[0]
        const pathLabel =
          firstIssue && firstIssue.path.length > 0
            ? ` (${firstIssue.path.join('.')})`
            : ''
        const detail = firstIssue?.message
          ? `: ${firstIssue.message}${pathLabel}`
          : ''
        throw new Error(`JSON de backup inválido${detail}`)
      }

      const { payload: sanitizedPayload, report } = sanitizePayload(
        parsedPayload.data as BackupPayloadV1,
      )

      const result = await database.transaction(
        'rw',
        [database.bookmarks, database.categories],
        async () => {
          const local = await getDataToBackup()

          const mergeResult = mergeBackup(
            { bookmarks: local.bookmarks, categories: local.categories },
            {
              bookmarks: sanitizedPayload.bookmarks,
              categories: sanitizedPayload.categories,
            },
          )

          await Promise.all([
            bookmarkRepository.bulkPut(mergeResult.bookmarks),
            categoryRepository.bulkPut(mergeResult.categories),
          ])

          return {
            summary: mergeResult.summary,
            report: report,
          }
        },
      )

      return result
    },
  }
}

export const backupService = createBackupService(db)
