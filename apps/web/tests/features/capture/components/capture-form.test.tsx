import { act, render, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Bookmark, Category, MetadataDTO } from '@sevd/core'
import { CaptureForm } from '@/features/capture/components/capture-form'
import type {
  CaptureFormDeps,
  CaptureSavedResult,
} from '@/features/capture/types'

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
): CaptureFormDeps {
  return {
    capture: {
      saveOrUpdateBookmark: vi.fn<
        CaptureFormDeps['capture']['saveOrUpdateBookmark']
      >(async (input) => ({
        bookmark: createBookmark({
          url: input.url,
          title: input.title,
          note: input.note,
          categoryId: input.categoryId,
          tags: input.tags,
          faviconUrl: input.faviconUrl,
          isFavorite: input.isFavorite,
        }),
        isUpdated: false,
      })),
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
      >(async () => [createCategory()]),
      createCategory: vi.fn<CaptureFormDeps['category']['createCategory']>(
        async (name) => ({
          ...createCategory({ id: 'cat-new', name }),
          deletedAt: null,
        }),
      ),
      ...overrides.category,
    },
    bookmark: {
      listActiveTags: vi.fn<CaptureFormDeps['bookmark']['listActiveTags']>(
        async () => [{ tag: 'react', count: 2 }],
      ),
      ...overrides.bookmark,
    },
  }
}

