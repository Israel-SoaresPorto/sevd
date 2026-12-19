import { describe, it, beforeEach, expect, afterEach } from 'vitest'
import { SevdDatabase } from '@/data/local/db'
import { createCategoryService } from '@/services/category.service'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import type { Category, CategoryIcon, ColorToken } from '@sevd/core'

describe('CategoryService', () => {
  let categoryService: ReturnType<typeof createCategoryService>
  let testDb: SevdDatabase

  beforeEach(() => {
    testDb = new SevdDatabase('sevd_category_test_db', {
      indexedDB: new IDBFactory(),
      IDBKeyRange,
    })
    categoryService = createCategoryService(testDb)
  })

  afterEach(async () => {
    await testDb.delete()
  })

  describe('createCategory', () => {
    const categoryInput = {
      name: 'Nova Categoria',
      color: 'blue',
      icon: 'Folder',
    } satisfies { name: string; color?: ColorToken; icon?: CategoryIcon }

    it('cria uma nova categoria com nome, cor e ícone fornecidos', async () => {
      const { name, color, icon } = categoryInput
      const createdCategory = await categoryService.createCategory(
        name,
        color,
        icon,
      )

      const categoryId = createdCategory?.id as string

      const createdCategoryFromDb = await testDb.categories.get(categoryId)

      expect(createdCategoryFromDb).toBeDefined()
      expect(createdCategoryFromDb?.name).toBe(name)
      expect(createdCategoryFromDb?.color).toBe(color)
      expect(createdCategoryFromDb?.icon).toBe(icon)
    })

    it('lança DuplicateNameError ao tentar criar uma categoria com um nome existente', async () => {
      const { name, color, icon } = categoryInput

      await categoryService.createCategory(name, color, icon)

      await expect(
        categoryService.createCategory(name, color, icon),
      ).rejects.toThrow('Categoria com o nome "Nova Categoria" já existe.')
    })

    it('revive uma categoria deletada com o mesmo nome, atualizando seus dados', async () => {
      const { name, color, icon } = categoryInput

      const createdCategory = await categoryService.createCategory(
        name,
        color,
        icon,
      )

      const categoryId = createdCategory?.id as string

      // Deleta a categoria criada
      await categoryService.deleteCategory(categoryId)

      // Cria uma nova categoria com o mesmo nome
      const revivedCategory = await categoryService.createCategory(
        name,
        'emerald',
        'Database',
      )

      const revivedCategoryId = revivedCategory?.id as string

      const revivedCategoryFromDb =
        await testDb.categories.get(revivedCategoryId)

      expect(revivedCategoryFromDb).toBeDefined()
      expect(revivedCategoryFromDb?.name).toBe(name)
      expect(revivedCategoryFromDb?.color).toBe('emerald')
      expect(revivedCategoryFromDb?.icon).toBe('Database')
    })

    it('remove categorias deletadas com o mesmo nome, exceto a que foi revivida', async () => {
      await testDb.categories.add({
        id: crypto.randomUUID(),
        name: categoryInput.name,
        color: 'emerald',
        icon: 'Folder',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deletedAt: Date.now(), // Marca como deletada
      })
      await testDb.categories.add({
        id: crypto.randomUUID(),
        name: categoryInput.name,
        color: 'blue',
        icon: 'Database',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deletedAt: Date.now(), // Marca como deletada
      })

      const { name } = categoryInput

      const revivedCategory = await categoryService.createCategory(
        name,
        'emerald',
        'Database',
      )

      const revivedCategoryId = revivedCategory?.id as string

      const remainingCategories = await testDb.categories
        .where('name')
        .equals(name)
        .toArray()

      expect(remainingCategories.length).toBe(1)
      expect(remainingCategories[0].id).toBe(revivedCategoryId)
    })
  })

  describe('listActiveCategories', () => {
    const categories: Category[] = [
      {
        id: crypto.randomUUID(),
        name: 'Categoria Ativa 1',
        color: 'blue',
        icon: 'Folder',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deletedAt: null,
      },
      {
        id: crypto.randomUUID(),
        name: 'Categoria Ativa 2',
        color: 'emerald',
        icon: 'Database',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deletedAt: null,
      }
    ]

    beforeEach(async () => {
      // Adiciona categorias ativas e deletadas ao banco de dados
      await testDb.categories.bulkAdd([
        ...categories,
        {
          id: crypto.randomUUID(),
          name: 'Categoria Deletada',
          color: 'cyan',
          icon: 'Folder',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          deletedAt: Date.now(), // Marca como deletada
        },
      ])
    })

    it('retorna apenas categorias ativas (não deletadas)', async () => {
      const activeCategories = await categoryService.listActiveCategories()

      expect(activeCategories.length).toBe(2)
      expect(activeCategories).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ name: 'Categoria Ativa 1' }),
          expect.objectContaining({ name: 'Categoria Ativa 2' }),
        ]),
      )
    })
  })

  describe('updateCategory', () => {
    const categoryInput = {
      name: 'Categoria Original',
      color: 'blue',
      icon: 'Folder',
    } satisfies { name: string; color?: ColorToken; icon?: CategoryIcon }
    let existingCategory: Category

    beforeEach(async () => {
      const { name, color, icon } = categoryInput
      existingCategory = (await categoryService.createCategory(
        name,
        color,
        icon,
      )) as Category
    })

    it('atualiza uma categoria existente com novos dados (nome, cor, ícone)', async () => {
      const updatedData = {
        name: 'Categoria Atualizada',
        color: 'emerald',
        icon: 'Database',
      } satisfies { name: string; color?: ColorToken; icon?: CategoryIcon }

      const updatedCategory = await categoryService.updateCategory(
        existingCategory.id,
        updatedData,
      )

      expect(updatedCategory).toBeDefined()
      expect(updatedCategory?.name).toBe(updatedData.name)
      expect(updatedCategory?.color).toBe(updatedData.color)
      expect(updatedCategory?.icon).toBe(updatedData.icon)
    })
    it('lança DuplicateNameError ao tentar atualizar para um nome de categoria existente', async () => {
      const anotherCategory = (await categoryService.createCategory(
        'Outra Categoria',
        'cyan',
        'Folder',
      )) as Category

      await expect(
        categoryService.updateCategory(existingCategory.id, {
          name: anotherCategory.name,
        }),
      ).rejects.toThrow(
        `Categoria com o nome "${anotherCategory?.name}" já existe.`,
      )
    })
    it('remove categorias deletadas com o mesmo nome, exceto a que foi revivida', async () => {
      await testDb.categories.add({
        id: crypto.randomUUID(),
        name: categoryInput.name,
        color: 'emerald',
        icon: 'Folder',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deletedAt: Date.now(), // Marca como deletada
      })
      await testDb.categories.add({
        id: crypto.randomUUID(),
        name: categoryInput.name,
        color: 'blue',
        icon: 'Database',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deletedAt: Date.now(), // Marca como deletada
      })

      const { name } = categoryInput

      const revivedCategory = await categoryService.updateCategory(
        existingCategory.id,
        {
          name,
          color: 'emerald',
          icon: 'Database',
        },
      )

      const revivedCategoryId = revivedCategory.id

      const remainingCategories = await testDb.categories
        .where('name')
        .equals(name)
        .toArray()

      expect(remainingCategories.length).toBe(1)
      expect(remainingCategories[0].id).toBe(revivedCategoryId)
    })
    it('lanca um erro ao tentar atualizar uma categoria que não existe', async () => {
      await expect(
        categoryService.updateCategory('non-existent-id', {
          name: 'Nova Categoria',
          color: 'emerald',
          icon: 'Database',
        }),
      ).rejects.toThrow('Categoria não existente.')
    })
  })

  describe('deleteCategory', () => {
    const categoryToDeleteInput = {
      name: 'Categoria para Deletar',
      color: 'blue',
      icon: 'Folder',
    } satisfies { name: string; color?: ColorToken; icon?: CategoryIcon }
    let categoryToDelete: Category

    beforeEach(async () => {
      const { name, color, icon } = categoryToDeleteInput
      categoryToDelete = (await categoryService.createCategory(
        name,
        color,
        icon,
      )) as Category

      // Adiciona alguns favoritos com a categoria criada
      await testDb.bookmarks.add({
        id: crypto.randomUUID(),
        title: 'Bookmark 1',
        url: 'https://example.com/1',
        normalizedUrl: 'https://example.com/1',
        domain: 'example.com',
        tags: [],
        isFavorite: true,
        categoryId: categoryToDelete.id,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deletedAt: null,
      })
      await testDb.bookmarks.add({
        id: crypto.randomUUID(),
        title: 'Bookmark 2',
        url: 'https://example.com/2',
        normalizedUrl: 'https://example.com/2',
        domain: 'example.com',
        tags: [],
        isFavorite: true,
        categoryId: categoryToDelete.id,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deletedAt: null,
      })
    })
    it('deleta uma categoria existente e atualiza os favoritos afetados', async () => {
      // Deleta a categoria
      const affectedCount = await categoryService.deleteCategory(
        categoryToDelete.id,
      )

      // Verifica se a categoria foi deletada
      const deletedCategory = await testDb.categories.get(categoryToDelete.id)
      expect(deletedCategory?.deletedAt).not.toBeNull()
      expect(affectedCount).toBe(2)

      // Verifica se os favoritos afetados foram atualizados
      const affectedBookmarks = await testDb.bookmarks.toArray()

      expect(affectedBookmarks.length).toBe(2)
      affectedBookmarks.forEach((bookmark) => {
        expect(bookmark.categoryId).toBeNull()
      })
    })
    it('lança um erro ao tentar deletar uma categoria que não existe', async () => {
      await expect(
        categoryService.deleteCategory('non-existent-id'),
      ).rejects.toThrow('Categoria não existente.')
    })
  })

  describe('countAffectedBookmarks', () => {
    let category: Category
    beforeEach(async () => {
      // Cria uma categoria para teste
      category = await categoryService.createCategory(
        'Categoria Teste',
        'blue',
        'Folder',
      ) as Category

      // Adiciona algums favoritos com categorias diferentes
      await testDb.bookmarks.add({
        id: crypto.randomUUID(),
        title: 'Bookmark 1',
        url: 'https://example.com/1',
        normalizedUrl: 'https://example.com/1',
        domain: 'example.com',
        tags: [],
        isFavorite: true,
        categoryId: category.id,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deletedAt: null,
      })

      await testDb.bookmarks.add({
        id: crypto.randomUUID(),
        title: 'Bookmark 2',
        url: 'https://example.com/2',
        normalizedUrl: 'https://example.com/2',
        domain: 'example.com',
        tags: [],
        isFavorite: true,
        categoryId: category.id,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deletedAt: null,
      })

      // Adiciona um favorito deletado com a categoria que será testada
      await testDb.bookmarks.add({
        id: crypto.randomUUID(),
        title: 'Bookmark 3',
        url: 'https://example.com/3',
        normalizedUrl: 'https://example.com/3',
        domain: 'example.com',
        tags: [],
        isFavorite: true,
        categoryId: category.id,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deletedAt: Date.now(), // Marca como deletado
      })
    })

    it('conta o número de favoritos afetados por uma categoria específica', async () => {
      const affectedCount = await categoryService.countAffectedBookmarks(category.id)
      expect(affectedCount).toBe(2)
    })
    it('retorna 0 se a categoria não existir', async () => {
      const affectedCount = await categoryService.countAffectedBookmarks('non-existent-id')
      expect(affectedCount).toBe(0)
    })
  })
})
