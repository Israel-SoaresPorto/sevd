import { useId } from 'react'
import { LIMITS } from '@sevd/core'
import type { Bookmark } from '@sevd/core'
import { Loader2, Star } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import { CategoryCombobox } from '@/shared/components/category-combobox'
import { TagChips } from '@/shared/components/tag-chips'
import { FaviconAvatar } from '@/shared/components/favicon-avatar'
import Count from '@/shared/components/count'
import usePreferences from '@/features/preferences/hooks/use-preferences'
import { useCaptureForm } from '../hooks/use-capture-form'
import type {
  CaptureFormDeps,
  CaptureFormInitialValues,
  CaptureFormMode,
  CaptureSavedResult,
} from '../types'

export interface CaptureFormProps {
  mode: CaptureFormMode
  initialValues?: CaptureFormInitialValues
  existingBookmark?: Bookmark
  lookupDebounceMs?: number
  onSaved: (result: CaptureSavedResult) => void
  onCancel?: () => void
  deps?: Partial<CaptureFormDeps>
  className?: string
}

export function CaptureForm({
  mode,
  initialValues,
  existingBookmark,
  lookupDebounceMs,
  onSaved,
  onCancel,
  deps,
  className,
}: CaptureFormProps) {
  const formId = useId()
  const { preferences } = usePreferences()

  const form = useCaptureForm({
    mode,
    initialValues,
    existingBookmark,
    fetchMetadata: preferences.fetchMetadata,
    lookupDebounceMs,
    onSaved,
    deps,
  })

  const urlInputId = `${formId}-url`
  const urlErrorId = `${formId}-url-error`
  const titleInputId = `${formId}-title`
  const categoryInputId = `${formId}-category`
  const categoryErrorId = `${formId}-category-error`
  const tagsInputId = `${formId}-tags`
  const tagsErrorId = `${formId}-tags-error`
  const noteInputId = `${formId}-note`

  const handleFormKeyDown = (event: React.KeyboardEvent<HTMLFormElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault()
      void form.handleSubmit()
    }
  }

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit}
      onKeyDown={handleFormKeyDown}
      className={cn('flex max-h-full flex-col', className)}
    >
      <div className="flex-1 space-y-4 overflow-y-auto px-0.5 py-1">
        {form.isUrlValid && (
          <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 px-3 py-2.5">
            <FaviconAvatar
              domain={form.domain}
              faviconUrl={form.faviconUrl}
              faviconMode={preferences.faviconMode}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">
                {form.domain}
              </p>
              {form.isFetchingMetadata && (
                <p
                  aria-live="polite"
                  className="flex items-center gap-1.5 text-xs text-muted-foreground"
                >
                  <Loader2
                    aria-hidden="true"
                    className="size-3 animate-spin shrink-0"
                  />
                  <span>Buscando título da página...</span>
                </p>
              )}
            </div>
            {form.isAlreadySaved && <Badge variant="secondary">Já salvo</Badge>}
          </div>
        )}

        <Field data-invalid={Boolean(form.urlError) || undefined}>
          <FieldLabel htmlFor={urlInputId}>URL</FieldLabel>
          <Input
            id={urlInputId}
            type="url"
            inputMode="url"
            placeholder="https://exemplo.com"
            value={form.url}
            readOnly={form.isEditMode}
            disabled={form.isSubmitting}
            aria-invalid={Boolean(form.urlError)}
            aria-describedby={form.urlError ? urlErrorId : undefined}
            onChange={(event) => {
              if (!form.isEditMode) {
                form.setUrl(event.target.value)
              }
            }}
            onBlur={form.markUrlTouched}
            className="min-h-11 read-only:cursor-default read-only:bg-muted read-only:text-muted-foreground"
          />
          {form.urlError && (
            <FieldError id={urlErrorId}>{form.urlError}</FieldError>
          )}
        </Field>

        <Field>
          <div className="flex items-center justify-between gap-2">
            <FieldLabel htmlFor={titleInputId}>Título</FieldLabel>
            <Count value={form.title.length} max={LIMITS.TITLE_MAX_LENGTH} />
          </div>
          <Input
            id={titleInputId}
            type="text"
            maxLength={LIMITS.TITLE_MAX_LENGTH}
            placeholder={form.domain || 'Título do link'}
            value={form.title}
            disabled={form.isSubmitting}
            onChange={(event) => form.setTitle(event.target.value)}
            className="min-h-11"
          />
        </Field>

        <Field data-invalid={Boolean(form.categoryError) || undefined}>
          <FieldLabel htmlFor={categoryInputId}>Categoria</FieldLabel>
          <CategoryCombobox
            id={categoryInputId}
            categories={form.categories}
            value={form.categoryId}
            onChange={form.setCategoryId}
            onCreateCategory={form.handleCreateCategory}
            disabled={form.isSubmitting}
          />
          {form.categoryError && (
            <FieldError id={categoryErrorId}>{form.categoryError}</FieldError>
          )}
        </Field>

        <Field data-invalid={Boolean(form.tagError) || undefined}>
          <div className="flex items-center justify-between gap-2">
            <FieldLabel htmlFor={tagsInputId}>Tags</FieldLabel>
            <Count
              value={form.tags.length}
              max={LIMITS.MAX_TAGS_PER_BOOKMARK}
            />
          </div>
          <TagChips
            id={tagsInputId}
            value={form.tags}
            onChange={form.setTags}
            onError={form.setTagError}
            suggestions={form.tagSuggestions}
            disabled={form.isSubmitting}
            aria-invalid={Boolean(form.tagError)}
            aria-describedby={form.tagError ? tagsErrorId : undefined}
          />
          {form.tagError && (
            <FieldError id={tagsErrorId}>{form.tagError}</FieldError>
          )}
        </Field>

        <Field>
          <div className="flex items-center justify-between gap-2">
            <FieldLabel htmlFor={noteInputId}>Nota</FieldLabel>
            <Count value={form.note.length} max={LIMITS.NOTE_MAX_LENGTH} />
          </div>
          <Textarea
            id={noteInputId}
            rows={3}
            maxLength={LIMITS.NOTE_MAX_LENGTH}
            placeholder="Adicione uma nota opcional..."
            value={form.note}
            disabled={form.isSubmitting}
            onChange={(event) => form.setNote(event.target.value)}
            className="min-h-20 resize-y"
          />
        </Field>

        <div className="flex items-center justify-between gap-3 pt-1">
          <Button
            type="button"
            variant={form.isFavorite ? 'secondary' : 'outline'}
            aria-pressed={form.isFavorite}
            disabled={form.isSubmitting}
            onClick={form.toggleFavorite}
            className="min-h-11 gap-2 px-3"
          >
            <Star
              aria-hidden="true"
              className={cn(
                'size-4',
                form.isFavorite
                  ? 'fill-amber-400 text-amber-500'
                  : 'text-muted-foreground',
              )}
            />
            <span>{form.isFavorite ? 'Favorito' : 'Marcar como favorito'}</span>
          </Button>
        </div>

        {form.submitError && <FieldError>{form.submitError}</FieldError>}
      </div>

      <footer className="mt-4 flex items-center justify-end gap-2">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={form.isSubmitting}
            className="min-h-11 px-4"
          >
            Cancelar
          </Button>
        )}
        <Button
          type="submit"
          disabled={form.isSubmitting}
          className="min-h-11 flex-1 px-4 sm:flex-none"
        >
          {form.isSubmitting
            ? 'Salvando...'
            : form.isUpdateAction
              ? 'Atualizar Link'
              : 'Salvar Link'}
        </Button>
      </footer>
    </form>
  )
}

export default CaptureForm
