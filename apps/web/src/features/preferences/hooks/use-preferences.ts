import { useSyncExternalStore } from 'react'
import { preferencesService } from '@/services/preferences.service'

export default function usePreferences() {
  const preferences = useSyncExternalStore(
    preferencesService.subscribe,
    preferencesService.getPreferences,
  )

  return {
    preferences,
    updatePreferences: preferencesService.updatePreferences,
  }
}
