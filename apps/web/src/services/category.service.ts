import { normalizeCategoryName } from '@/lib/category'
import type { SevdDatabase } from '@/data/local/db'
import { db } from '@/data/local/db'
import { createCategoriesRepository } from '@/data/local/repositories/categories'
import { DuplicateNameError, getDeterministicColor } from '@sevd/core'
import type { Category, CategoryIcon, ColorToken } from '@sevd/core'
import { createBookmarksRepository } from '#/data/local/repositories/bookmarks'

export function createCategoryService(database: SevdDatabase = db) {
  const categoryRepository = createCategoriesRepository(database)
  const bookmarkRepository = createBookmarksRepository(database)

  return {
    createCategory: async (
      name: string,
      color?: ColorToken,
      icon?: CategoryIcon,
    ): Promise<Category | undefined> => {
      try {
        return await database.transaction(
          'rw',
          database.categories,
          async () => {
            const normalizedName = normalizeCategoryName(name)
            const categories = await categoryRepository.listAll()
            const existingsCategory = categories.filter(
              (category) =>
                category.name.toLowerCase() === normalizedName.toLowerCase(),
            )

            if (
              existingsCategory.some((category) => category.deletedAt === null)
            ) {
              throw new DuplicateNameError(
                `Categoria com o nome "${normalizedName}" já existe.`,
              )
            } else if (
              existingsCategory.some((category) => category.deletedAt !== null)
            ) {
              // Pega a categoria deletada mais recente e que foi deletada, para revivê-la com os novos dados
              const deletedCategory = existingsCategory.reduce(
                (latest, current) =>
                  current.updatedAt > latest.updatedAt ? current : latest,
              )

              if (deletedCategory) {
                const now = Date.now()

                const updatedCategory = {
                  ...deletedCategory,
                  name: normalizedName,
                  color: color ?? getDeterministicColor(normalizedName),
                  icon: icon ?? 'Folder', // Define um ícone padrão caso não seja fornecido
                  deletedAt: null, // Revive a categoria
                  createdAt: now,
                  updatedAt: now,
                }

                await categoryRepository.put(updatedCategory)

                // Remove as categorias deletadas com o mesmo nome, exceto a que foi revivida
                const categoriesToRemove = existingsCategory.filter(
                  (category) =>
                    category.id !== updatedCategory.id &&
                    category.deletedAt !== null,
                )

                for (const category of categoriesToRemove) {
                  await categoryRepository.remove(category.id)
                }

                return updatedCategory
              }
            } else {
              const now = Date.now()

              const newCategory = {
                id: crypto.randomUUID(),
                name: normalizedName,
                color: color ?? getDeterministicColor(normalizedName),
                icon: icon ?? 'Folder', // Define um ícone padrão caso não seja fornecido
                createdAt: now,
                updatedAt: now,
                deletedAt: null,
              }

              await categoryRepository.add(newCategory)
              return newCategory
            }
          },
        )
      } catch (error) {
        if (error instanceof DuplicateNameError) {
          throw error
        }

        throw error
      }
    },
    listActiveCategories: async () => {
      const categories = await categoryRepository.listAll()
      return categories
        .filter((category) => category.deletedAt === null)
        .sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: 'base' }))
    },
    updateCategory: async (
      id: string,
      patch: { name?: string; color?: ColorToken; icon?: CategoryIcon },
    ) => {
      return await database.transaction('rw', database.categories, async () => {
        const existingCategory = await categoryRepository.getById(id)

        if (!existingCategory || existingCategory.deletedAt !== null) {
          throw new Error('Categoria não existente.')
        }

        let nextName = existingCategory.name

        if (patch.name !== undefined) {
          nextName = normalizeCategoryName(patch.name)
          const normalizedTarget = nextName.toLowerCase()
          const categories = await categoryRepository.listAll()
          const collisions = categories.filter(
            (category) =>
              category.id !== id &&
              category.name.trim().toLowerCase() === normalizedTarget,
          )

          if (collisions.some((category) => category.deletedAt === null)) {
            throw new DuplicateNameError(
              `Categoria com o nome "${nextName}" já existe.`,
            )
          }

          for (const tombstone of collisions) {
            if (tombstone.deletedAt !== null) {
              await categoryRepository.remove(tombstone.id)
            }
          }
        }

        const updatedCategory = {
          ...existingCategory,
          name: nextName,
          color: patch.color ?? existingCategory.color,
          icon: patch.icon ?? existingCategory.icon,
          updatedAt: Date.now(),
        }

        await categoryRepository.put(updatedCategory)
        return updatedCategory
      })
    },
    countAffectedBookmarks: async (categoryId: string) => {
      const affecteds = (
        await bookmarkRepository.findByCategoryId(categoryId)
      ).filter((bookmark) => bookmark.deletedAt === null)
      return affecteds.length
    },
    deleteCategory: async (id: string) => {
      return await database.transaction(
        'rw',
        [database.categories, database.bookmarks],
        async () => {
          const existingCategory = await categoryRepository.getById(id)

          if (!existingCategory || existingCategory.deletedAt !== null) {
            throw new Error('Categoria não existente.')
          }

          const now = Date.now()

          await categoryRepository.update(id, {
            deletedAt: now,
            updatedAt: now,
          })

          const bookmarksToUpdate = (
            await bookmarkRepository.findByCategoryId(id)
          ).filter((bookmark) => bookmark.deletedAt === null)
          const updatedBookmarks = bookmarksToUpdate.map((bookmark) => ({
            ...bookmark,
            categoryId: null,
            updatedAt: now,
          }))

          await bookmarkRepository.bulkPut(updatedBookmarks)

          return bookmarksToUpdate.length
        },
      )
    },
  }
}

export const categoryService = createCategoryService(db)