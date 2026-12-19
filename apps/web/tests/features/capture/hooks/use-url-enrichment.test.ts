import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Bookmark, MetadataDTO } from '@sevd/core'
import { useUrlEnrichment } from '@/features/capture/hooks/use-url-enrichment'
import type {
  UrlEnrichmentDeps,
  UseUrlEnrichmentParams,
} from '@/features/capture/hooks/use-url-enrichment'

function createBookmark(overrides: Partial<Bookmark> = {}): Bookmark {
  const now = Date.now()
  return {
    id: 'bookmark-1',
    title: 'Example',
    url: 'https://example.com',
    normalizedUrl: 'https://example.com',
    domain: 'example.com',
    categoryId: 'category-1',
    faviconUrl: 'https://example.com/favicon.ico',
    note: 'Example note',
    tags: ['example'],
    isFavorite: false,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    ...overrides,
  }
}

function createDeferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function createDeps(overrides: Partial<UrlEnrichmentDeps> = {}) {
  return {
    findActiveByUrl: vi.fn<UrlEnrichmentDeps['findActiveByUrl']>(
      async () => null,
    ),
    fetchMetadata: vi.fn<UrlEnrichmentDeps['fetchMetadata']>(async () => null),
    enrichBookmark: vi.fn<UrlEnrichmentDeps['enrichBookmark']>(
      async () => undefined,
    ),
    ...overrides,
  }
}

function createParams(
  overrides: Partial<UseUrlEnrichmentParams> = {},
): UseUrlEnrichmentParams {
  return {
    url: 'https://example.com',
    isUrlValid: true,
    enabled: true,
    fetchMetadata: true,
    debounceMs: 250,
    needsTitle: true,
    needsFavicon: true,
    onExistingFound: vi.fn(),
    onMetadata: vi.fn(),
    deps: createDeps(),
    ...overrides,
  }
}

