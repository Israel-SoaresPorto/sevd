import { useEffect } from 'react'
import type { RefObject } from 'react'
import { isEditableTarget } from '../utils/dashboard-filters'

export function useSearchShortcut(
  inputRef: RefObject<HTMLInputElement | null>,
  enabled = true,
) {
  useEffect(() => {
    if (!enabled) return

    const handleKeyDown = (event: KeyboardEvent) => {
      const isCtrlOrCmdK =
        (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k'

      if (isCtrlOrCmdK) {
        event.preventDefault()
        inputRef.current?.focus()
        inputRef.current?.select()
        return
      }

      const isSlashShortcut =
        event.key === '/' &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !isEditableTarget(event.target)

      if (isSlashShortcut) {
        event.preventDefault()
        inputRef.current?.focus()
        inputRef.current?.select()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [inputRef, enabled])
}
