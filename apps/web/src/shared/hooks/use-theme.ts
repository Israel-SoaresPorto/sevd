import usePreferences from '@/features/preferences/hooks/use-preferences'
import type { UserPreferences } from '@sevd/core'
import { useEffect } from 'react'

const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)'

export function resolveIsdark(
  theme: UserPreferences['theme'],
  prefersDarkMode: boolean,
) {
  if (theme === 'dark') return true
  if (theme === 'light') return false
  return prefersDarkMode
}

export function applyTheme(isDarkMode: boolean) {
  document.documentElement.classList.toggle('dark', isDarkMode)
}

export default function useThemeSync() {
  const { preferences } = usePreferences()
  const { theme } = preferences

  useEffect(() => {
    const mediaQuery = window.matchMedia(DARK_MEDIA_QUERY)

    const sync = () => {
      const isDarkMode = resolveIsdark(theme, mediaQuery.matches)
      applyTheme(isDarkMode)
    }

    sync()

    if (theme !== 'system') return

    mediaQuery.addEventListener('change', sync)

    return () => {
      mediaQuery.removeEventListener('change', sync)
    }
  }, [theme])
}
