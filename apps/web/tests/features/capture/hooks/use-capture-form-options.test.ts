import {
  beforeAll,
  describe,
  expect,
  it,
  vi,
  afterEach,
  beforeEach,
} from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useCaptureFormOptions } from '@/features/capture/hooks/use-capture-form-options'
import { SevdDatabase } from '@/data/local/db'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { createCategoryService } from '@/services/category.service'
import { createBookmarkService } from '@/services/bookmark.service'

describe('Capture Form Options Hook', () => {
  let testDB: SevdDatabase
  let categoryService: ReturnType<typeof createCategoryService>
  let bookmarkService: ReturnType<typeof createBookmarkService>

  beforeEach(async () => {
    testDB = new SevdDatabase('test_db', {
      indexedDB: new IDBFactory(),
      IDBKeyRange,
    })

    categoryService = createCategoryService(testDB)
    bookmarkService = createBookmarkService(testDB)

    await testDB.bookmarks.add({
      id: 'bm1',
      title: 'Test Bookmark',
      url: 'https://example.com',
      normalizedUrl: 'https://example.com',
      domain: 'example.com',
      faviconUrl: 'https://example.com/favicon.ico',
      note: 'Test note',
      tags: ['tag1', 'tag2'],
      isFavorite: false,
      categoryId: 'cat1',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      deletedAt: null,
    })

    await testDB.categories.add({
      id: 'cat1',
      name: 'Test Category',
      color: 'cyan',
      icon: 'Folder',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      deletedAt: null,
    })
  })

  afterEach(async () => {
    await testDB.close()
  })

  it('carrega categorias e tags ao iniciar', async () => {
    const { result } = renderHook(() =>
      useCaptureFormOptions({
        deps: { category: categoryService, bookmark: bookmarkService },
      }),
    )

    expect(result.current.categories).toBeDefined()
    expect(result.current.tagSuggestions).toBeDefined()
  })

  it('ignora categorias e tags carregadas se o componente for desmontado', async () => {
    const { result, unmount } = renderHook(() =>
      useCaptureFormOptions({
        deps: { category: categoryService, bookmark: bookmarkService },
      }),
    )

    unmount()

    expect(result.current.categories).toEqual([])
    expect(result.current.tagSuggestions).toEqual([])
  })

  it('cria uma nova categoria com sucesso', async () => {
    const { result } = renderHook(() =>
      useCaptureFormOptions({
        deps: { category: categoryService, bookmark: bookmarkService },
      }),
    )

    await act(async () => {
      const newCategory = await result.current.createCategory('New Category')
      expect(newCategory).not.toBeNull()
      expect(newCategory?.name).toBe('New Category')
      expect(result.current.categoryError).toBeNull()
    })
  })

  it('lida com erro de nome duplicado ao criar categoria', async () => {
    const { result } = renderHook(() =>
      useCaptureFormOptions({
        deps: { category: categoryService, bookmark: bookmarkService },
      }),
    )

    await act(async () => {
      await result.current.createCategory('Test Category') // Nome duplicado
    })

    expect(result.current.categoryError).toBe(
      'Categoria com o nome "Test Category" já existe.',
    )
  })

  it('lida com erro genérico ao criar categoria', async () => {
    const { result } = renderHook(() =>
      useCaptureFormOptions({
        deps: { category: categoryService, bookmark: bookmarkService },
      }),
    )

    vi.spyOn(categoryService, 'createCategory').mockImplementationOnce(() => {
      throw new Error('Erro genérico')
    })

    await act(async () => {
      await result.current.createCategory('Another Category')
    })

    expect(result.current.categoryError).toBe(
      'Não foi possível criar a categoria.',
    )
  })
})