describe('useUrlEnrichment', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('não executa requisições quando enabled é false', async () => {
    vi.useFakeTimers()
    const deps = createDeps()

    const { result } = renderHook(() =>
      useUrlEnrichment(createParams({ enabled: false, deps })),
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(500)
    })

    expect(deps.findActiveByUrl).not.toHaveBeenCalled()
    expect(deps.fetchMetadata).not.toHaveBeenCalled()
    expect(result.current.existingActive).toBeNull()
    expect(result.current.isFetchingMetadata).toBe(false)
  })

  it('não executa lookup quando URL é inválida e aborta requisição anterior ao invalidar', async () => {
    vi.useFakeTimers()
    let capturedSignal: AbortSignal | undefined
    const pendingMeta = createDeferred<MetadataDTO | null>()
    const deps = createDeps({
      fetchMetadata: vi.fn((_url, options) => {
        capturedSignal = options?.signal
        return pendingMeta.promise
      }),
    })

    const { result, rerender } = renderHook(
      (props: Partial<UseUrlEnrichmentParams>) =>
        useUrlEnrichment(createParams({ deps, ...props })),
      {
        initialProps: { url: 'https://example.com', isUrlValid: true },
      },
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(250)
    })

    expect(result.current.isFetchingMetadata).toBe(true)
    expect(capturedSignal?.aborted).toBe(false)

    act(() => {
      rerender({ url: 'invalid-url', isUrlValid: false })
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(500)
    })

    expect(capturedSignal?.aborted).toBe(true)
    expect(result.current.isFetchingMetadata).toBe(false)
    expect(result.current.existingActive).toBeNull()
    expect(deps.findActiveByUrl).toHaveBeenCalledTimes(1)
  })

  it('respeita debounce configurado e executa imediatamente com 0 (modo external)', async () => {
    vi.useFakeTimers()
    const deps = createDeps()

    const { rerender } = renderHook(
      (props: Partial<UseUrlEnrichmentParams>) =>
        useUrlEnrichment(createParams({ deps, debounceMs: 250, ...props })),
      {
        initialProps: { url: 'https://example.com' },
      },
    )

    act(() => {
      rerender({ url: 'https://example.com/updated' })
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(249)
    })

    expect(deps.findActiveByUrl).not.toHaveBeenCalled()
    expect(deps.fetchMetadata).not.toHaveBeenCalled()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
    })

    expect(deps.findActiveByUrl).toHaveBeenCalledTimes(1)
    expect(deps.findActiveByUrl).toHaveBeenCalledWith(
      'https://example.com/updated',
    )
    expect(deps.fetchMetadata).toHaveBeenCalledTimes(1)

    // Modo external (debounceMs = 0)
    const externalDeps = createDeps()
    renderHook(() =>
      useUrlEnrichment(
        createParams({
          url: 'https://external.example.com',
          debounceMs: 0,
          deps: externalDeps,
        }),
      ),
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })

    expect(externalDeps.findActiveByUrl).toHaveBeenCalledWith(
      'https://external.example.com',
    )
    expect(externalDeps.fetchMetadata).toHaveBeenCalledWith(
      'https://external.example.com',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
  })

  it('detecta bookmark "Já salvo", define existingActive, chama onExistingFound e não busca metadados', async () => {
    vi.useFakeTimers()
    const existingBookmark = createBookmark()
    const onExistingFound = vi.fn()
    const onMetadata = vi.fn()
    const deps = createDeps({
      findActiveByUrl: vi.fn(async () => existingBookmark),
    })

    const { result } = renderHook(() =>
      useUrlEnrichment(
        createParams({
          url: existingBookmark.url,
          onExistingFound,
          onMetadata,
          deps,
        }),
      ),
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(250)
    })

    expect(deps.findActiveByUrl).toHaveBeenCalledWith(existingBookmark.url)
    expect(result.current.existingActive).toEqual(existingBookmark)
    expect(result.current.isFetchingMetadata).toBe(false)
    expect(onExistingFound).toHaveBeenCalledWith(existingBookmark)
    expect(deps.fetchMetadata).not.toHaveBeenCalled()
    expect(onMetadata).not.toHaveBeenCalled()
  })

  it('consulta findActiveByUrl mas não busca metadados quando fetchMetadata é false', async () => {
    vi.useFakeTimers()
    const deps = createDeps()

    const { result } = renderHook(() =>
      useUrlEnrichment(createParams({ fetchMetadata: false, deps })),
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(250)
    })

    expect(deps.findActiveByUrl).toHaveBeenCalledWith('https://example.com')
    expect(deps.fetchMetadata).not.toHaveBeenCalled()
    expect(result.current.isFetchingMetadata).toBe(false)
  })

  it('não busca metadados quando needsTitle e needsFavicon são ambos false', async () => {
    vi.useFakeTimers()
    const deps = createDeps()

    const { result } = renderHook(() =>
      useUrlEnrichment(
        createParams({
          needsTitle: false,
          needsFavicon: false,
          deps,
        }),
      ),
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(250)
    })

    expect(deps.findActiveByUrl).toHaveBeenCalledWith('https://example.com')
    expect(deps.fetchMetadata).not.toHaveBeenCalled()
    expect(result.current.isFetchingMetadata).toBe(false)
  })

  it('sinaliza isFetchingMetadata durante a busca, chama onMetadata e encerra carregamento', async () => {
    vi.useFakeTimers()
    const deferred = createDeferred<MetadataDTO | null>()
    const onMetadata = vi.fn()
    const meta: MetadataDTO = {
      title: 'Example Title',
      finalUrl: 'https://example.com',
      faviconUrl: 'https://example.com/favicon.ico',
    }
    const deps = createDeps({
      fetchMetadata: vi.fn(() => deferred.promise),
    })

    const { result } = renderHook(() =>
      useUrlEnrichment(createParams({ onMetadata, deps })),
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(250)
    })

    expect(result.current.isFetchingMetadata).toBe(true)
    expect(deps.fetchMetadata).toHaveBeenCalledWith(
      'https://example.com',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )

    await act(async () => {
      deferred.resolve(meta)
      await deferred.promise
    })

    expect(result.current.isFetchingMetadata).toBe(false)
    expect(onMetadata).toHaveBeenCalledTimes(1)
    expect(onMetadata).toHaveBeenCalledWith(meta)
  })

  it('aborta a requisição em voo quando a URL normalizada muda', async () => {
    vi.useFakeTimers()
    const signals: AbortSignal[] = []
    const firstDeferred = createDeferred<MetadataDTO | null>()
    const secondDeferred = createDeferred<MetadataDTO | null>()

    const deps = createDeps({
      fetchMetadata: vi.fn((url, options) => {
        if (options?.signal) {
          signals.push(options.signal)
        }
        return url === 'https://example.com'
          ? firstDeferred.promise
          : secondDeferred.promise
      }),
    })

    const { rerender } = renderHook(
      ({ url }: { url: string }) =>
        useUrlEnrichment(createParams({ url, deps })),
      {
        initialProps: { url: 'https://example.com' },
      },
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(250)
    })

    expect(signals).toHaveLength(1)
    expect(signals[0].aborted).toBe(false)

    act(() => {
      rerender({ url: 'https://example.com/updated' })
    })

    expect(signals[0].aborted).toBe(true)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(250)
    })

    expect(signals).toHaveLength(2)
    expect(signals[1].aborted).toBe(false)
    expect(deps.fetchMetadata).toHaveBeenLastCalledWith(
      'https://example.com/updated',
      expect.objectContaining({ signal: signals[1] }),
    )
  })

  it('não aborta ao desmontar após markUrlSaved e enriquece o bookmark via enrichAfterSave', async () => {
    vi.useFakeTimers()
    let capturedSignal: AbortSignal | undefined
    const deferred = createDeferred<MetadataDTO | null>()
    const savedBookmark = createBookmark({
      id: 'saved-1',
      url: 'https://example.com',
      normalizedUrl: 'https://example.com',
      title: 'example.com',
      faviconUrl: undefined,
    })

    const deps = createDeps({
      fetchMetadata: vi.fn((_url, options) => {
        capturedSignal = options?.signal
        return deferred.promise
      }),
    })

    const { result, unmount } = renderHook(() =>
      useUrlEnrichment(createParams({ url: savedBookmark.url, deps })),
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(250)
    })

    expect(capturedSignal?.aborted).toBe(false)

    act(() => {
      result.current.markUrlSaved(savedBookmark.normalizedUrl)
      result.current.enrichAfterSave(savedBookmark)
    })

    unmount()

    expect(capturedSignal?.aborted).toBe(false)

    await act(async () => {
      deferred.resolve({
        title: 'Título Enriquecido',
        finalUrl: 'https://example.com',
        faviconUrl: 'https://example.com/favicon.ico',
      })
      await Promise.resolve()
    })

    expect(deps.enrichBookmark).toHaveBeenCalledTimes(1)
    expect(deps.enrichBookmark).toHaveBeenCalledWith('saved-1', {
      title: 'Título Enriquecido',
      faviconUrl: 'https://example.com/favicon.ico',
    })
  })

  it('aborta ao desmontar quando clearSavedMark limpa a marcação de URL salva', async () => {
    vi.useFakeTimers()
    let capturedSignal: AbortSignal | undefined
    const deferred = createDeferred<MetadataDTO | null>()

    const deps = createDeps({
      fetchMetadata: vi.fn((_url, options) => {
        capturedSignal = options?.signal
        return deferred.promise
      }),
    })

    const { result, unmount } = renderHook(() =>
      useUrlEnrichment(createParams({ deps })),
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(250)
    })

    act(() => {
      result.current.markUrlSaved('https://example.com')
      result.current.clearSavedMark()
    })

    unmount()

    expect(capturedSignal?.aborted).toBe(true)
  })

  it('absorve silenciosamente rejeições de fetchMetadata e enrichBookmark', async () => {
    vi.useFakeTimers()
    const savedBookmark = createBookmark({
      id: 'saved-2',
      url: 'https://example.com',
      normalizedUrl: 'https://example.com',
    })

    // 1. Rejeição em fetchMetadata
    const fetchDeferred = createDeferred<MetadataDTO | null>()
    const fetchRejectDeps = createDeps({
      fetchMetadata: vi.fn(() => fetchDeferred.promise),
    })

    const first = renderHook(() =>
      useUrlEnrichment(
        createParams({ url: savedBookmark.url, deps: fetchRejectDeps }),
      ),
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(250)
    })

    act(() => {
      first.result.current.markUrlSaved(savedBookmark.normalizedUrl)
      first.result.current.enrichAfterSave(savedBookmark)
    })
    first.unmount()

    await act(async () => {
      fetchDeferred.reject(new Error('network error'))
      await Promise.resolve()
    })

    expect(fetchRejectDeps.enrichBookmark).not.toHaveBeenCalled()

    // 2. Rejeição em enrichBookmark
    const enrichDeferred = createDeferred<MetadataDTO | null>()
    const enrichRejectDeps = createDeps({
      fetchMetadata: vi.fn(() => enrichDeferred.promise),
      enrichBookmark: vi.fn(async () => {
        throw new Error('indexeddb error')
      }),
    })

    const second = renderHook(() =>
      useUrlEnrichment(
        createParams({ url: savedBookmark.url, deps: enrichRejectDeps }),
      ),
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(250)
    })

    act(() => {
      second.result.current.markUrlSaved(savedBookmark.normalizedUrl)
      second.result.current.enrichAfterSave(savedBookmark)
    })
    second.unmount()

    await act(async () => {
      enrichDeferred.resolve({
        title: 'Example Title',
        finalUrl: 'https://example.com',
        faviconUrl: 'https://example.com/favicon.ico',
      })
      await Promise.resolve()
    })

    expect(enrichRejectDeps.enrichBookmark).toHaveBeenCalledTimes(1)
  })
})
