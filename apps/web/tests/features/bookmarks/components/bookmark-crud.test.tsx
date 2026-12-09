import 'fake-indexeddb/auto'
import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { Plus } from 'lucide-react'
import { SevdDatabase } from '@/data/local/db'
import { createBookmarkService } from '@/services/bookmark.service'
import { createCaptureService } from '@/services/capture.service'
import { createCategoryService } from '@/services/category.service'
import { Button } from '@/shared/components/ui/button'
import { Toaster, createToastManager } from '@/shared/components/ui/toast'
import { BookmarksList } from '@/features/bookmarks/components/bookmarks-list'
import { BookmarkItemActions } from '@/features/bookmarks/components/bookmark-item-actions'
import { BookmarkModal } from '@/features/bookmarks/components/bookmark-modal'
import { useBookmarkCrud } from '@/features/bookmarks/hooks/use-bookmark-crud'
import { DashboardSearchBar } from '@/features/dashboard/components/dashboard-search-bar'
import type { CaptureFormDeps } from '@/features/capture/types'

let dbCounter = 0

function createTestHarnessDeps() {
  dbCounter += 1
  const testDb = new SevdDatabase(`sevd_bookmark_crud_test_${dbCounter}`, {
    indexedDB: new IDBFactory(),
    IDBKeyRange,
  })
  const metadataFetcher = {
    fetchMetadata: vi.fn().mockResolvedValue(null),
  }
  const bookmarkService = createBookmarkService(testDb)
  const captureService = createCaptureService(testDb, metadataFetcher)
  const categoryService = createCategoryService(testDb)
  const toastManager = createToastManager()

  const captureDeps: Partial<CaptureFormDeps> = {
    capture: captureService,
    category: categoryService,
    bookmark: bookmarkService,
  }

  return {
    testDb,
    bookmarkService,
    captureService,
    categoryService,
    toastManager,
    captureDeps,
  }
}

interface TestCrudShellProps {
  bookmarkService: ReturnType<typeof createBookmarkService>
  categoryService: ReturnType<typeof createCategoryService>
  toastManager: ReturnType<typeof createToastManager>
  captureDeps: Partial<CaptureFormDeps>
  viewMode?: 'cards' | 'compact'
}

function TestCrudShell({
  bookmarkService,
  categoryService,
  toastManager,
  captureDeps,
  viewMode = 'cards',
}: TestCrudShellProps) {
  const categories = useLiveQuery(
    () => categoryService.listActiveCategories(),
    [categoryService],
    [],
  )
  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  )
  const bookmarks = useLiveQuery(
    () => bookmarkService.queryBookmarks({ sortBy: 'newest' }),
    [bookmarkService],
  )

  const {
    modal,
    openCreateModal,
    openEditModal,
    handleModalOpenChange,
    handleSaved,
    handleToggleFavorite,
    handleCopyUrl,
    handleDelete,
  } = useBookmarkCrud({
    bookmark: bookmarkService,
    toastManager,
  })

  return (
    <div>
      <Button type="button" onClick={openCreateModal}>
        <Plus aria-hidden="true" className="size-4" />
        <span>Novo Link</span>
      </Button>

      <BookmarksList
        bookmarks={bookmarks}
        categoryById={categoryById}
        viewMode={viewMode}
        faviconMode="local-only"
        hasActiveFilters={false}
        onCreateNew={openCreateModal}
        renderItemActions={(bookmark) => (
          <BookmarkItemActions
            bookmark={bookmark}
            layout={viewMode === 'cards' ? 'card' : 'row'}
            onToggleFavorite={handleToggleFavorite}
            onCopyUrl={handleCopyUrl}
            onEdit={openEditModal}
            onDelete={handleDelete}
          />
        )}
      />

      <BookmarkModal
        state={modal}
        onOpenChange={handleModalOpenChange}
        onSaved={handleSaved}
        deps={captureDeps}
        lookupDebounceMs={0}
      />

      <Toaster toastManager={toastManager} />
    </div>
  )
}

