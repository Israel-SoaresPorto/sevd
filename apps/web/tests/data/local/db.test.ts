import { afterEach, describe, expect, it } from 'vitest';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { Bookmark } from '@sevd/core';
import { SevdDatabase } from '@/data/local/db';

describe('SevdDatabase', () => {
  let testDb: SevdDatabase;

  afterEach(async () => {
    await testDb.delete();
  });

  it('permite inserir dois bookmarks com a mesma normalizedUrl (ativo e lápide) sem ConstraintError', async () => {
    testDb = new SevdDatabase('sevd_test_db', {
      indexedDB: new IDBFactory(),
      IDBKeyRange,
    });

    const now = Date.now();
    const sharedNormalizedUrl = 'https://exemplo.com/artigo';

    const activeBookmark: Bookmark = {
      id: crypto.randomUUID(),
      url: 'https://exemplo.com/artigo',
      normalizedUrl: sharedNormalizedUrl,
      title: 'Artigo Ativo',
      domain: 'exemplo.com',
      categoryId: null,
      tags: ['dev'],
      isFavorite: false,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    const deletedBookmark: Bookmark = {
      ...activeBookmark,
      id: crypto.randomUUID(),
      title: 'Artigo Lápide',
      deletedAt: now - 1000,
    };

    await expect(
      testDb.bookmarks.bulkAdd([activeBookmark, deletedBookmark]),
    ).resolves.toBeDefined();

    const matches = await testDb.bookmarks
      .where('normalizedUrl')
      .equals(sharedNormalizedUrl)
      .toArray();

    expect(matches).toHaveLength(2);
  });
});