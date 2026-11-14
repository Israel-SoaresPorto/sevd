import type { Category } from '@sevd/core';
import { db } from '../db';
import type { SevdDatabase } from '../db';

export function createCategoriesRepository(database: SevdDatabase = db) {
  const categories = database.categories;

  return {
    async getById(id: string): Promise<Category | undefined> {
      return await categories.get(id);
    },
    async listAll(): Promise<Category[]> {
      return await categories.toArray();
    },
    async add(category: Category): Promise<void> {
      await categories.add(category);
    },
    async put(category: Category): Promise<void> {
      await categories.put(category);
    },
    async update(id: string, changes: Partial<Category>): Promise<void> {
      await categories.update(id, changes);
    },
    async bulkPut(categoriesToAdd: Category[]): Promise<void> {
      await categories.bulkPut(categoriesToAdd);
    },
    async remove(id: string): Promise<void> {
      await categories.delete(id);
    },
  };
}
