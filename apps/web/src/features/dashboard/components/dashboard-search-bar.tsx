import { useEffect, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/shared/components/ui/input-group'
import { useSearchShortcut } from '../hooks/use-search-shortcut'

export const SEARCH_DEBOUNCE_MS = 150

export interface DashboardSearchBarProps {
  value: string
  onChange: (query: string) => void
  debounceMs?: number
  shortcutEnabled?: boolean
  className?: string
}

export function DashboardSearchBar({
  value,
  onChange,
  debounceMs = SEARCH_DEBOUNCE_MS,
  shortcutEnabled = true,
  className,
}: DashboardSearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState(value)
  const lastCommittedRef = useRef(value)

  useSearchShortcut(inputRef, shortcutEnabled)

  // Sincroniza o input quando a URL muda externamente (Voltar/Avançar, Limpar filtros)
  useEffect(() => {
    if (value !== lastCommittedRef.current) {
      lastCommittedRef.current = value
      setDraft(value)
    }
  }, [value])

  useEffect(() => {
    const trimmed = draft.trim()
    if (trimmed === lastCommittedRef.current.trim()) {
      return
    }

    if (debounceMs <= 0) {
      lastCommittedRef.current = trimmed
      onChange(trimmed)
      return
    }

    const timer = setTimeout(() => {
      lastCommittedRef.current = trimmed
      onChange(trimmed)
    }, debounceMs)

    return () => {
      clearTimeout(timer)
    }
  }, [draft, debounceMs, onChange])

  const handleClear = () => {
    setDraft('')
    lastCommittedRef.current = ''
    onChange('')
    inputRef.current?.focus()
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      if (draft) {
        event.preventDefault()
        handleClear()
      } else {
        inputRef.current?.blur()
      }
    }
  }

  return (
    <InputGroup className={cn('min-h-11 w-full max-w-md bg-muted', className)}>
      <InputGroupAddon>
        <Search aria-hidden="true" className="size-4 text-muted-foreground" />
      </InputGroupAddon>
      <InputGroupInput
        ref={inputRef}
        type="search"
        aria-label="Buscar links"
        placeholder="Buscar por título, domínio ou nota (/ ou Ctrl+K)"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
        className="min-h-11"
      />
      {draft && (
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Limpar busca"
            onClick={handleClear}
            className="min-h-9 min-w-9"
          >
            <X aria-hidden="true" className="size-4" />
          </InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  )
}
