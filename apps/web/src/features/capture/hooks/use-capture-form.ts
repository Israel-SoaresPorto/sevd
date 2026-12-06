import { useCallback, useMemo, useReducer, useRef, useState } from 'react'
import { extractDomain, isValidHttpUrl, normalizeUrl } from '@sevd/core'
import type { Bookmark, MetadataDTO } from '@sevd/core'
import { bookmarkService } from '@/services/bookmark.service'
import { captureService } from '@/services/capture.service'
import { categoryService } from '@/services/category.service'
import type {
  CaptureFormDeps,
  CaptureFormInitialValues,
  CaptureFormMode,
  CaptureSavedResult,
} from '../types'
import {
  captureFormReducer,
  createInitialCaptureFormState,
} from '../reducers/capture-form.reducer'
import { useCaptureFormOptions } from './use-capture-form-options'
import { useUrlEnrichment } from './use-url-enrichment'

export const URL_LOOKUP_DEBOUNCE_MS = 250

const DEFAULT_DEPS: CaptureFormDeps = {
  capture: captureService,
  category: categoryService,
  bookmark: bookmarkService,
}

export interface UseCaptureFormOptions {
  mode: CaptureFormMode
  initialValues?: CaptureFormInitialValues
  existingBookmark?: Bookmark
  fetchMetadata?: boolean
  lookupDebounceMs?: number
  onSaved: (result: CaptureSavedResult) => void
  deps?: Partial<CaptureFormDeps>
}

function getUrlError(
  urlTouched: boolean,
  url: string,
  isUrlValid: boolean,
): string | null {
  if (!urlTouched) return null
  if (!url.trim()) return 'Informe uma URL para salvar.'
  if (!isUrlValid) {
    return 'Informe uma URL válida começando com http:// ou https://.'
  }
  return null
}

export function useCaptureForm({
  mode,
  initialValues,
  existingBookmark,
  fetchMetadata = true,
  lookupDebounceMs = URL_LOOKUP_DEBOUNCE_MS,
  onSaved,
  deps,
}: UseCaptureFormOptions) {
  const services = useMemo<CaptureFormDeps>(
    () => ({
      capture: deps?.capture ?? DEFAULT_DEPS.capture,
      category: deps?.category ?? DEFAULT_DEPS.category,
      bookmark: deps?.bookmark ?? DEFAULT_DEPS.bookmark,
    }),
    [deps?.capture, deps?.category, deps?.bookmark],
  )

  const isEditMode = mode === 'edit' && Boolean(existingBookmark)

  const [state, dispatch] = useReducer(captureFormReducer, undefined, () =>
    createInitialCaptureFormState(initialValues, existingBookmark),
  )
  const [isSubmitting, setIsSubmitting] = useState(false)

  const initialNoteRef = useRef<string | undefined>(initialValues?.note?.trim())

  const isUrlValid = isValidHttpUrl(state.url)
  const domain = isUrlValid ? extractDomain(state.url) : ''
  const urlError = getUrlError(state.urlTouched, state.url, isUrlValid)

  const { categories, tagSuggestions, categoryError, createCategory } =
    useCaptureFormOptions({
      deps: { category: services.category, bookmark: services.bookmark },
    })

  const handleExistingFound = useCallback((bookmark: Bookmark) => {
    dispatch({
      type: 'HYDRATE_EXISTING',
      bookmark,
      initialNote: initialNoteRef.current,
    })
  }, [])

  const handleMetadata = useCallback((meta: MetadataDTO) => {
    dispatch({ type: 'APPLY_METADATA', meta })
  }, [])

  const {
    existingActive,
    isFetchingMetadata,
    markUrlSaved,
    clearSavedMark,
    enrichAfterSave,
  } = useUrlEnrichment({
    url: state.url,
    isUrlValid,
    enabled: !isEditMode,
    fetchMetadata,
    debounceMs: mode === 'external' ? 0 : lookupDebounceMs,
    needsTitle: !state.isTitleDirty,
    needsFavicon: !state.faviconUrl,
    onExistingFound: handleExistingFound,
    onMetadata: handleMetadata,
    deps: services.capture,
  })

  const handleCreateCategory = useCallback(
    async (name: string) => {
      const created = await createCategory(name)
      if (created) {
        dispatch({ type: 'SET_CATEGORY_ID', categoryId: created.id })
      }
    },
    [createCategory],
  )

  async function handleSubmit(event?: { preventDefault: () => void }) {
    event?.preventDefault()
    dispatch({ type: 'MARK_URL_TOUCHED' })
    dispatch({ type: 'SET_SUBMIT_ERROR', error: null })

    if (!isUrlValid || isSubmitting) {
      return
    }

    const trimmedUrl = state.url.trim()
    const currentNormalizedUrl = normalizeUrl(trimmedUrl)

    setIsSubmitting(true)
    // Mark before save so unmount cleanup does not abort in-flight metadata (Case B)
    markUrlSaved(currentNormalizedUrl)

    try {
      const result = await services.capture.saveOrUpdateBookmark({
        url: trimmedUrl,
        title: state.title.trim() || domain,
        note: state.note.trim() || undefined,
        categoryId: state.categoryId,
        tags: state.tags,
        faviconUrl: state.faviconUrl,
        isFavorite: state.isFavorite,
      })

      enrichAfterSave(result.bookmark)
      onSaved(result)
    } catch {
      clearSavedMark()
      dispatch({
        type: 'SET_SUBMIT_ERROR',
        error: 'Não foi possível salvar o link. Tente novamente.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const isAlreadySaved = Boolean(existingActive)

  return {
    // Values
    url: state.url,
    title: state.title,
    note: state.note,
    categoryId: state.categoryId,
    tags: state.tags,
    isFavorite: state.isFavorite,
    faviconUrl: state.faviconUrl,
    domain,
    categories,
    tagSuggestions,

    // Derived state
    isEditMode,
    isUrlValid,
    isAlreadySaved,
    isUpdateAction: isEditMode || isAlreadySaved,
    isFetchingMetadata,
    isSubmitting,
    canSubmit: isUrlValid && !isSubmitting,

    // Errors
    urlError,
    categoryError,
    tagError: state.tagError,
    submitError: state.submitError,

    // Handlers
    setUrl: (url: string) => dispatch({ type: 'CHANGE_URL', url }),
    markUrlTouched: () => dispatch({ type: 'MARK_URL_TOUCHED' }),
    setTitle: (title: string) => dispatch({ type: 'CHANGE_TITLE', title }),
    setNote: (note: string) => dispatch({ type: 'SET_NOTE', note }),
    setCategoryId: (categoryId: string | null) =>
      dispatch({ type: 'SET_CATEGORY_ID', categoryId }),
    setTags: (tags: string[]) => dispatch({ type: 'SET_TAGS', tags }),
    setTagError: (error: string | null) =>
      dispatch({ type: 'SET_TAG_ERROR', error }),
    toggleFavorite: () => dispatch({ type: 'TOGGLE_FAVORITE' }),
    handleCreateCategory,
    handleSubmit,
  }
}
