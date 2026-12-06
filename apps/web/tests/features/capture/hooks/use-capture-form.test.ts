import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Bookmark, Category, MetadataDTO } from '@sevd/core'
import { useCaptureForm } from '@/features/capture/hooks/use-capture-form'
import type { UseCaptureFormOptions } from '@/features/capture/hooks/use-capture-form'
import type { CaptureFormDeps, CaptureSavedResult } from '@/features/capture/types'

function createBookmark(overrides: Partial<Bookmark> = {}): Bookmark {
  const now = Date.now()
  return {
    id: 'bookmark-1',
    title: 'Example',
    url: 'https://example.com',
    normalizedUrl: 'https://example.com',
    domain: 'example.com',
    categoryId: null,
    faviconUrl: undefined,
    note: undefined,
    tags: [],
    isFavorite: false,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    ...overrides,
  }
}

function createCategory(overrides: Partial<Category> = {}): Category {
  const now = Date.now()
  return {
    id: 'cat-1',
    name: 'Leitura',
    color: 'blue',
    icon: 'Folder',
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

function createDeps(
  overrides: {
    capture?: Partial<CaptureFormDeps['capture']>
    category?: Partial<CaptureFormDeps['category']>
    bookmark?: Partial<CaptureFormDeps['bookmark']>
  } = {},
) {
  return {
    capture: {
      saveOrUpdateBookmark: vi.fn<CaptureFormDeps['capture']['saveOrUpdateBookmark']>(
        async (input) => ({
          bookmark: createBookmark({
            url: input.url,
            title: input.title,
            note: input.note,
            categoryId: input.categoryId ?? null,
            tags: input.tags ?? [],
            faviconUrl: input.faviconUrl,
            isFavorite: input.isFavorite ?? false,
          }),
          isUpdated: false,
        }),
      ),
      findActiveByUrl: vi.fn<CaptureFormDeps['capture']['findActiveByUrl']>(
        async () => null,
      ),
      enrichBookmark: vi.fn<CaptureFormDeps['capture']['enrichBookmark']>(
        async () => undefined,
      ),
      fetchMetadata: vi.fn<CaptureFormDeps['capture']['fetchMetadata']>(
        async () => null,
      ),
      ...overrides.capture,
    },
    category: {
      listActiveCategories: vi.fn<
        CaptureFormDeps['category']['listActiveCategories']
      >(async () => []),
      createCategory: vi.fn<CaptureFormDeps['category']['createCategory']>(
        async (name) => createCategory({ id: 'cat-new', name }),
      ),
      ...overrides.category,
    },
    bookmark: {
      listActiveTags: vi.fn<CaptureFormDeps['bookmark']['listActiveTags']>(
        async () => [],
      ),
      ...overrides.bookmark,
    },
  }
}

function createOptions(
  overrides: Partial<UseCaptureFormOptions> = {},
): UseCaptureFormOptions {
  return {
    mode: 'create',
    fetchMetadata: false,
    lookupDebounceMs: 0,
    onSaved: vi.fn(),
    deps: createDeps(),
    ...overrides,
  }
}

describe('useCaptureForm', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('aplica validação inline de URL apenas após markUrlTouched, diferenciando vazia e inválida', async () => {
    const deps = createDeps()
    const { result } = renderHook(() => useCaptureForm(createOptions({ deps })))

    await waitFor(() => {
      expect(deps.category.listActiveCategories).toHaveBeenCalled()
    })

    // Antes de tocar no campo, não exibe erro
    expect(result.current.urlError).toBeNull()
    expect(result.current.isUrlValid).toBe(false)
    expect(result.current.canSubmit).toBe(false)

    // Após tocar com URL vazia
    act(() => {
      result.current.markUrlTouched()
    })
    expect(result.current.urlError).toBe('Informe uma URL para salvar.')

    // URL sem http:// ou https://
    act(() => {
      result.current.setUrl('example.com')
    })
    expect(result.current.urlError).toBe(
      'Informe uma URL válida começando com http:// ou https://.',
    )
    expect(result.current.isUrlValid).toBe(false)

    // URL válida limpa o erro e libera submit
    act(() => {
      result.current.setUrl('https://example.com/artigo')
    })
    expect(result.current.urlError).toBeNull()
    expect(result.current.isUrlValid).toBe(true)
    expect(result.current.domain).toBe('example.com')
    expect(result.current.canSubmit).toBe(true)
  })

  it('submete com fallback de título para domain, nota undefined quando vazia, e aciona onSaved', async () => {
    vi.useFakeTimers()
    const metadataDeferred = createDeferred<MetadataDTO | null>()
    const onSaved = vi.fn()
    const savedBookmark = createBookmark({
      id: 'saved-1',
      url: 'https://example.com',
      normalizedUrl: 'https://example.com',
      title: 'example.com',
      domain: 'example.com',
      categoryId: 'cat-1',
      tags: ['dev'],
      isFavorite: true,
    })

    const deps = createDeps({
      capture: {
        fetchMetadata: vi.fn(() => metadataDeferred.promise),
        saveOrUpdateBookmark: vi.fn(async () => ({
          bookmark: savedBookmark,
          isUpdated: false,
        })),
      },
    })

    const { result, unmount } = renderHook(() =>
      useCaptureForm(
        createOptions({
          mode: 'external',
          initialValues: { url: '  https://example.com  ', note: '   ' },
          fetchMetadata: true,
          onSaved,
          deps,
        }),
      ),
    )

    // Dispara lookup + fetchMetadata em voo
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })

    expect(result.current.isFetchingMetadata).toBe(true)

    act(() => {
      result.current.setCategoryId('cat-1')
      result.current.setTags(['dev'])
      result.current.toggleFavorite()
    })

    const preventDefault = vi.fn()
    await act(async () => {
      await result.current.handleSubmit({ preventDefault })
    })

    expect(preventDefault).toHaveBeenCalledTimes(1)
    expect(deps.capture.saveOrUpdateBookmark).toHaveBeenCalledWith({
      url: 'https://example.com',
      title: 'example.com',
      note: undefined,
      categoryId: 'cat-1',
      tags: ['dev'],
      faviconUrl: undefined,
      isFavorite: true,
    })
    expect(onSaved).toHaveBeenCalledWith({
      bookmark: savedBookmark,
      isUpdated: false,
    })

    // Desmonta antes da resposta do metadata (Caso B deve continuar e enriquecer)
    unmount()

    await act(async () => {
      metadataDeferred.resolve({
        title: 'Título da Página',
        finalUrl: 'https://example.com',
        faviconUrl: 'https://example.com/favicon.ico',
      })
      await Promise.resolve()
    })

    expect(deps.capture.enrichBookmark).toHaveBeenCalledTimes(1)
    expect(deps.capture.enrichBookmark).toHaveBeenCalledWith('saved-1', {
      title: 'Título da Página',
      faviconUrl: 'https://example.com/favicon.ico',
    })
  })

  it('bloqueia salvamento quando a URL é inválida e marca urlTouched', async () => {
    const onSaved = vi.fn()
    const deps = createDeps()

    const { result } = renderHook(() =>
      useCaptureForm(
        createOptions({
          initialValues: { url: 'nao-e-url' },
          onSaved,
          deps,
        }),
      ),
    )

    await waitFor(() => {
      expect(deps.category.listActiveCategories).toHaveBeenCalled()
    })

    await act(async () => {
      await result.current.handleSubmit()
    })

    expect(deps.capture.saveOrUpdateBookmark).not.toHaveBeenCalled()
    expect(onSaved).not.toHaveBeenCalled()
    expect(result.current.urlError).toBe(
      'Informe uma URL válida começando com http:// ou https://.',
    )
  })

  it('bloqueia duplo clique enquanto isSubmitting é true', async () => {
    const saveDeferred = createDeferred<CaptureSavedResult>()
    const onSaved = vi.fn()
    const deps = createDeps({
      capture: {
        saveOrUpdateBookmark: vi.fn(() => saveDeferred.promise),
      },
    })

    const { result } = renderHook(() =>
      useCaptureForm(
        createOptions({
          initialValues: { url: 'https://example.com', title: 'Exemplo' },
          onSaved,
          deps,
        }),
      ),
    )

    await waitFor(() => {
      expect(deps.category.listActiveCategories).toHaveBeenCalled()
    })

    let firstSubmitPromise: Promise<void> | undefined
    act(() => {
      firstSubmitPromise = result.current.handleSubmit()
    })

    expect(result.current.isSubmitting).toBe(true)
    expect(result.current.canSubmit).toBe(false)

    // Segunda tentativa durante o envio em andamento deve ser ignorada
    await act(async () => {
      await result.current.handleSubmit()
    })

    expect(deps.capture.saveOrUpdateBookmark).toHaveBeenCalledTimes(1)

    const savedResult: CaptureSavedResult = {
      bookmark: createBookmark({ title: 'Exemplo' }),
      isUpdated: false,
    }

    await act(async () => {
      saveDeferred.resolve(savedResult)
      await firstSubmitPromise
    })

    expect(result.current.isSubmitting).toBe(false)
    expect(result.current.canSubmit).toBe(true)
    expect(onSaved).toHaveBeenCalledTimes(1)
    expect(onSaved).toHaveBeenCalledWith(savedResult)
  })

  it('exibe submitError, limpa marcação de URL salva e libera isSubmitting quando save falha', async () => {
    vi.useFakeTimers()
    let capturedSignal: AbortSignal | undefined
    const metadataDeferred = createDeferred<MetadataDTO | null>()
    const onSaved = vi.fn()

    const deps = createDeps({
      capture: {
        fetchMetadata: vi.fn((_url, options) => {
          capturedSignal = options?.signal
          return metadataDeferred.promise
        }),
        saveOrUpdateBookmark: vi.fn(async () => {
          throw new Error('IndexedDB write failed')
        }),
      },
    })

    const { result, unmount } = renderHook(() =>
      useCaptureForm(
        createOptions({
          mode: 'external',
          initialValues: { url: 'https://example.com' },
          fetchMetadata: true,
          onSaved,
          deps,
        }),
      ),
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })

    expect(capturedSignal?.aborted).toBe(false)

    await act(async () => {
      await result.current.handleSubmit()
    })

    expect(result.current.submitError).toBe(
      'Não foi possível salvar o link. Tente novamente.',
    )
    expect(result.current.isSubmitting).toBe(false)
    expect(onSaved).not.toHaveBeenCalled()

    // Como clearSavedMark foi chamado no erro, desmontar deve abortar o metadata em voo
    unmount()
    expect(capturedSignal?.aborted).toBe(true)
  })

  it('seleciona automaticamente o categoryId ao criar uma nova categoria', async () => {
    const created = createCategory({ id: 'cat-created', name: 'Estudos' })
    const deps = createDeps({
      category: {
        createCategory: vi.fn(async () => created),
      },
    })

    const { result } = renderHook(() => useCaptureForm(createOptions({ deps })))

    await waitFor(() => {
      expect(deps.category.listActiveCategories).toHaveBeenCalled()
    })

    expect(result.current.categoryId).toBeNull()

    await act(async () => {
      await result.current.handleCreateCategory('Estudos')
    })

    expect(deps.category.createCategory).toHaveBeenCalledWith('Estudos')
    expect(result.current.categoryId).toBe('cat-created')
    expect(result.current.categories).toContainEqual(created)
  })
})
