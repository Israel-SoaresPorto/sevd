import { useCallback, useEffect, useRef, useState } from 'react'
import { normalizeUrl } from '@sevd/core'
import type { Bookmark, MetadataDTO } from '@sevd/core'
import { captureService } from '@/services/capture.service'
import type { CaptureFormDeps } from '../types'

export type UrlEnrichmentDeps = Pick<
  CaptureFormDeps['capture'],
  'findActiveByUrl' | 'fetchMetadata' | 'enrichBookmark'
>

export interface UseUrlEnrichmentParams {
  url: string
  isUrlValid: boolean
  enabled: boolean
  fetchMetadata: boolean
  debounceMs: number
  needsTitle: boolean
  needsFavicon: boolean
  onExistingFound: (bookmark: Bookmark) => void
  onMetadata: (meta: MetadataDTO) => void
  deps?: UrlEnrichmentDeps
}

interface PendingMetadata {
  normalizedUrl: string
  promise: Promise<MetadataDTO | null>
  controller: AbortController
}

export function useUrlEnrichment({
  url,
  isUrlValid,
  enabled,
  fetchMetadata,
  debounceMs,
  needsTitle,
  needsFavicon,
  onExistingFound,
  onMetadata,
  deps = captureService,
}: UseUrlEnrichmentParams) {
  const [existingActive, setExistingActive] = useState<Bookmark | null>(null)
  const [isFetchingMetadata, setIsFetchingMetadata] = useState(false)

  const pendingMetadataRef = useRef<PendingMetadata | null>(null)
  const savedNormalizedUrlRef = useRef<string | null>(null)

  const latestRef = useRef({
    needsTitle,
    needsFavicon,
    onExistingFound,
    onMetadata,
  })
  latestRef.current = {
    needsTitle,
    needsFavicon,
    onExistingFound,
    onMetadata,
  }

  const abortPending = useCallback(() => {
    if (!pendingMetadataRef.current) return
    pendingMetadataRef.current.controller.abort()
    pendingMetadataRef.current = null
  }, [])

  useEffect(() => {
    if (!enabled) return

    if (!isUrlValid) {
      setExistingActive(null)
      setIsFetchingMetadata(false)
      abortPending()
      return
    }

    let cancelled = false
    const currentUrl = url.trim()
    const currentNormalizedUrl = normalizeUrl(currentUrl)

    const timer = setTimeout(() => {
      void (async () => {
        // Step 1: check active duplicate in IndexedDB
        const active = await deps.findActiveByUrl(currentUrl)
        if (cancelled) return

        if (active) {
          setExistingActive(active)
          setIsFetchingMetadata(false)
          latestRef.current.onExistingFound(active)
          return
        }

        setExistingActive(null)

        // Step 2: fetch metadata in background if allowed and still needed
        const { needsTitle: wantsTitle, needsFavicon: wantsFavicon } =
          latestRef.current
        if (!fetchMetadata || (!wantsTitle && !wantsFavicon)) {
          return
        }

        if (
          pendingMetadataRef.current &&
          pendingMetadataRef.current.normalizedUrl !== currentNormalizedUrl
        ) {
          abortPending()
        }

        const controller = new AbortController()
        setIsFetchingMetadata(true)

        const promise = deps.fetchMetadata(currentUrl, {
          signal: controller.signal,
        })

        pendingMetadataRef.current = {
          normalizedUrl: currentNormalizedUrl,
          promise,
          controller,
        }

        let meta: MetadataDTO | null
        try {
          meta = await promise
        } catch {
          if (!cancelled) {
            setIsFetchingMetadata(false)
          }
          return
        }

        if (cancelled) return

        setIsFetchingMetadata(false)
        if (!meta) return

        // Case A (API responded before save): let caller apply metadata
        latestRef.current.onMetadata(meta)
      })()
    }, debounceMs)

    return () => {
      cancelled = true
      clearTimeout(timer)

      // Case B: only abort if the user did NOT save this exact URL
      const pending = pendingMetadataRef.current
      if (
        pending &&
        pending.normalizedUrl === currentNormalizedUrl &&
        savedNormalizedUrlRef.current !== currentNormalizedUrl
      ) {
        abortPending()
      }
    }
  }, [
    url,
    isUrlValid,
    enabled,
    fetchMetadata,
    debounceMs,
    deps,
    abortPending,
  ])

  const markUrlSaved = useCallback((normalizedUrl: string) => {
    savedNormalizedUrlRef.current = normalizedUrl
  }, [])

  const clearSavedMark = useCallback(() => {
    savedNormalizedUrlRef.current = null
  }, [])

  const enrichAfterSave = useCallback(
    (bookmark: Bookmark) => {
      const pending = pendingMetadataRef.current
      if (!pending || pending.normalizedUrl !== bookmark.normalizedUrl) {
        return
      }

      void pending.promise
        .then((meta) => {
          if (!meta) return
          return deps.enrichBookmark(bookmark.id, {
            title: meta.title,
            faviconUrl: meta.faviconUrl,
          })
        })
        .catch(() => {})
    },
    [deps],
  )

  return {
    existingActive,
    isFetchingMetadata,
    markUrlSaved,
    clearSavedMark,
    enrichAfterSave,
  }
}
