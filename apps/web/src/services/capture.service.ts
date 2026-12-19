import type { CaptureInput } from '@/lib/types'
import { db } from '@/data/local/db'
import type { SevdDatabase } from '@/data/local/db'
import { createBookmarksRepository } from '@/data/local/repositories/bookmarks'
import { normalizeCaptureData } from '@/lib/capture'
import { isValidHttpUrl, normalizeUrl, LIMITS, truncateText } from '@sevd/core'
import type { Bookmark } from '@sevd/core'
import { metadataClient } from '@/data/remote/metadata'
import type { FetchMetadataOptions } from '@/data/remote/metadata'

export function createCaptureService(
  database: SevdDatabase = db,
  metadataFetcher = metadataClient,
) {
  const bookmarkRepository = createBookmarksRepository(database)
  let persistentStorageGranted = false

  async function ensurePersistentStorage() {
    if (persistentStorageGranted) {
      return
    }

    if (navigator.storage && navigator.storage.persist) {
      try {
        persistentStorageGranted = await navigator.storage.persist()
      } catch (error) {
        console.error('Erro ao solicitar armazenamento persistente:', error)
      }
    }
  }

  return {
    saveOrUpdateBookmark: async (input: CaptureInput) => {
      const normalizedData = normalizeCaptureData(input)

      const result = await database.transaction(
        'rw',
        database.bookmarks,
        async () => {
          const matches = await bookmarkRepository.findByNormalizedUrl(
            normalizedData.normalizedUrl,
          )

          const active = matches.find((b) => b.deletedAt === null)
          const tombstones = matches.filter((b) => b.deletedAt !== null)

          if (active) {
            // Atualiza o bookmark existente
            const updatedData: Bookmark = {
              ...active,
              ...normalizedData,
              updatedAt: Date.now(),
              deletedAt: null, // Garante que o bookmark ativo não seja marcado como deletado
            }

            await bookmarkRepository.put(updatedData)

            return {
              bookmark: updatedData,
              isUpdated: true,
            }
          } else if (!active && tombstones.length > 0) {
            // recupera o bookmark lápide mais recente e atualiza com os novos dados
            const latestTombstone = tombstones.reduce((latest, current) =>
              current.updatedAt > latest.updatedAt ? current : latest,
            )

            const extraIds = tombstones
              .filter((b) => b.id !== latestTombstone.id)
              .map((b) => b.id)

            if (extraIds.length > 0) {
              await bookmarkRepository.bulkDelete(extraIds)
            }

            const now = Date.now()
            const resurrected: Bookmark = {
              ...normalizedData,
              id: latestTombstone.id,
              normalizedUrl: normalizedData.normalizedUrl,
              createdAt: now,
              updatedAt: now,
              deletedAt: null, // Marca como ativo
            }

            await bookmarkRepository.put(resurrected)

            return {
              bookmark: resurrected,
              isUpdated: false,
            }
          } else {
            const now = Date.now()

            const newBookmark: Bookmark = {
              ...normalizedData,
              id: crypto.randomUUID(),
              normalizedUrl: normalizedData.normalizedUrl,
              createdAt: now,
              updatedAt: now,
              deletedAt: null,
            }

            // Cria um novo bookmark
            await bookmarkRepository.add(newBookmark)

            return {
              bookmark: newBookmark,
              isUpdated: false,
            }
          }
        },
      )

      await ensurePersistentStorage()

      return result
    },
    findActiveByUrl: async (rawUrl: string) => {
      if (!isValidHttpUrl(rawUrl)) {
        return null
      }

      const normalizedUrl = normalizeUrl(rawUrl)

      const matches =
        await bookmarkRepository.findByNormalizedUrl(normalizedUrl)

      return matches.find((b) => b.deletedAt === null) ?? null
    },
    enrichBookmark: async (
      id: string,
      metadata: { title: string | null; faviconUrl?: string | null },
    ) => {
      await database.transaction('rw', [database.bookmarks], async () => {
        const bookmark = await bookmarkRepository.getById(id)

        if (!bookmark || bookmark.deletedAt !== null) {
          return
        }

        const trimmedTitle = metadata.title?.trim()
        const nextTitle =
          trimmedTitle && bookmark.title === bookmark.domain
            ? truncateText(trimmedTitle, LIMITS.TITLE_MAX_LENGTH)
            : bookmark.title
        const nextFavicon =
          metadata.faviconUrl && !bookmark.faviconUrl
            ? metadata.faviconUrl
            : bookmark.faviconUrl

        if (
          nextTitle === bookmark.title &&
          nextFavicon === bookmark.faviconUrl
        ) {
          return
        }

        const updatedBookmark: Bookmark = {
          ...bookmark,
          title: nextTitle,
          faviconUrl: nextFavicon,
          updatedAt: Date.now(),
        }

        await bookmarkRepository.put(updatedBookmark)
      })
    },
    fetchMetadata: async (url: string, options?: FetchMetadataOptions) => {
      return await metadataFetcher.fetchMetadata(url, options)
    },
  }
}

export const captureService = createCaptureService(db, metadataClient)
