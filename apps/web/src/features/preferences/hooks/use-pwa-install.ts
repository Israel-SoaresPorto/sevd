import { useCallback, useMemo, useState, useSyncExternalStore } from 'react'
import { detectDeviceCapabilities, pwaInstallStore } from '@/lib/pwa-install'
import type { DeviceCapabilities, PwaInstallStore } from '@/lib/pwa-install'

export interface UsePwaInstallDeps {
  store?: PwaInstallStore
  capabilities?: DeviceCapabilities
}

export function usePwaInstall(deps?: UsePwaInstallDeps) {
  const store = deps?.store ?? pwaInstallStore
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot)
  const [isPrompting, setIsPrompting] = useState(false)

  const capabilities = useMemo<DeviceCapabilities>(
    () => deps?.capabilities ?? detectDeviceCapabilities(),
    [deps?.capabilities],
  )

  const isInstalled = snapshot.isInstalled || capabilities.isStandalone
  const canInstall = snapshot.canInstall && !isInstalled

  const promptInstall = useCallback(async () => {
    if (isPrompting) return 'unavailable' as const
    setIsPrompting(true)
    try {
      return await store.promptInstall()
    } finally {
      setIsPrompting(false)
    }
  }, [isPrompting, store])

  return {
    canInstall,
    isInstalled,
    isPrompting,
    capabilities,
    promptInstall,
  }
}
