import 'fake-indexeddb/auto'
import { cleanup, render, waitFor, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { CATEGORY_ICONS, COLOR_TOKENS } from '@sevd/core'
import { SevdDatabase } from '@/data/local/db'
import { createBookmarkService } from '@/services/bookmark.service'
import { createCaptureService } from '@/services/capture.service'
import { createCategoryService } from '@/services/category.service'
import { SidebarProvider } from '@/shared/components/ui/sidebar'
import { Toaster, createToastManager } from '@/shared/components/ui/toast'
import CategoriesPage from '@/features/categories/components/categories-page'

let dbCounter = 0

function createTestContext() {
  dbCounter += 1
  const testDb = new SevdDatabase(`sevd_categories_page_test_${dbCounter}`, {
    indexedDB: new IDBFactory(),
    IDBKeyRange,
  })
  const bookmarkService = createBookmarkService(testDb)
  const categoryService = createCategoryService(testDb)
  const captureService = createCaptureService(testDb, {
    fetchMetadata: vi.fn().mockResolvedValue(null),
  })
  const toastManager = createToastManager()

  return {
    testDb,
    bookmarkService,
    categoryService,
    captureService,
    toastManager,
  }
}

describe('Página de Categorias', () => {
  let ctx: ReturnType<typeof createTestContext>

  beforeEach(() => {
    ctx = createTestContext()
  })

  afterEach(async () => {
    cleanup()
    ctx.toastManager.close()
    await ctx.testDb.delete()
  })

  function renderPage(onSelectCategory?: (categoryId: string) => void) {
    return render(
      <SidebarProvider>
        <CategoriesPage
          deps={{
            category: ctx.categoryService,
            bookmark: ctx.bookmarkService,
            toastManager: ctx.toastManager,
          }}
          onSelectCategory={onSelectCategory}
        />
        <Toaster toastManager={ctx.toastManager} />
      </SidebarProvider>,
    )
  }

  it('cria categoria escolhendo nome, paleta de 8 cores e 24 ícones, exibindo toast "Categoria criada"', async () => {
    const user = userEvent.setup()

    const { getAllByRole, getByRole, getByLabelText, findByText, queryByRole } =
      renderPage()

    await waitFor(() => {
      expect(
        getAllByRole('button', { name: 'Nova Categoria' }).length,
      ).toBeGreaterThan(0)
    })

    const [newButton] = getAllByRole('button', { name: 'Nova Categoria' })
    await user.click(newButton)

    expect(
      getByRole('heading', { name: 'Nova categoria' }),
    ).toBeInTheDocument()

    // Verifica que todas as 8 cores e todos os 24 ícones estão disponíveis
    const colorGroup = getByRole('radiogroup', { name: 'Cor da categoria' })
    expect(within(colorGroup).getAllByRole('radio')).toHaveLength(
      COLOR_TOKENS.length,
    )

    const iconGroup = getByRole('radiogroup', { name: 'Ícone da categoria' })
    expect(within(iconGroup).getAllByRole('radio')).toHaveLength(
      CATEGORY_ICONS.length,
    )

    // Tenta submeter vazio -> erro inline
    await user.click(getByRole('button', { name: 'Criar Categoria' }))
    expect(
      await findByText('Informe um nome para a categoria.'),
    ).toBeInTheDocument()

    const nameInput = getByLabelText('Nome')
    await user.click(nameInput)
    await user.paste('Backend')

    await user.click(within(colorGroup).getByRole('radio', { name: 'Esmeralda' }))
    await user.click(within(iconGroup).getByRole('radio', { name: 'Server' }))

    await user.click(getByRole('button', { name: 'Criar Categoria' }))

    await waitFor(() => {
      expect(queryByRole('heading', { name: 'Nova categoria' })).toBeNull()
    })

    expect(await findByText('Categoria criada')).toBeInTheDocument()
    expect(await findByText('Backend')).toBeInTheDocument()
    expect(await findByText('0 links')).toBeInTheDocument()

    const savedCategories = await ctx.categoryService.listActiveCategories()
    expect(savedCategories).toHaveLength(1)
    expect(savedCategories[0]).toMatchObject({
      name: 'Backend',
      color: 'emerald',
      icon: 'Server',
    })
  })

  it('filtra categorias com busca local ignorando acentos e exibe empty state quando não há resultado', async () => {
    const user = userEvent.setup()

    await ctx.categoryService.createCategory('Programação', 'blue', 'Code')
    await ctx.categoryService.createCategory('Design', 'rose', 'Palette')

    const { getAllByRole, getByRole, findByText, queryByText } = renderPage()

    expect(await findByText('Programação')).toBeInTheDocument()
    expect(await findByText('Design')).toBeInTheDocument()

    const searchInput = getByRole('searchbox', { name: 'Buscar categorias' })
    await user.click(searchInput)
    await user.paste('programacao')

    expect(await findByText('Programação')).toBeInTheDocument()
    expect(queryByText('Design')).toBeNull()

    await user.clear(searchInput)
    await user.click(searchInput)
    await user.paste('inexistente')

    expect(
      await findByText('Nenhuma categoria encontrada'),
    ).toBeInTheDocument()

    const clearButtons = getAllByRole('button', { name: 'Limpar busca' })
    await user.click(clearButtons[clearButtons.length - 1])
    expect(await findByText('Programação')).toBeInTheDocument()
    expect(await findByText('Design')).toBeInTheDocument()
  })

  it('renomeia e edita cor/ícone; renomear para nome já existente exibe erro inline', async () => {
    const user = userEvent.setup()

    const catA = await ctx.categoryService.createCategory('Leitura', 'blue', 'BookOpen')
    await ctx.categoryService.createCategory('Estudos', 'indigo', 'GraduationCap')
    if (!catA) throw new Error('Falha ao criar categoria')

    const { getByRole, getByLabelText, findByText, queryByRole } = renderPage()

    const editButton = await waitFor(() =>
      getByRole('button', { name: 'Editar categoria Leitura' }),
    )
    await user.click(editButton)

    expect(
      getByRole('heading', { name: 'Editar categoria' }),
    ).toBeInTheDocument()

    const nameInput = getByLabelText('Nome')
    expect(nameInput).toHaveValue('Leitura')

    // Tenta renomear para nome já existente (case-insensitive)
    await user.clear(nameInput)
    await user.click(nameInput)
    await user.paste('estudos')
    await user.click(getByRole('button', { name: 'Salvar Alterações' }))

    expect(
      await findByText('Categoria com o nome "estudos" já existe.'),
    ).toBeInTheDocument()
    // Modal permanece aberto
    expect(
      getByRole('heading', { name: 'Editar categoria' }),
    ).toBeInTheDocument()

    // Renomeia para nome válido e altera cor/ícone
    await user.clear(nameInput)
    await user.click(nameInput)
    await user.paste('Artigos')

    const colorGroup = getByRole('radiogroup', { name: 'Cor da categoria' })
    await user.click(within(colorGroup).getByRole('radio', { name: 'Âmbar' }))

    const iconGroup = getByRole('radiogroup', { name: 'Ícone da categoria' })
    await user.click(within(iconGroup).getByRole('radio', { name: 'FileText' }))

    await user.click(getByRole('button', { name: 'Salvar Alterações' }))

    await waitFor(() => {
      expect(queryByRole('heading', { name: 'Editar categoria' })).toBeNull()
    })

    expect(await findByText('Categoria atualizada')).toBeInTheDocument()
    expect(await findByText('Artigos')).toBeInTheDocument()

    const updated = await ctx.testDb.categories.get(catA.id)
    expect(updated).toMatchObject({
      name: 'Artigos',
      color: 'amber',
      icon: 'FileText',
    })
  })

  it('excluir categoria com 3 links exibe confirmação citando "3 links" e move links para a Inbox', async () => {
    const user = userEvent.setup()

    const category = await ctx.categoryService.createCategory(
      'Frontend',
      'cyan',
      'Code',
    )
    if (!category) throw new Error('Falha ao criar categoria')

    const savedBookmarks = []
    for (const url of [
      'https://react.dev',
      'https://vitejs.dev',
      'https://tailwindcss.com',
    ]) {
      const { bookmark } = await ctx.captureService.saveOrUpdateBookmark({
        url,
        title: url,
        categoryId: category.id,
        tags: [],
        isFavorite: false,
      })
      savedBookmarks.push(bookmark)
    }

    const { getByRole, findByText, queryByText } = renderPage()

    expect(await findByText('Frontend')).toBeInTheDocument()
    expect(await findByText('3 links')).toBeInTheDocument()

    await user.click(
      getByRole('button', { name: 'Excluir categoria Frontend' }),
    )

    // Confirmação cita exatamente "3 links"
    const alertDialog = await waitFor(() => getByRole('alertdialog'))
    expect(within(alertDialog).getByText(/3 links/)).toBeInTheDocument()

    await user.click(
      within(alertDialog).getByRole('button', { name: 'Excluir categoria' }),
    )

    await waitFor(() => {
      expect(queryByText('Frontend')).toBeNull()
    })

    expect(await findByText('Categoria excluída')).toBeInTheDocument()

    // Categoria em soft delete
    const deletedCategory = await ctx.testDb.categories.get(category.id)
    expect(deletedCategory?.deletedAt).not.toBeNull()

    // Todos os 3 links aparecem na Inbox (categoryId === null)
    const inboxLinks = await ctx.bookmarkService.queryBookmarks({
      view: 'inbox',
    })
    expect(inboxLinks).toHaveLength(3)
    for (const original of savedBookmarks) {
      const moved = await ctx.testDb.bookmarks.get(original.id)
      expect(moved?.categoryId).toBeNull()
      expect(moved?.updatedAt).toBeGreaterThanOrEqual(original.updatedAt)
    }
  })

  it('aciona onSelectCategory ao clicar no nome da categoria', async () => {
    const user = userEvent.setup()
    const onSelectCategory = vi.fn()

    const category = await ctx.categoryService.createCategory(
      'DevOps',
      'violet',
      'Terminal',
    )
    if (!category) throw new Error('Falha ao criar categoria')

    const { findByRole } = renderPage(onSelectCategory)

    const categoryLinkButton = await findByRole('button', { name: 'DevOps' })
    await user.click(categoryLinkButton)

    expect(onSelectCategory).toHaveBeenCalledWith(category.id)
  })
})
