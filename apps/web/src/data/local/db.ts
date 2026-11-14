import Dexie from 'dexie';
import type {DexieOptions, EntityTable} from 'dexie';
import type { Bookmark, Category } from '@sevd/core';

export class SevdDatabase extends Dexie {
  bookmarks!: EntityTable<Bookmark, 'id'>;
  categories!: EntityTable<Category, 'id'>;

  constructor(name = 'sevd_db', options?: DexieOptions) {
    super(name, options);
    this.version(1).stores({
      bookmarks: 'id, normalizedUrl, domain, categoryId, *tags, createdAt, updatedAt',
      categories: 'id, name, updatedAt',
    });
  }
}

export const db = new SevdDatabase();