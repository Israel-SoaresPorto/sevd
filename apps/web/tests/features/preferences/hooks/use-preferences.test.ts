import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import usePreferences from '@/features/preferences/hooks/use-preferences'

describe('usePreferences', () => {
  it('retorna as preferências padrão', () => {
    const { result } = renderHook(() => usePreferences())
    expect(result.current.preferences).toEqual({
      theme: 'system',
      viewMode: 'cards',
      faviconMode: 'proxy',
      fetchMetadata: true,
      sortBy: 'newest',
      lastBackupAt: null,
    })
  })
  it('atualiza as preferências corretamente', () => {
    const { result } = renderHook(() => usePreferences())

    act(() => {
      result.current.updatePreferences({ theme: 'dark' })
    })
    
    expect(result.current.preferences.theme).toBe('dark')
  })
})
