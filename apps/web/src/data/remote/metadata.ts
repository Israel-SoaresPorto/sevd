import { isValidHttpUrl } from '@sevd/core'
import type { MetadataDTO } from '@sevd/core'

const DEFAULT_TIMEOUT_MS = 4000

export interface FetchMetadataOptions {
  signal?: AbortSignal
  timeoutMs?: number
}

function parseMetadataResponse(payload: unknown): MetadataDTO | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return null
  }

  const record = payload as Record<string, unknown>

  const title =
    typeof record.title === 'string' && record.title.trim().length > 0
      ? record.title.trim()
      : null

  if (!title) {
    return null
  }

  const finalUrl =
    typeof record.finalUrl === 'string' && isValidHttpUrl(record.finalUrl)
      ? record.finalUrl
      : null

  if (!finalUrl) {
    return null
  }

  const faviconUrl =
    typeof record.faviconUrl === 'string' && isValidHttpUrl(record.faviconUrl)
      ? record.faviconUrl
      : null

  return {
    title,
    faviconUrl,
    finalUrl,
  }
}

export function createMetadataClient(
  fetchImpl: typeof fetch = (...args) => globalThis.fetch(...args),
) {
  return {
    async fetchMetadata(
      rawUrl: string,
      options: FetchMetadataOptions = {},
    ): Promise<MetadataDTO | null> {
      const trimmedUrl = rawUrl.trim()
      if (!isValidHttpUrl(trimmedUrl)) {
        return null
      }

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return null
      }

      const { signal: externalSignal, timeoutMs = DEFAULT_TIMEOUT_MS } = options
      if (externalSignal?.aborted) {
        return null
      }

      const controller = new AbortController()
      const handleExternalAbort = () => controller.abort()

      externalSignal?.addEventListener('abort', handleExternalAbort, {
        once: true,
      })

      const timer = setTimeout(() => {
        controller.abort()
      }, timeoutMs)

      try {
        const endpoint = `/api/metadata?url=${encodeURIComponent(trimmedUrl)}`
        const response = await fetchImpl(endpoint, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        })

        if (!response.ok) {
          return null
        }

        const data: unknown = await response.json()
        return parseMetadataResponse(data)
      } catch {
        return null
      } finally {
        clearTimeout(timer)
        externalSignal?.removeEventListener('abort', handleExternalAbort)
      }
    },
  }
}

export const metadataClient = createMetadataClient()