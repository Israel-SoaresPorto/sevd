import { describe, expect, it } from 'vitest'
import { DEFAULT_PREFERENCES } from '@sevd/core'
import type { UserPreferences } from '@sevd/core'
import {
  createPreferencesRepository,
  PREFERENCES_STORAGE_KEY,
} from '@/data/local/repositories/preferences'

describe('Repositório de Preferências do Usuário', () => {
  it('deve retornar preferências padrão quando storage for vazio', async () => {
    const repository = createPreferencesRepository(localStorage)

    const preferences = repository.get()

    expect(preferences).toEqual(DEFAULT_PREFERENCES)
  })

  it('deve retornar preferências padrão quando storage contiver dados inválidos', async () => {
    const repository = createPreferencesRepository(localStorage)

    localStorage.setItem(PREFERENCES_STORAGE_KEY, 'dados inválidos')

    const preferences = repository.get()

    expect(preferences).toEqual(DEFAULT_PREFERENCES)
  })

  it('deve salvar e recuperar preferências do usuário corretamente', async () => {
    const repository = createPreferencesRepository(localStorage)

    const patch = {
      theme: 'dark',
      viewMode: 'compact',
    } as Partial<UserPreferences>

    repository.save(patch)

    const preferences = repository.get()

    expect(preferences).toMatchObject({
      theme: patch.theme,
      viewMode: patch.viewMode,
      sortBy: DEFAULT_PREFERENCES.sortBy,
      fetchMetadata: DEFAULT_PREFERENCES.fetchMetadata,
      faviconMode: DEFAULT_PREFERENCES.faviconMode,
      lastBackupAt: DEFAULT_PREFERENCES.lastBackupAt,
    })
  })
})
