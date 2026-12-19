import { act, render, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Bookmark, Category } from '@sevd/core'
import {
  BOOKMARKLET_AUTO_CLOSE_MS,
  ExternalCaptureView,
} from '@/features/capture/components/external-capture-view'
import type { CaptureFormDeps } from '@/features/capture/types'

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

function createDeps(
  overrides: {
    capture?: Partial<CaptureFormDeps['capture']>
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
      listActiveCategories: vi.fn(async () => [createCategory()]),
      createCategory: vi.fn(async (name) => ({
        ...createCategory({ id: 'cat-new', name }),
        deletedAt: null,
      })),
    },
    bookmark: {
      listActiveTags: vi.fn(async () => []),
    },
  }
}

describe('ExternalCaptureView (/save)', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('exibe aviso e botão para o Dashboard quando não há URL válida', async () => {
    const user = userEvent.setup()
    const onOpenDashboard = vi.fn()
    const onCloseWindow = vi.fn()

    const { getByRole, queryByLabelText } = render(
      <ExternalCaptureView
        search={{ text: 'texto sem nenhum link' }}
        onOpenDashboard={onOpenDashboard}
        onCloseWindow={onCloseWindow}
        deps={createDeps()}
      />,
    )

    expect(getByRole('alert')).toHaveTextContent('Nenhum link válido encontrado')
    expect(queryByLabelText('URL')).not.toBeInTheDocument()

    await user.click(getByRole('button', { name: 'Abrir meus links' }))
    expect(onOpenDashboard).toHaveBeenCalledTimes(1)
  })

  it('rejeita esquemas não-http(s) mostrando o aviso', () => {
    const { getByRole, queryByLabelText } = render(
      <ExternalCaptureView
        search={{ url: 'javascript:alert(1)' }}
        onOpenDashboard={vi.fn()}
        onCloseWindow={vi.fn()}
        deps={createDeps()}
      />,
    )

    expect(getByRole('alert')).toHaveTextContent('Nenhum link válido encontrado')
    expect(queryByLabelText('URL')).not.toBeInTheDocument()
  })

  it('extrai a URL e a nota a partir do parâmetro text (Web Share Target)', async () => {
    const deps = createDeps()

    const { getByLabelText } = render(
      <ExternalCaptureView
        search={{ text: 'olha https://x.com/a.' }}
        onOpenDashboard={vi.fn()}
        onCloseWindow={vi.fn()}
        deps={deps}
      />,
    )

    await waitFor(() => {
      expect(deps.category.listActiveCategories).toHaveBeenCalled()
    })

    expect(getByLabelText('URL')).toHaveValue('https://x.com/a')
    expect(getByLabelText('Nota')).toHaveValue('olha')
  })

  it('ignora parâmetro icon com esquema inválido ao preencher CaptureForm', async () => {
    const user = userEvent.setup()
    const deps = createDeps()

    const { getByRole } = render(
      <ExternalCaptureView
        search={{
          url: 'https://example.com',
          icon: 'javascript:alert(1)',
        }}
        onOpenDashboard={vi.fn()}
        onCloseWindow={vi.fn()}
        deps={deps}
      />,
    )

    await waitFor(() => {
      expect(deps.category.listActiveCategories).toHaveBeenCalled()
    })

    await user.click(getByRole('button', { name: 'Salvar Link' }))

    await waitFor(() => {
      expect(deps.capture.saveOrUpdateBookmark).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'https://example.com',
          faviconUrl: undefined,
        }),
      )
    })
  })

  it('no modo bookmarklet, salva, fecha automaticamente após ~1,2 s sem depender de window.opener e mantém botão "Fechar janela"', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({
      advanceTimers: (ms) => vi.advanceTimersByTime(ms),
    })
    const onCloseWindow = vi.fn()
    const deps = createDeps()

    const { getByRole, findByText } = render(
      <ExternalCaptureView
        search={{
          url: 'https://example.com',
          title: 'Página Bookmarklet',
          source: 'bookmarklet',
        }}
        onOpenDashboard={vi.fn()}
        onCloseWindow={onCloseWindow}
        deps={deps}
      />,
    )

    await waitFor(() => {
      expect(deps.category.listActiveCategories).toHaveBeenCalled()
      expect(deps.capture.findActiveByUrl).toHaveBeenCalled()
    })

    await user.click(getByRole('button', { name: 'Salvar Link' }))

    expect(await findByText('Link salvo!')).toBeInTheDocument()
    expect(
      getByRole('button', { name: 'Fechar janela' }),
    ).toBeInTheDocument()
    expect(onCloseWindow).not.toHaveBeenCalled()

    await act(async () => {
      vi.advanceTimersByTime(BOOKMARKLET_AUTO_CLOSE_MS)
    })

    expect(onCloseWindow).toHaveBeenCalledTimes(1)

    await user.click(getByRole('button', { name: 'Fechar janela' }))
    expect(onCloseWindow).toHaveBeenCalledTimes(2)
  })

  it('no modo Share Target, exibe "Abrir meus links" e "Fechar" sem fechar automaticamente', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({
      advanceTimers: (ms) => vi.advanceTimersByTime(ms),
    })
    const onOpenDashboard = vi.fn()
    const onCloseWindow = vi.fn()
    const deps = createDeps({
      capture: {
        saveOrUpdateBookmark: vi.fn(async (input) => ({
          bookmark: createBookmark({ url: input.url, title: input.title }),
          isUpdated: true,
        })),
      },
    })

    const { getByRole, findByText } = render(
      <ExternalCaptureView
        search={{
          url: 'https://example.com',
          source: 'share',
        }}
        onOpenDashboard={onOpenDashboard}
        onCloseWindow={onCloseWindow}
        deps={deps}
      />,
    )

    await waitFor(() => {
      expect(deps.category.listActiveCategories).toHaveBeenCalled()
      expect(deps.capture.findActiveByUrl).toHaveBeenCalled()
    })

    await user.click(getByRole('button', { name: 'Salvar Link' }))

    expect(await findByText('Link atualizado!')).toBeInTheDocument()

    await act(async () => {
      vi.advanceTimersByTime(BOOKMARKLET_AUTO_CLOSE_MS * 2)
    })

    expect(onCloseWindow).not.toHaveBeenCalled()

    await user.click(getByRole('button', { name: 'Abrir meus links' }))
    expect(onOpenDashboard).toHaveBeenCalledTimes(1)

    await user.click(getByRole('button', { name: 'Fechar' }))
    expect(onCloseWindow).toHaveBeenCalledTimes(1)
  })
})
