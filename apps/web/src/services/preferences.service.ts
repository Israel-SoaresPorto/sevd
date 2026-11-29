import {
  createPreferencesRepository,
  PREFERENCES_STORAGE_KEY,
} from '@/data/local/repositories/preferences'
import type { UserPreferences } from '@sevd/core'

type Listener = () => void

export function createPreferencesService() {
  const preferencesRepository = createPreferencesRepository()
  let snapshot: UserPreferences = preferencesRepository.get()
  const listeners = new Set<Listener>()

  function notifyListeners() {
    for (const listener of listeners) {
      listener()
    }
  }

  function handleStorageEvent(event: StorageEvent) {
    if (event.key !== PREFERENCES_STORAGE_KEY && event.key !== null) {
      return
    }

    snapshot = preferencesRepository.get()
    notifyListeners()
  }

  function getPreferences(): UserPreferences {
    return snapshot
  }

  function updatePreferences(patch: Partial<UserPreferences>): UserPreferences {
    snapshot = preferencesRepository.save(patch)
    notifyListeners()
    return snapshot
  }

  function subscribe(listener: Listener) {
    const isFirstListener = listeners.size === 0
    listeners.add(listener)

    if (isFirstListener && typeof window !== 'undefined') {
      window.addEventListener('storage', handleStorageEvent)
    }

    return () => {
      listeners.delete(listener)
      if (listeners.size === 0 && typeof window !== 'undefined') {
        window.removeEventListener('storage', handleStorageEvent)
      }
    }
  }

  return {
    getPreferences,
    updatePreferences,
    subscribe,
  }
}

export const preferencesService = createPreferencesService()