describe('CaptureForm', () => {
  it('mantém o botão Salvar habilitado imediatamente mesmo com /api/metadata pendente e salva com domínio (Caso B)', async () => {
    const user = userEvent.setup()
    const deferred = createDeferred<MetadataDTO | null>()
    const onSaved = vi.fn<(result: CaptureSavedResult) => void>()
    const deps = createDeps({
      capture: {
        fetchMetadata: vi.fn(() => deferred.promise),
      },
    })

    const { getByRole, findByText } = render(
      <CaptureForm
        mode="external"
        initialValues={{ url: 'https://example.com' }}
        onSaved={onSaved}
        deps={deps}
      />,
    )

    expect(await findByText('Buscando título da página...')).toBeInTheDocument()

    const submitButton = getByRole('button', { name: 'Salvar Link' })
    expect(submitButton).toBeEnabled()

    await user.click(submitButton)

    await waitFor(() => {
      expect(deps.capture.saveOrUpdateBookmark).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'https://example.com',
          title: 'example.com',
        }),
      )
    })
    expect(onSaved).toHaveBeenCalledTimes(1)

    await act(async () => {
      deferred.resolve({
        title: 'Título Tardio',
        faviconUrl: 'https://example.com/favicon.ico',
        finalUrl: 'https://example.com',
      })
      await deferred.promise
    })

    await waitFor(() => {
      expect(deps.capture.enrichBookmark).toHaveBeenCalledWith('bookmark-1', {
        title: 'Título Tardio',
        faviconUrl: 'https://example.com/favicon.ico',
      })
    })
  })

  it('mantém o texto digitado pelo usuário quando /api/metadata responde depois (isTitleDirty)', async () => {
    const user = userEvent.setup()
    const deferred = createDeferred<MetadataDTO | null>()
    const deps = createDeps({
      capture: {
        fetchMetadata: vi.fn(() => deferred.promise),
      },
    })

    const { getByLabelText, findByText } = render(
      <CaptureForm
        mode="external"
        initialValues={{ url: 'https://example.com' }}
        onSaved={vi.fn()}
        deps={deps}
      />,
    )

    await findByText('Buscando título da página...')

    const titleInput = getByLabelText('Título')
    await user.type(titleInput, 'Meu Título Personalizado')

    await act(async () => {
      deferred.resolve({
        title: 'Título da Página Remota',
        faviconUrl: 'https://example.com/favicon.ico',
        finalUrl: 'https://example.com',
      })
      await deferred.promise
    })

    expect(titleInput).toHaveValue('Meu Título Personalizado')
  })

  it('preenche o título automaticamente quando /api/metadata responde antes da edição do usuário (Caso A)', async () => {
    const deferred = createDeferred<MetadataDTO | null>()
    const deps = createDeps({
      capture: {
        fetchMetadata: vi.fn(() => deferred.promise),
      },
    })

    const { getByLabelText, findByText } = render(
      <CaptureForm
        mode="external"
        initialValues={{ url: 'https://example.com' }}
        onSaved={vi.fn()}
        deps={deps}
      />,
    )

    await findByText('Buscando título da página...')

    await act(async () => {
      deferred.resolve({
        title: 'Documentação Oficial',
        faviconUrl: 'https://example.com/favicon.ico',
        finalUrl: 'https://example.com',
      })
      await deferred.promise
    })

    await waitFor(() => {
      expect(getByLabelText('Título')).toHaveValue('Documentação Oficial')
    })
  })

  it('exibe validação inline para URL inválida e bloqueia o envio', async () => {
    const user = userEvent.setup()
    const onSaved = vi.fn()
    const deps = createDeps()

    const { getByLabelText, getByRole } = render(
      <CaptureForm
        mode="create"
        lookupDebounceMs={0}
        onSaved={onSaved}
        deps={deps}
      />,
    )

    await user.type(getByLabelText('URL'), 'ftp://invalido.com')
    await user.click(getByRole('button', { name: 'Salvar Link' }))

    expect(getByRole('alert')).toHaveTextContent(
      'Informe uma URL válida começando com http:// ou https://.',
    )
    expect(deps.capture.saveOrUpdateBookmark).not.toHaveBeenCalled()
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('exibe pílula "Já salvo", muda botão para "Atualizar Link" e pré-preenche nota nova quando a salva estava vazia', async () => {
    const existing = createBookmark({
      id: 'existing-1',
      title: 'Link Já Salvo',
      note: undefined,
      tags: ['dev'],
      isFavorite: true,
    })
    const deps = createDeps({
      capture: {
        findActiveByUrl: vi.fn(async () => existing),
      },
    })

    const { findByText, getByRole, getByLabelText } = render(
      <CaptureForm
        mode="external"
        initialValues={{
          url: 'https://example.com',
          note: 'Trecho selecionado no site',
        }}
        onSaved={vi.fn()}
        deps={deps}
      />,
    )

    expect(await findByText('Já salvo')).toBeInTheDocument()
    expect(
      getByRole('button', { name: 'Atualizar Link' }),
    ).toBeInTheDocument()
    expect(getByLabelText('Título')).toHaveValue('Link Já Salvo')
    expect(getByLabelText('Nota')).toHaveValue('Trecho selecionado no site')
    expect(deps.capture.fetchMetadata).not.toHaveBeenCalled()
  })

  it('salva offline usando o domínio como fallback de título', async () => {
    const user = userEvent.setup()
    const onSaved = vi.fn()
    const deps = createDeps({
      capture: {
        fetchMetadata: vi.fn(async () => null),
      },
    })

    const { getByLabelText, getByRole } = render(
      <CaptureForm
        mode="create"
        lookupDebounceMs={0}
        onSaved={onSaved}
        deps={deps}
      />,
    )

    await user.type(getByLabelText('URL'), 'https://www.developer.mozilla.org/docs')
    await user.click(getByRole('button', { name: 'Salvar Link' }))

    await waitFor(() => {
      expect(deps.capture.saveOrUpdateBookmark).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'https://www.developer.mozilla.org/docs',
          title: 'developer.mozilla.org',
        }),
      )
    })
    expect(onSaved).toHaveBeenCalledTimes(1)
  })

  it('mantém campo URL somente leitura no modo edit sem consultar metadata', async () => {
    const existing = createBookmark({
      title: 'Título Original',
      note: 'Nota original',
      isFavorite: true,
    })
    const deps = createDeps()

    const { getByLabelText, getByRole } = render(
      <CaptureForm
        mode="edit"
        existingBookmark={existing}
        onSaved={vi.fn()}
        deps={deps}
      />,
    )

    await waitFor(() => {
      expect(deps.category.listActiveCategories).toHaveBeenCalled()
    })

    const urlInput = getByLabelText('URL')
    expect(urlInput).toHaveAttribute('readonly')
    expect(urlInput).toHaveValue('https://example.com')
    expect(
      getByRole('button', { name: 'Atualizar Link' }),
    ).toBeInTheDocument()
    expect(deps.capture.fetchMetadata).not.toHaveBeenCalled()
    expect(deps.capture.findActiveByUrl).not.toHaveBeenCalled()
  })

  it('envia o formulário ao pressionar Ctrl+Enter e respeita o toggle de favorito', async () => {
    const user = userEvent.setup()
    const onSaved = vi.fn()
    const deps = createDeps()

    const { getByLabelText, getByRole } = render(
      <CaptureForm
        mode="external"
        initialValues={{ url: 'https://example.com' }}
        onSaved={onSaved}
        deps={deps}
      />,
    )

    const favoriteButton = getByRole('button', {
      name: 'Marcar como favorito',
    })
    expect(favoriteButton).toHaveAttribute('aria-pressed', 'false')
    await user.click(favoriteButton)
    expect(
      getByRole('button', { name: 'Favorito' }),
    ).toHaveAttribute('aria-pressed', 'true')

    const noteInput = getByLabelText('Nota')
    await user.click(noteInput)
    await user.keyboard('{Control>}{Enter}{/Control}')

    await waitFor(() => {
      expect(deps.capture.saveOrUpdateBookmark).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'https://example.com',
          isFavorite: true,
        }),
      )
    })
    expect(onSaved).toHaveBeenCalledTimes(1)
  })
})
