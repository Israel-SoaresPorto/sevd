import { useId, useMemo, useRef, useState } from 'react'
import { LIMITS, matchesQuery, normalizeTag } from '@sevd/core'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface TagChipsProps {
  value: string[]
  onChange: (tags: string[]) => void
  suggestions?: string[]
  disabled?: boolean
  id?: string
  className?: string
}

export function TagChips({
  value,
  onChange,
  suggestions = [],
  disabled = false,
  id,
  className,
}: TagChipsProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const listboxId = `${inputId}-suggestions`

  const [inputValue, setInputValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)

  const isLimitReached = value.length >= LIMITS.MAX_TAGS_PER_BOOKMARK

  const filteredSuggestions = useMemo(() => {
    if (isLimitReached) return []
    const query = normalizeTag(inputValue)
    return suggestions.filter(
      (tag) => !value.includes(tag) && matchesQuery(tag, query),
    )
  }, [suggestions, value, inputValue, isLimitReached])

  const addTag = (raw: string) => {
    if (disabled) return

    if (value.length >= LIMITS.MAX_TAGS_PER_BOOKMARK) {
      setError(`Limite de ${LIMITS.MAX_TAGS_PER_BOOKMARK} tags atingido.`)
      return
    }

    const normalized = normalizeTag(raw)
    if (!normalized) {
      setInputValue('')
      setError(null)
      return
    }

    if (normalized.length > LIMITS.TAG_MAX_LENGTH) {
      setError(
        `Cada tag pode ter no máximo ${LIMITS.TAG_MAX_LENGTH} caracteres.`,
      )
      return
    }

    if (value.includes(normalized)) {
      setInputValue('')
      setError(null)
      setActiveIndex(-1)
      return
    }

    onChange([...value, normalized])
    setInputValue('')
    setError(null)
    setActiveIndex(-1)
  }

  const removeTag = (tagToRemove: string) => {
    if (disabled) return
    onChange(value.filter((tag) => tag !== tagToRemove))
    setError(null)
    inputRef.current?.focus()
  }

  const handleInputChange = (next: string) => {
    setError(null)

    if (next.includes(',')) {
      const parts = next.split(',')
      const lastPart = parts.pop() ?? ''
      let nextTags = [...value]

      for (const part of parts) {
        if (nextTags.length >= LIMITS.MAX_TAGS_PER_BOOKMARK) {
          setError(`Limite de ${LIMITS.MAX_TAGS_PER_BOOKMARK} tags atingido.`)
          break
        }
        const normalized = normalizeTag(part)
        if (!normalized) continue
        if (normalized.length > LIMITS.TAG_MAX_LENGTH) {
          setError(
            `Cada tag pode ter no máximo ${LIMITS.TAG_MAX_LENGTH} caracteres.`,
          )
          continue
        }
        if (!nextTags.includes(normalized)) {
          nextTags = [...nextTags, normalized]
        }
      }

      if (nextTags.length !== value.length) {
        onChange(nextTags)
      }
      setInputValue(lastPart)
      setActiveIndex(-1)
      return
    }

    setInputValue(next)
    setIsOpen(true)
    setActiveIndex(-1)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      if (isOpen) {
        event.preventDefault()
        event.stopPropagation()
        setIsOpen(false)
        setActiveIndex(-1)
      }
      return
    }

    if (event.key === 'ArrowDown' && filteredSuggestions.length > 0) {
      event.preventDefault()
      setIsOpen(true)
      setActiveIndex((prev) =>
        prev < filteredSuggestions.length - 1 ? prev + 1 : 0,
      )
      return
    }

    if (event.key === 'ArrowUp' && filteredSuggestions.length > 0) {
      event.preventDefault()
      setIsOpen(true)
      setActiveIndex((prev) =>
        prev > 0 ? prev - 1 : filteredSuggestions.length - 1,
      )
      return
    }

    if (event.key === 'Enter' || event.key === ',') {
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
        return
      }
      event.preventDefault()

      if (
        isOpen &&
        activeIndex >= 0 &&
        activeIndex < filteredSuggestions.length
      ) {
        addTag(filteredSuggestions[activeIndex])
      } else {
        addTag(inputValue)
      }
      return
    }

    if (event.key === 'Backspace' && inputValue === '' && value.length > 0) {
      event.preventDefault()
      removeTag(value[value.length - 1]!)
    }
  }

  const showDropdown = isOpen && filteredSuggestions.length > 0 && !disabled

  return (
    <div className={cn('relative flex flex-col gap-1.5', className)}>
      <div
        className={cn(
          'flex min-h-11 flex-wrap items-center gap-1.5 rounded-md border border-input bg-background px-2.5 py-1.5 text-sm',
          'focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/50',
          disabled && 'cursor-not-allowed opacity-50',
        )}
        onClick={() => inputRef.current?.focus()}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-sm bg-secondary px-2 py-1 text-xs font-medium text-secondary-foreground"
          >
            <span>#{tag}</span>
            <button
              type="button"
              disabled={disabled}
              aria-label={`Remover tag ${tag}`}
              onClick={(event) => {
                event.stopPropagation()
                removeTag(tag)
              }}
              className="relative inline-flex size-5 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none after:absolute after:-inset-2 after:content-['']"
            >
              <X aria-hidden="true" className="size-3" />
            </button>
          </span>
        ))}

        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls={showDropdown ? listboxId : undefined}
          aria-autocomplete="list"
          aria-invalid={Boolean(error)}
          value={inputValue}
          disabled={disabled || isLimitReached}
          placeholder={
            isLimitReached ? '' : 'Adicionar tag...'
          }
          onChange={(event) => handleInputChange(event.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsOpen(true)}
          onBlur={() => {
            setIsOpen(false)
            setActiveIndex(-1)
          }}
          className="min-h-8 min-w-28 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
        />

        <span
          aria-live="polite"
          className={cn(
            'ml-auto shrink-0 text-xs tabular-nums',
            isLimitReached
              ? 'font-medium text-amber-600 dark:text-amber-400'
              : 'text-muted-foreground',
          )}
        >
          {value.length}/{LIMITS.MAX_TAGS_PER_BOOKMARK}
        </span>
      </div>

      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}

      {showDropdown && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute top-full right-0 left-0 z-50 mt-1 max-h-48 overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md"
        >
          {filteredSuggestions.map((tag, index) => (
            <li
              key={tag}
              role="option"
              aria-selected={index === activeIndex}
              onMouseDown={(event) => {
                event.preventDefault()
                addTag(tag)
              }}
              className={cn(
                'flex min-h-11 cursor-pointer items-center rounded-md px-2.5 py-2 text-sm select-none',
                index === activeIndex
                  ? 'bg-accent text-accent-foreground'
                  : 'hover:bg-accent/60',
              )}
            >
              #{tag}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}