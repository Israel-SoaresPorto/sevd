import { useId, useState } from 'react'
import {
  CATEGORY_ICONS,
  COLOR_TOKENS,
  DuplicateNameError,
  LIMITS,
  getDeterministicColor,
} from '@sevd/core'
import type { Category, CategoryIcon, ColorToken } from '@sevd/core'
import { Check, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Field, FieldError, FieldLabel } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import Count from '@/shared/components/count'
import IconCategory from '@/shared/components/icon-category'
import type { CategoryFormInput } from '../hooks/use-categories'
import type { UseModalState } from '@/shared/hooks/use-modal'
import {
  GroupKeyDown,
  GroupKeyDownItem,
} from '@/shared/components/group-keydown'

const COLOR_LABELS: Record<ColorToken, string> = {
  blue: 'Azul',
  indigo: 'Índigo',
  emerald: 'Esmeralda',
  rose: 'Rosa',
  amber: 'Âmbar',
  cyan: 'Ciano',
  violet: 'Violeta',
  zinc: 'Zinco',
}

export const CATEGORY_COLOR_BG_CLASSES: Record<ColorToken, string> = {
  blue: 'bg-token-blue-bg text-token-blue-fg',
  indigo: 'bg-token-indigo-bg text-token-indigo-fg',
  emerald: 'bg-token-emerald-bg text-token-emerald-fg',
  rose: 'bg-token-rose-bg text-token-rose-fg',
  amber: 'bg-token-amber-bg text-token-amber-fg',
  cyan: 'bg-token-cyan-bg text-token-cyan-fg',
  violet: 'bg-token-violet-bg text-token-violet-fg',
  zinc: 'bg-token-zinc-bg text-token-zinc-fg',
}

export const CATEGORY_COLOR_BORDER_CLASSES: Record<ColorToken, string> = {
  blue: 'border-token-blue-fg ring-2 ring-token-blue-fg/50',
  indigo: 'border-token-indigo-fg ring-2 ring-token-indigo-fg/50',
  emerald: 'border-token-emerald-fg ring-2 ring-token-emerald-fg/50',
  rose: 'border-token-rose-fg ring-2 ring-token-rose-fg/50',
  amber: 'border-token-amber-fg ring-2 ring-token-amber-fg/50',
  cyan: 'border-token-cyan-fg ring-2 ring-token-cyan-fg/50',
  violet: 'border-token-violet-fg ring-2 ring-token-violet-fg/50',
  zinc: 'border-token-zinc-fg ring-2 ring-token-zinc-fg/50',
}

export const CATEGORY_COLOR_CLASSES_HOVER: Record<ColorToken, string> = {
  blue: 'hover:bg-token-blue-bg/70',
  indigo: 'hover:bg-token-indigo-bg/70',
  emerald: 'hover:bg-token-emerald-bg/70',
  rose: 'hover:bg-token-rose-bg/70',
  amber: 'hover:bg-token-amber-bg/70',
  cyan: 'hover:bg-token-cyan-bg/70',
  violet: 'hover:bg-token-violet-bg/70',
  zinc: 'hover:bg-token-zinc-bg/70',
}

export interface CategoryFormModalProps {
  state: UseModalState<Category>
  onOpenChange: (open: boolean) => void
  onSubmit: (input: CategoryFormInput) => Promise<void>
}

