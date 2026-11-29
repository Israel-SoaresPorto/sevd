import { cleanup } from '@testing-library/react'
import { beforeEach, vi } from 'vitest'

const persist = vi.fn().mockResolvedValue(true)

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

beforeEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
  vi.stubGlobal('localStorage', createMemoryStorage())
  vi.stubGlobal('navigator', {
    storage: {
      persist,
    },
  })
  cleanup()
})