describe('Dashboard CRUD de links (T-048)', () => {
  let ctx: ReturnType<typeof createTestHarnessDeps>

  beforeEach(() => {
    ctx = createTestHarnessDeps()
  })

  afterEach(async () => {
    vi.useRealTimers()
    cleanup()
    ctx.toastManager.close()
    await ctx.testDb.delete()
  })

  it('cria um novo link via Modal, salva no IndexedDB e exibe toast "Link salvo"', async () => {
    const user = userEvent.setup()

    const { getAllByRole, getByRole, getByLabelText, queryByRole, findByText } =
      render(
        <TestCrudShell
          bookmarkService={ctx.bookmarkService}
          categoryService={ctx.categoryService}
          toastManager={ctx.toastManager}
          captureDeps={ctx.captureDeps}
        />,
      )

    await waitFor(() => {
      expect(getAllByRole('button', { name: 'Novo Link' }).length).toBeGreaterThan(
        0,
      )
    })

    const [headerNewButton] = getAllByRole('button', { name: 'Novo Link' })
    await user.click(headerNewButton)

    expect(
      getByRole('heading', { name: 'Novo link' }),
    ).toBeInTheDocument()

    const urlInput = getByLabelText('URL')
    expect(urlInput).not.toHaveAttribute('readonly')
    await user.click(urlInput)
    await user.paste('https://vite.dev/guide')

    const titleInput = getByLabelText('Título')
    await user.click(titleInput)
    await user.paste('Vite Guide')

    await user.click(getByRole('button', { name: 'Salvar Link' }))

    await waitFor(() => {
      expect(queryByRole('heading', { name: 'Novo link' })).toBeNull()
    })

    expect(await findByText('Link salvo')).toBeInTheDocument()
    expect(
      getByRole('link', { name: /Vite Guide/ }),
    ).toHaveAttribute('href', 'https://vite.dev/guide')
  })

  it('edita link via Modal com URL somente leitura e exibe toast "Link atualizado"', async () => {
    const user = userEvent.setup()

    await ctx.captureService.saveOrUpdateBookmark({
      url: 'https://react.dev/reference',
      title: 'React Reference',
      note: 'Nota inicial',
      categoryId: null,
      tags: ['react'],
      isFavorite: false,
    })

    const { getByRole, getByLabelText, queryByRole, findByText } = render(
      <TestCrudShell
        bookmarkService={ctx.bookmarkService}
        categoryService={ctx.categoryService}
        toastManager={ctx.toastManager}
        captureDeps={ctx.captureDeps}
      />,
    )

    const editButton = await waitFor(() =>
      getByRole('button', { name: 'Editar link' }),
    )
    await user.click(editButton)

    expect(getByRole('heading', { name: 'Editar link' })).toBeInTheDocument()

    const urlInput = getByLabelText('URL')
    expect(urlInput).toHaveValue('https://react.dev/reference')
    expect(urlInput).toHaveAttribute('readonly')

    // Tentar alterar o campo URL em modo edição não modifica seu valor
    await user.type(urlInput, 'abc')
    expect(urlInput).toHaveValue('https://react.dev/reference')

    const titleInput = getByLabelText('Título')
    await user.clear(titleInput)
    await user.click(titleInput)
    await user.paste('React Reference Atualizada')

    const noteInput = getByLabelText('Nota')
    await user.clear(noteInput)
    await user.click(noteInput)
    await user.paste('Nota editada')

    await user.click(getByRole('button', { name: 'Atualizar Link' }))

    await waitFor(() => {
      expect(queryByRole('heading', { name: 'Editar link' })).toBeNull()
    })

    expect(await findByText('Link atualizado')).toBeInTheDocument()

    const saved = await ctx.bookmarkService.queryBookmarks({})
    expect(saved).toHaveLength(1)
    expect(saved[0].url).toBe('https://react.dev/reference')
    expect(saved[0].title).toBe('React Reference Atualizada')
    expect(saved[0].note).toBe('Nota editada')
  })

  it('alterna favorito com aria-pressed e persiste no IndexedDB', async () => {
    const user = userEvent.setup()

    const { bookmark } = await ctx.captureService.saveOrUpdateBookmark({
      url: 'https://vitest.dev',
      title: 'Vitest',
      categoryId: null,
      tags: [],
      isFavorite: false,
    })

    const { getByRole } = render(
      <TestCrudShell
        bookmarkService={ctx.bookmarkService}
        categoryService={ctx.categoryService}
        toastManager={ctx.toastManager}
        captureDeps={ctx.captureDeps}
      />,
    )

    const favButton = await waitFor(() =>
      getByRole('button', { name: 'Marcar como favorito' }),
    )
    expect(favButton).toHaveAttribute('aria-pressed', 'false')

    await user.click(favButton)

    await waitFor(() => {
      const updatedFavButton = getByRole('button', {
        name: 'Remover dos favoritos',
      })
      expect(updatedFavButton).toHaveAttribute('aria-pressed', 'true')
    })

    const storedAfterFav = await ctx.testDb.bookmarks.get(bookmark.id)
    expect(storedAfterFav?.isFavorite).toBe(true)

    await user.click(getByRole('button', { name: 'Remover dos favoritos' }))

    await waitFor(() => {
      expect(
        getByRole('button', { name: 'Marcar como favorito' }),
      ).toHaveAttribute('aria-pressed', 'false')
    })
  })

  it('copia URL para clipboard e exibe toast "URL copiada"', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    await ctx.captureService.saveOrUpdateBookmark({
      url: 'https://developer.mozilla.org',
      title: 'MDN',
      categoryId: null,
      tags: [],
      isFavorite: false,
    })

    const { getByRole, findByText } = render(
      <TestCrudShell
        bookmarkService={ctx.bookmarkService}
        categoryService={ctx.categoryService}
        toastManager={ctx.toastManager}
        captureDeps={ctx.captureDeps}
      />,
    )

    const copyButton = await waitFor(() =>
      getByRole('button', { name: 'Copiar URL' }),
    )
    await user.click(copyButton)

    expect(writeText).toHaveBeenCalledWith('https://developer.mozilla.org')
    expect(await findByText('URL copiada')).toBeInTheDocument()
  })

  it('permite acessar Copiar URL, Editar e Excluir pelo menu por item (telas sem hover)', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    await ctx.captureService.saveOrUpdateBookmark({
      url: 'https://typescriptlang.org',
      title: 'TypeScript',
      categoryId: null,
      tags: [],
      isFavorite: false,
    })

    const { getByRole, findByRole, findByText } = render(
      <TestCrudShell
        bookmarkService={ctx.bookmarkService}
        categoryService={ctx.categoryService}
        toastManager={ctx.toastManager}
        captureDeps={ctx.captureDeps}
        viewMode="compact"
      />,
    )

    const menuTrigger = await waitFor(() =>
      getByRole('button', { name: 'Mais ações' }),
    )
    await user.click(menuTrigger)

    const copyMenuItem = await findByRole('menuitem', { name: 'Copiar URL' })
    expect(
      getByRole('menuitem', { name: 'Editar' }),
    ).toBeInTheDocument()
    expect(
      getByRole('menuitem', { name: 'Excluir' }),
    ).toBeInTheDocument()

    await user.click(copyMenuItem)
    expect(writeText).toHaveBeenCalledWith('https://typescriptlang.org')
    expect(await findByText('URL copiada')).toBeInTheDocument()

    // Reabre o menu e aciona Editar
    await user.click(getByRole('button', { name: 'Mais ações' }))
    await user.click(await findByRole('menuitem', { name: 'Editar' }))
    expect(getByRole('heading', { name: 'Editar link' })).toBeInTheDocument()
  })

  it('exclui imediatamente com toast + Desfazer em até 5s restaurando todos os dados', async () => {
    const user = userEvent.setup()

    const category = await ctx.categoryService.createCategory(
      'Referências',
      'indigo',
      'BookOpen',
    )
    if (!category) throw new Error('Falha ao criar categoria')

    const { bookmark } = await ctx.captureService.saveOrUpdateBookmark({
      url: 'https://tanstack.com/router',
      title: 'TanStack Router',
      note: 'Documentação oficial do roteador',
      categoryId: category.id,
      tags: ['router', 'react'],
      isFavorite: true,
    })

    const { getByRole, findByText, queryByText } = render(
      <TestCrudShell
        bookmarkService={ctx.bookmarkService}
        categoryService={ctx.categoryService}
        toastManager={ctx.toastManager}
        captureDeps={ctx.captureDeps}
      />,
    )

    const deleteButton = await waitFor(() =>
      getByRole('button', { name: 'Excluir link' }),
    )
    await user.click(deleteButton)

    // Soft delete imediato, sem dialog de confirmação
    expect(
      await findByText("Link excluído · 'TanStack Router'"),
    ).toBeInTheDocument()

    const softDeleted = await ctx.testDb.bookmarks.get(bookmark.id)
    expect(softDeleted?.deletedAt).not.toBeNull()

    await waitFor(() => {
      expect(queryByText('TanStack Router')).toBeNull()
    })

    const undoButton = getByRole('button', { name: 'Desfazer' })
    await user.click(undoButton)

    await waitFor(() => {
      expect(
        queryByText("Link excluído · 'TanStack Router'"),
      ).toBeNull()
    })

    // Todos os dados restaurados
    const restored = await ctx.testDb.bookmarks.get(bookmark.id)
    expect(restored?.deletedAt).toBeNull()
    expect(restored?.title).toBe('TanStack Router')
    expect(restored?.note).toBe('Documentação oficial do roteador')
    expect(restored?.categoryId).toBe(category.id)
    expect(restored?.tags).toEqual(['router', 'react'])
    expect(restored?.isFavorite).toBe(true)

    expect(await findByText('TanStack Router')).toBeInTheDocument()
  })

  it('após 5 segundos sem clicar em Desfazer, o toast fecha e o link continua excluído', async () => {
    const { bookmark } = await ctx.captureService.saveOrUpdateBookmark({
      url: 'https://hono.dev',
      title: 'Hono Framework',
      categoryId: null,
      tags: ['api'],
      isFavorite: false,
    })

    vi.useFakeTimers({
      shouldAdvanceTime: true,
      toFake: ['setTimeout', 'clearTimeout', 'Date'],
    })
    const user = userEvent.setup({
      advanceTimers: (ms) => vi.advanceTimersByTime(ms),
    })

    const { getByRole, findByText, queryByText } = render(
      <TestCrudShell
        bookmarkService={ctx.bookmarkService}
        categoryService={ctx.categoryService}
        toastManager={ctx.toastManager}
        captureDeps={ctx.captureDeps}
      />,
    )

    const deleteButton = await waitFor(() =>
      getByRole('button', { name: 'Excluir link' }),
    )

    await user.click(deleteButton)

    expect(
      await findByText("Link excluído · 'Hono Framework'"),
    ).toBeInTheDocument()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(4000)
    })
    expect(
      queryByText("Link excluído · 'Hono Framework'"),
    ).toBeInTheDocument()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1500)
    })

    await waitFor(() => {
      expect(queryByText("Link excluído · 'Hono Framework'")).toBeNull()
    })

    const stillDeleted = await ctx.testDb.bookmarks.get(bookmark.id)
    expect(stillDeleted?.deletedAt).not.toBeNull()
  })

  it('desabilita atalhos de busca ("/" e Ctrl+K) quando shortcutEnabled está false (Modal aberto)', async () => {
    const user = userEvent.setup()

    const { getByRole } = render(
      <DashboardSearchBar
        value=""
        onChange={vi.fn()}
        debounceMs={0}
        shortcutEnabled={false}
      />,
    )

    const searchInput = getByRole('searchbox', { name: 'Buscar links' })

    await user.keyboard('/')
    expect(searchInput).not.toHaveFocus()

    await user.keyboard('{Control>}k{/Control}')
    expect(searchInput).not.toHaveFocus()
  })
})