export function CategoryFormModal({
  state,
  onOpenChange,
  onSubmit,
}: CategoryFormModalProps) {
  const isEdit = state.open && state.mode === 'edit'

  return (
    <Dialog open={state.open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[90dvh] flex-col gap-4 overflow-hidden sm:max-w-lg"
      >
        <DialogClose
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Fechar modal"
              className="absolute top-3 right-3 min-h-11 min-w-11"
            />
          }
        >
          <X aria-hidden="true" className="size-4" />
        </DialogClose>

        {state.open && (
          <>
            <DialogHeader className="shrink-0 pr-10">
              <DialogTitle>
                {isEdit ? 'Editar categoria' : 'Nova categoria'}
              </DialogTitle>
              <DialogDescription>
                {isEdit
                  ? 'Atualize o nome, a cor ou o ícone desta categoria.'
                  : 'Crie uma categoria escolhendo nome, cor e ícone.'}
              </DialogDescription>
            </DialogHeader>

            <CategoryFormContent
              key={state.mode === 'edit' ? state.data.id : 'create'}
              mode={state.mode}
              existingCategory={state.mode === 'edit' ? state.data : undefined}
              onSubmit={onSubmit}
              onCancel={() => onOpenChange(false)}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

interface CategoryFormContentProps {
  mode: 'create' | 'edit'
  existingCategory?: Category
  onSubmit: (input: CategoryFormInput) => Promise<void>
  onCancel: () => void
}

function CategoryFormContent({
  mode,
  existingCategory,
  onSubmit,
  onCancel,
}: CategoryFormContentProps) {
  const formId = useId()
  const nameInputId = `${formId}-name`
  const nameErrorId = `${formId}-name-error`

  const [name, setName] = useState(existingCategory?.name ?? '')
  const [color, setColor] = useState<ColorToken>(
    existingCategory?.color ?? 'blue',
  )
  const [icon, setIcon] = useState<CategoryIcon>(
    existingCategory?.icon ?? 'Folder',
  )
  const [isColorTouched, setIsColorTouched] = useState(mode === 'edit')
  const [nameError, setNameError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleNameChange = (nextValue: string) => {
    setName(nextValue)
    if (nameError) {
      setNameError(null)
    }
    if (mode === 'create' && !isColorTouched) {
      setColor(nextValue.trim() ? getDeterministicColor(nextValue) : 'blue')
    }
  }

  const handleColorSelect = (nextColor: ColorToken) => {
    setColor(nextColor)
    setIsColorTouched(true)
  }

  const submitForm = async () => {
    const trimmed = name.trim()
    if (!trimmed) {
      setNameError('Informe um nome para a categoria.')
      return
    }

    if (isSubmitting) return

    setIsSubmitting(true)
    setNameError(null)

    try {
      await onSubmit({
        name: trimmed,
        color,
        icon,
      })
    } catch (error) {
      if (error instanceof DuplicateNameError) {
        setNameError(error.message)
      } else if (error instanceof Error && error.message) {
        setNameError(error.message)
      } else {
        setNameError('Não foi possível salvar a categoria. Tente novamente.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void submitForm()
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLFormElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault()
      void submitForm()
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="flex-1 space-y-4 overflow-y-auto px-0.5 py-1">
        <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 px-3 py-2.5">
          <span
            className={cn(
              'flex size-10 shrink-0 items-center justify-center rounded-lg',
              CATEGORY_COLOR_BG_CLASSES[color],
            )}
          >
            <IconCategory type={icon} color={color} className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">
              {name.trim() || 'Pré-visualização da categoria'}
            </p>
            <p className="text-xs text-muted-foreground">
              {COLOR_LABELS[color]} · {icon}
            </p>
          </div>
        </div>

        <Field data-invalid={Boolean(nameError) || undefined}>
          <div className="flex items-center justify-between gap-2">
            <FieldLabel htmlFor={nameInputId}>Nome</FieldLabel>
            <Count value={name.length} max={LIMITS.CATEGORY_NAME_MAX_LENGTH} />
          </div>
          <Input
            id={nameInputId}
            type="text"
            maxLength={LIMITS.CATEGORY_NAME_MAX_LENGTH}
            placeholder="Ex.: Desenvolvimento, Leitura..."
            value={name}
            disabled={isSubmitting}
            aria-invalid={Boolean(nameError)}
            aria-describedby={nameError ? nameErrorId : undefined}
            onChange={(event) => handleNameChange(event.target.value)}
            className="min-h-11"
          />
          {nameError && <FieldError id={nameErrorId}>{nameError}</FieldError>}
        </Field>

        <Field>
          <FieldLabel>Cor</FieldLabel>
          <GroupKeyDown
            aria-label="Cor da categoria"
            className="grid grid-cols-4 gap-2 sm:grid-cols-8"
          >
            {COLOR_TOKENS.map((token) => {
              const isSelected = color === token
              return (
                <GroupKeyDownItem
                  key={token}
                  tabIndex={isSelected ? 0 : -1}
                  aria-checked={isSelected}
                  aria-label={COLOR_LABELS[token]}
                  title={COLOR_LABELS[token]}
                  disabled={isSubmitting}
                  onClick={() => handleColorSelect(token)}
                  className={cn(
                    'flex min-h-11 min-w-11 items-center justify-center transition-all focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                    CATEGORY_COLOR_CLASSES_HOVER[token],
                    CATEGORY_COLOR_BG_CLASSES[token],
                    isSelected
                      ? CATEGORY_COLOR_BORDER_CLASSES[token]
                      : 'border-border/60 hover:border-foreground/40',
                  )}
                >
                  {isSelected ? (
                    <Check aria-hidden="true" className="size-4" />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="size-2.5 rounded-full bg-current"
                    />
                  )}
                </GroupKeyDownItem>
              )
            })}
          </GroupKeyDown>
        </Field>

        <Field>
          <FieldLabel>Ícone</FieldLabel>
          <GroupKeyDown
            aria-label="Ícone da categoria"
            className="grid grid-cols-6 gap-1.5"
          >
            {CATEGORY_ICONS.map((iconName) => {
              const isSelected = icon === iconName
              return (
                <GroupKeyDownItem
                  key={iconName}
                  tabIndex={isSelected ? 0 : -1}
                  aria-checked={isSelected}
                  aria-label={iconName}
                  title={iconName}
                  disabled={isSubmitting}
                  onClick={() => setIcon(iconName)}
                  className={cn(
                    'flex min-h-11 min-w-11 items-center justify-center transition-all focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                    CATEGORY_COLOR_CLASSES_HOVER[color],
                    CATEGORY_COLOR_BG_CLASSES[color],
                    isSelected
                      ? cn(
                          CATEGORY_COLOR_BORDER_CLASSES[color],
                          CATEGORY_COLOR_BG_CLASSES[color],
                        )
                      : 'border-border bg-background hover:bg-muted',
                  )}
                >
                  <IconCategory
                    type={iconName}
                    color={color}
                    className="size-4"
                  />
                </GroupKeyDownItem>
              )
            })}
          </GroupKeyDown>
        </Field>
      </div>

      <footer className="mt-4 flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isSubmitting}
          className="min-h-11 px-4"
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="min-h-11 flex-1 px-4 sm:flex-none"
        >
          {isSubmitting
            ? 'Salvando...'
            : mode === 'edit'
              ? 'Salvar Alterações'
              : 'Criar Categoria'}
        </Button>
      </footer>
    </form>
  )
}
