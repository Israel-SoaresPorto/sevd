import type { UserPreferences } from '@sevd/core'
import { DEFAULT_PREFERENCES } from '@sevd/core'

export const PREFERENCES_STORAGE_KEY = 'sevd_preferences'

export function createPreferencesRepository(storage: Storage = localStorage) {
  return {
    get(): UserPreferences {
      try {
        const stored = storage.getItem(PREFERENCES_STORAGE_KEY)

        if (!stored) {
          return { ...DEFAULT_PREFERENCES }
        }

        const parsed: unknown = JSON.parse(stored)

        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return {
            ...DEFAULT_PREFERENCES,
          }
        }

        return {
            ...DEFAULT_PREFERENCES,
            ...parsed as Partial<UserPreferences>,
        }
      } catch (error) {
        return { ...DEFAULT_PREFERENCES }
      }
    },
    save(patch: Partial<UserPreferences>): UserPreferences {
      try {
        const current = this.get()
        const next = { ...current, ...patch }
        storage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(next))

        return next
      } catch (error) {
        return { ...DEFAULT_PREFERENCES }
      }
    },
  }
}
