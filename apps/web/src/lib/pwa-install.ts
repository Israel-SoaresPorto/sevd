export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed'
    platform: string
  }>
  prompt: () => Promise<void>
}

export type DevicePlatform = 'android' | 'ios' | 'desktop'

export interface DeviceCapabilities {
  platform: DevicePlatform
  isStandalone: boolean
  supportsShareTarget: boolean
}

export interface PwaInstallSnapshot {
  canInstall: boolean
  isInstalled: boolean
}

type Listener = () => void

export function detectDeviceCapabilities(overrides?: {
  userAgent?: string
  isStandalone?: boolean
  maxTouchPoints?: number
}): DeviceCapabilities {
  const nav =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { standalone?: boolean })
      : undefined

  const ua = overrides?.userAgent ?? nav?.userAgent ?? ''
  const maxTouchPoints = overrides?.maxTouchPoints ?? nav?.maxTouchPoints ?? 0

  const isIos =
    /iphone|ipad|ipod/i.test(ua) ||
    (maxTouchPoints > 1 && /macintosh/i.test(ua))
  const isAndroid = !isIos && /android/i.test(ua)
  const platform: DevicePlatform = isIos
    ? 'ios'
    : isAndroid
      ? 'android'
      : 'desktop'

  const isStandalone =
    overrides?.isStandalone ??
    Boolean(
      (typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(display-mode: standalone)').matches) ||
        nav?.standalone === true,
    )

  return {
    platform,
    isStandalone,
    supportsShareTarget: platform === 'android',
  }
}

export function createPwaInstallStore() {
  let deferredPrompt: BeforeInstallPromptEvent | null = null
  let isInstalled = detectDeviceCapabilities().isStandalone
  let initialized = false
  let snapshot: PwaInstallSnapshot = {
    canInstall: false,
    isInstalled,
  }
  const listeners = new Set<Listener>()

  function updateSnapshot() {
    const nextCanInstall = Boolean(deferredPrompt) && !isInstalled
    if (
      snapshot.canInstall === nextCanInstall &&
      snapshot.isInstalled === isInstalled
    ) {
      return
    }
    snapshot = {
      canInstall: nextCanInstall,
      isInstalled,
    }
    for (const listener of listeners) {
      listener()
    }
  }

  function handleBeforeInstallPrompt(event: Event) {
    event.preventDefault()
    deferredPrompt = event as BeforeInstallPromptEvent
    updateSnapshot()
  }

  function handleAppInstalled() {
    deferredPrompt = null
    isInstalled = true
    updateSnapshot()
  }

  function init() {
    if (initialized || typeof window === 'undefined') {
      return
    }
    initialized = true
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)
  }

  function dispose() {
    if (!initialized || typeof window === 'undefined') {
      return
    }
    initialized = false
    window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.removeEventListener('appinstalled', handleAppInstalled)
  }

  function subscribe(listener: Listener) {
    init()
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  function getSnapshot(): PwaInstallSnapshot {
    return snapshot
  }

  async function promptInstall(): Promise<
    'accepted' | 'dismissed' | 'unavailable'
  > {
    if (!deferredPrompt) {
      return 'unavailable'
    }

    const promptEvent = deferredPrompt
    deferredPrompt = null
    updateSnapshot()

    try {
      await promptEvent.prompt()
      const choice = await promptEvent.userChoice
      if (choice.outcome === 'accepted') {
        isInstalled = true
        updateSnapshot()
      }
      return choice.outcome
    } catch {
      return 'dismissed'
    }
  }

  return {
    init,
    dispose,
    subscribe,
    getSnapshot,
    promptInstall,
  }
}

export type PwaInstallStore = ReturnType<typeof createPwaInstallStore>

export const pwaInstallStore = createPwaInstallStore()
