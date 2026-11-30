import { describe, expect, it, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import useThemeSync, {
  applyTheme,
  resolveIsDark,
} from '@/shared/hooks/use-theme'
import { preferencesService } from '@/services/preferences.service'

class MockMediaQueryList extends EventTarget implements MediaQueryList {
  matches = false
  readonly media = '(prefers-color-scheme: dark)'
  onchange: MediaQueryList['onchange'] = null

  addListener(listener: Parameters<MediaQueryList['addListener']>[0]): void {
    this.addEventListener('change', listener as EventListener)
  }

  removeListener(
    listener: Parameters<MediaQueryList['removeListener']>[0],
  ): void {
    this.removeEventListener('change', listener as EventListener)
  }
}

describe('Theme Hook', () => {
  describe('resolveIsDark', () => {
    it.each([
      ['dark', false, true],
      ['light', true, false],
      ['system', true, true],
    ] as const)('define se o tema é %s', (theme, isDark, expected) => {
      const result = resolveIsDark(theme, isDark)
      expect(result).toBe(expected)
    })
  })

  describe('applyTheme', () => {
    it('aplica o tema escuro', () => {
      document.documentElement.classList.remove('dark')
      const isDarkMode = true
      applyTheme(isDarkMode)
      expect(document.documentElement.classList.contains('dark')).toBe(true)
    })

    it('aplica o tema claro', () => {
      document.documentElement.classList.add('dark')
      const isDarkMode = false
      applyTheme(isDarkMode)
      expect(document.documentElement.classList.contains('dark')).toBe(false)
    })
  })

  describe('useThemeSync', () => {
    it('sincroniza o tema com as preferências do usuário (light/dark)', () => {
      renderHook(() => useThemeSync())

      act(() => {
        preferencesService.updatePreferences({ theme: 'dark' })
      })

      expect(document.documentElement.classList.contains('dark')).toBe(true)

      act(() => {
        preferencesService.updatePreferences({ theme: 'light' })
      })

      expect(document.documentElement.classList.contains('dark')).toBe(false)
    })

    it('sincroniza o tema com as preferências do usuário (system)', () => {
      const mockMediaQuery = new MockMediaQueryList()

      vi.stubGlobal('matchMedia', () => mockMediaQuery)

      renderHook(() => useThemeSync())

      act(() => {
        preferencesService.updatePreferences({ theme: 'system' })
      })

      expect(document.documentElement.classList.contains('dark')).toBe(false)

      // Simula a mudança do sistema para o modo escuro
      act(() => {
        mockMediaQuery.matches = true
        mockMediaQuery.dispatchEvent(new Event('change'))
      })

      expect(document.documentElement.classList.contains('dark')).toBe(true)
    })

    it('remove o listener de mudança de tema ao desmontar o hook', () => {
      const mockMediaQuery = new MockMediaQueryList()

      vi.stubGlobal('matchMedia', () => mockMediaQuery)

      const { unmount } = renderHook(() => useThemeSync())

      const removeEventListenerSpy = vi.spyOn(
        window.matchMedia('(prefers-color-scheme: dark)'),
        'removeEventListener',
      )

      act(() => {
        preferencesService.updatePreferences({ theme: 'system' })
      })

      unmount()

      expect(removeEventListenerSpy).toHaveBeenCalledWith('change', expect.any(Function))
    })
  })
})
