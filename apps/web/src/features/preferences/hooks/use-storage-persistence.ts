import { useEffect, useState } from 'react'

export type StoragePersistenceStatus =
  | 'loading'
  | 'persisted'
  | 'not-persisted'
  | 'unsupported'

export interface StoragePersistenceDeps {
  checkPersisted?: () => Promise<boolean | null>
}

async function defaultCheckPersisted(): Promise<boolean | null> {
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.storage?.persisted !== 'function'
  ) {
    return null
  }

  try {
    return await navigator.storage.persisted()
  } catch {
    return false
  }
}

export function useStoragePersistence(
  deps?: StoragePersistenceDeps,
): StoragePersistenceStatus {
  const checkPersisted = deps?.checkPersisted ?? defaultCheckPersisted
  const [status, setStatus] = useState<StoragePersistenceStatus>('loading')

  useEffect(() => {
    let cancelled = false

    const run = async () => {
      const persisted = await checkPersisted()
      if (cancelled) return

      if (persisted === null) {
        setStatus('unsupported')
      } else {
        setStatus(persisted ? 'persisted' : 'not-persisted')
      }
    }

    void run()

    return () => {
      cancelled = true
    }
  }, [checkPersisted])

  return status
}
