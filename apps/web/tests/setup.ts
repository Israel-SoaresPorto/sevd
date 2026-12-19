import { cleanup } from '@testing-library/react'
import { beforeEach, vi, afterEach } from 'vitest'
import '@testing-library/jest-dom/vitest'

const persist = vi.fn().mockResolvedValue(true)

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({
    needRefresh: [false, vi.fn()],
    offlineReady: [false, vi.fn()],
    updateServiceWorker: vi.fn(),
  }),
}))

function createMatchMedia(matches: boolean): (query: string) => MediaQueryList {
  return (query: string): MediaQueryList => ({
    matches,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(() => false),
  })
}

const createMemoryStorage = () => {
  const store = new Map<string, string>()
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
  }
}

afterEach(() => {
  cleanup()
})

beforeEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
  vi.stubGlobal('fetch', vi.fn<typeof fetch>())
  vi.stubGlobal('localStorage', createMemoryStorage())
  vi.stubGlobal('navigator', {
    storage: {
      persist,
    },
  })
  vi.stubGlobal('matchMedia', createMatchMedia(false))
})
