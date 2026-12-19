import 'fake-indexeddb/auto'
import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { SevdDatabase } from '@/data/local/db'
import { createBookmarkService } from '@/services/bookmark.service'
import { createCaptureService } from '@/services/capture.service'
import { createCategoryService } from '@/services/category.service'
import { useSidebarData } from '@/features/dashboard/hooks/use-sidebar-data'

describe('useSidebarData', () => {
  let testDb: SevdDatabase
  let bookmarkService: ReturnType<typeof createBookmarkService>
  let captureService: ReturnType<typeof createCaptureService>
  let categoryService: ReturnType<typeof createCategoryService>

  beforeEach(() => {
    testDb = new SevdDatabase('sevd_sidebar_data_test_db', {
      indexedDB: new IDBFactory(),
      IDBKeyRange,
    })
    bookmarkService = createBookmarkService(testDb)
    captureService = createCaptureService(testDb)
    categoryService = createCategoryService(testDb)
  })

  afterEach(async () => {
    await testDb.delete()
  })

  it('retorna contadores, categorias ativas e tags ativas ignorando registros excluídos', async () => {
    const devCategory = await categoryService.createCategory(
      'Desenvolvimento',
      'blue',
      'Code',
    )
    const deletedCategory = await categoryService.createCategory(
      'Antiga',
      'rose',
      'Archive',
    )
    if (!devCategory || !deletedCategory) {
      throw new Error('Falha ao criar categorias de teste')
    }
    await categoryService.deleteCategory(deletedCategory.id)

    await captureService.saveOrUpdateBookmark({
      url: 'https://react.dev',
      title: 'React Docs',
      categoryId: devCategory.id,
      tags: ['react', 'frontend'],
      isFavorite: true,
    })
    await captureService.saveOrUpdateBookmark({
      url: 'https://developer.mozilla.org',
      title: 'MDN',
      categoryId: null,
      tags: ['react'],
      isFavorite: false,
    })
    const deletedLink = await captureService.saveOrUpdateBookmark({
      url: 'https://deleted.example.com',
      title: 'Excluído',
      categoryId: devCategory.id,
      tags: ['obsoleta'],
      isFavorite: true,
    })
    await bookmarkService.softDelete(deletedLink.bookmark.id)

    const { result } = renderHook(() =>
      useSidebarData({
        bookmark: bookmarkService,
        category: categoryService,
      }),
    )

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(result.current.counts).toEqual({
      total: 2,
      inbox: 1,
      favorites: 1,
      categories: {
        [devCategory.id]: 1,
      },
    })
    expect(result.current.categories.map((c) => c.name)).toEqual([
      'Desenvolvimento',
    ])
    expect(result.current.tags).toEqual([
      { tag: 'react', count: 2 },
      { tag: 'frontend', count: 1 },
    ])
  })
})
