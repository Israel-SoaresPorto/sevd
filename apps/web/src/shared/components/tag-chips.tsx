import { useId, useMemo, useRef, useState } from 'react'
import { LIMITS, matchesQuery, normalizeTag } from '@sevd/core'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface TagChipsProps {
  value: string[]
  onChange: (tags: string[]) => void
  onError?: (message: string | null) => void
  suggestions?: string[]
  disabled?: boolean
  id?: string
  className?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

export function TagChips({
  value,
  onChange,
  onError,
  suggestions = [],
  disabled = false,
  id,
  className,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
}: TagChipsProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const listboxId = `${inputId}-suggestions`

  const [inputValue, setInputValue] = useState('')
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
      onError?.(`Limite de ${LIMITS.MAX_TAGS_PER_BOOKMARK} tags atingido.`)
      return
    }

    const normalized = normalizeTag(raw)
    if (!normalized) {
      setInputValue('')
      onError?.(null)
      return
    }

    if (normalized.length > LIMITS.TAG_MAX_LENGTH) {
      onError?.(
        `Cada tag pode ter no máximo ${LIMITS.TAG_MAX_LENGTH} caracteres.`,
      )
      return
    }

    if (value.includes(normalized)) {
      setInputValue('')
      onError?.(null)
      setActiveIndex(-1)
      return
    }

    onChange([...value, normalized])
    setInputValue('')
    onError?.(null)
    setActiveIndex(-1)
  }

  const removeTag = (tagToRemove: string) => {
    if (disabled) return
    onChange(value.filter((tag) => tag !== tagToRemove))
    onError?.(null)
    inputRef.current?.focus()
  }

  const handleInputChange = (next: string) => {
    onError?.(null)

    if (next.includes(',')) {
      const parts = next.split(',')
      let nextTags = [...value]

      for (const part of parts) {
        if (nextTags.length >= LIMITS.MAX_TAGS_PER_BOOKMARK) {
          onError?.(`Limite de ${LIMITS.MAX_TAGS_PER_BOOKMARK} tags atingido.`)
          break
        }
        const normalized = normalizeTag(part)
        if (!normalized) continue
        if (normalized.length > LIMITS.TAG_MAX_LENGTH) {
          onError?.(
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
      setInputValue('')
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
      removeTag(value[value.length - 1])
    }
  }

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    const pastedText = event.clipboardData.getData('text')

    if (pastedText.includes(',')) {
      event.preventDefault()
      handleInputChange(inputValue + pastedText)
    }
  }

  const showDropdown = isOpen && filteredSuggestions.length > 0 && !disabled
  const activeOptionId =
    showDropdown && activeIndex >= 0
      ? `${listboxId}-option-${activeIndex}`
      : undefined

  return (
    <div className={cn('relative flex flex-col gap-1.5', className)}>
      <div
        className={cn(
          'min-h-11 min-w-28 flex flex-wrap items-center gap-1.5 rounded-md border border-input bg-background px-1.5 py-1 text-sm',
          'focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/50',
          ariaInvalid &&
            'border-destructive focus-within:border-destructive focus-within:ring-destructive/20',
          disabled && 'cursor-not-allowed opacity-50',
        )}
        onClick={() => inputRef.current?.focus()}
      >
        {value.map((tag) => (
          <span
            key={tag}
            aria-label={`Tag ${tag}`}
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
              className="relative inline-flex size-4 text-secondary-foreground items-center justify-center rounded-sm hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none after:absolute after:-inset-3.5 after:content-[''] cursor-pointer"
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
          aria-activedescendant={activeOptionId}
          aria-autocomplete="list"
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
          value={inputValue}
          disabled={disabled || isLimitReached}
          placeholder={isLimitReached ? '' : 'Adicionar tag...'}
          onChange={(event) => handleInputChange(event.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsOpen(true)}
          onBlur={() => {
            setIsOpen(false)
            setActiveIndex(-1)
          }}
          onPaste={handlePaste}
          className="min-h-9 min-w-28 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
        />
      </div>

      {showDropdown && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute top-full right-0 left-0 z-50 mt-1 max-h-48 overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md"
        >
          {filteredSuggestions.map((tag, index) => (
            <li
              key={tag}
              id={`${listboxId}-option-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              onMouseDown={(event) => {
                event.preventDefault()
                addTag(tag)
              }}
              className={cn(
                'min-h-11 flex cursor-pointer items-center rounded-md px-2.5 py-2 text-sm select-none',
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