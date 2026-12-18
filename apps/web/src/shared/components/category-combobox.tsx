import { useMemo, useState } from 'react'
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from './ui/combobox'
import { LIMITS, matchesQuery, normalizeText } from '@sevd/core'
import type { Category } from '@sevd/core'
import { Inbox, Plus, Search } from 'lucide-react'
import IconCategory from '@/shared/components/icon-category'
import { cn } from '@/lib/utils'

type CategoryOption =
  | { key: 'inbox'; type: 'inbox'; label: string }
  | { key: string; type: 'category'; label: string; category: Category }
  | { key: 'create'; type: 'create'; label: string; name: string }

const INBOX_OPTION: CategoryOption = {
  key: 'inbox',
  type: 'inbox',
  label: 'Inbox (Sem Categoria)',
}

export interface CategoryComboboxProps {
  categories: Category[]
  value: string | null
  onChange: (categoryId: string | null) => void
  onCreateCategory?: (name: string) => void | Promise<void>
  disabled?: boolean
  id?: string
  className?: string
}

export function CategoryCombobox({
  categories,
  value,
  onChange,
  onCreateCategory,
  disabled = false,
  id,
  className,
}: CategoryComboboxProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')

  const selectedCategory = useMemo(
    () => (value ? (categories.find((cat) => cat.id === value) ?? null) : null),
    [categories, value],
  )

  const selectedOption: CategoryOption = useMemo(() => {
    if (!selectedCategory) return INBOX_OPTION
    return {
      key: selectedCategory.id,
      type: 'category',
      label: selectedCategory.name,
      category: selectedCategory,
    }
  }, [selectedCategory])

  const options = useMemo<CategoryOption[]>(() => {
    const trimmed = query.trim()
    const normalizedQuery = normalizeText(trimmed)

    const filtered: CategoryOption[] = categories
      .filter((cat) => matchesQuery(cat.name, trimmed))
      .map((category) => ({
        key: category.id,
        type: 'category',
        label: category.name,
        category,
      }))

    const hasExactMatch =
      normalizedQuery === 'inbox' ||
      categories.some((cat) => normalizeText(cat.name) === normalizedQuery)

    const canCreate =
      Boolean(onCreateCategory) &&
      trimmed.length > 0 &&
      trimmed.length <= LIMITS.CATEGORY_NAME_MAX_LENGTH &&
      !hasExactMatch

    const result: CategoryOption[] = [INBOX_OPTION, ...filtered]

    if (canCreate) {
      result.push({
        key: 'create',
        type: 'create',
        label: `Criar "${trimmed}"`,
        name: trimmed,
      })
    }

    return result
  }, [categories, query, onCreateCategory])

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen)
    if (!nextOpen) {
      setQuery('')
    }
  }

  const handleValueChange = (option: CategoryOption | null) => {
    if (!option || option.type === 'inbox') {
      onChange(null)
      setOpen(false)
      setQuery('')
      return
    }

    if (option.type === 'create') {
      onCreateCategory?.(option.name)
      setOpen(false)
      setQuery('')
      return
    }

    onChange(option.category.id)
    setOpen(false)
    setQuery('')
  }

  return (
    <Combobox<CategoryOption>
      items={options}
      value={selectedOption}
      onValueChange={handleValueChange}
      open={open}
      onOpenChange={handleOpenChange}
      inputValue={query}
      onInputValueChange={(nextQuery) => setQuery(nextQuery)}
      filter={null}
      autoHighlight
      disabled={disabled}
      itemToStringLabel={(option) => option.label}
      isItemEqualToValue={(a, b) => a.key === b.key}
    >
      <ComboboxTrigger
        id={id}
        className={cn(
          'min-h-11 flex flex-row w-full items-center justify-between gap-2 rounded-md border border-input bg-background p-2 text-sm text-foreground transition-colors',
          'hover:bg-accent/50 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none',
          'disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
      >
        <span className="flex items-center gap-2 truncate">
          {selectedCategory ? (
            <>
              <IconCategory
                type={selectedCategory.icon}
                color={selectedCategory.color}
                className="size-4 shrink-0"
              />
              <span className="truncate">{selectedCategory.name}</span>
            </>
          ) : (
            <>
              <Inbox className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="truncate">{INBOX_OPTION.label}</span>
            </>
          )}
        </span>
      </ComboboxTrigger>

      <ComboboxContent
        sideOffset={4}
        className="overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-md"
      >
        <div className="min-h-11 flex items-center gap-2 border-b border-border px-3">
          <Search
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground"
          />
          <ComboboxInput
            aria-label="Filtrar categoria"
            placeholder="Buscar categoria..."
            maxLength={LIMITS.CATEGORY_NAME_MAX_LENGTH}
            showTrigger={false}
            className="flex-1 border-0 bg-transparent text-sm text-foreground shadow-none outline-none placeholder:text-muted-foreground"
          />
        </div>

        <ComboboxList className="max-h-60 overflow-y-auto p-1">
          {(option: CategoryOption) => (
            <ComboboxItem
              key={option.key}
              value={option}
              className={cn(
                'min-h-11 cursor-pointer rounded-md text-sm',
                option.type === 'create' && 'font-medium text-primary',
              )}
            >
              {option.type === 'inbox' && (
                <Inbox className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              )}
              {option.type === 'category' && (
                <IconCategory
                  type={option.category.icon}
                  color={option.category.color}
                  className="size-4 shrink-0"
                />
              )}
              {option.type === 'create' && <Plus className="size-4 shrink-0" />}

              <span className="min-w-0 flex-1 truncate">
                {option.type === 'create'
                  ? `Criar "${option.name}"`
                  : option.label}
              </span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
