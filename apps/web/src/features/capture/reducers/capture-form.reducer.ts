import { LIMITS, truncateText } from '@sevd/core'
import type { Bookmark, MetadataDTO } from '@sevd/core'
import type { CaptureFormInitialValues } from '../types'

export interface CaptureFormState {
  url: string
  title: string
  note: string
  categoryId: string | null
  tags: string[]
  isFavorite: boolean
  faviconUrl: string | undefined
  isTitleDirty: boolean
  urlTouched: boolean
  submitError: string | null
  tagError: string | null
}

export type CaptureFormAction =
  | { type: 'CHANGE_URL'; url: string }
  | { type: 'CHANGE_TITLE'; title: string }
  | { type: 'SET_NOTE'; note: string }
  | { type: 'SET_CATEGORY_ID'; categoryId: string | null }
  | { type: 'SET_TAGS'; tags: string[] }
  | { type: 'TOGGLE_FAVORITE' }
  | { type: 'MARK_URL_TOUCHED' }
  | { type: 'SET_SUBMIT_ERROR'; error: string | null }
  | { type: 'SET_TAG_ERROR'; error: string | null }
  | {
      type: 'HYDRATE_EXISTING'
      bookmark: Bookmark
      initialNote?: string
    }
  | { type: 'APPLY_METADATA'; meta: MetadataDTO }

export function createInitialCaptureFormState(
  initialValues?: CaptureFormInitialValues,
  existingBookmark?: Bookmark,
): CaptureFormState {
  return {
    url: existingBookmark?.url ?? initialValues?.url ?? '',
    title: existingBookmark?.title ?? initialValues?.title ?? '',
    note: existingBookmark?.note ?? initialValues?.note ?? '',
    categoryId: existingBookmark?.categoryId ?? null,
    tags: existingBookmark?.tags ?? [],
    isFavorite: existingBookmark?.isFavorite ?? false,
    faviconUrl: existingBookmark?.faviconUrl ?? initialValues?.faviconUrl,
    isTitleDirty: Boolean(existingBookmark || initialValues?.title?.trim()),
    urlTouched: false,
    submitError: null,
    tagError: null,
  }
}

export function captureFormReducer(
  state: CaptureFormState,
  action: CaptureFormAction,
): CaptureFormState {
  switch (action.type) {
    case 'CHANGE_URL':
      return {
        ...state,
        url: action.url,
        submitError: null,
        title: state.isTitleDirty ? state.title : '',
        faviconUrl: state.isTitleDirty ? state.faviconUrl : undefined,
      }

    case 'CHANGE_TITLE':
      return {
        ...state,
        title: action.title,
        isTitleDirty: true,
      }

    case 'SET_NOTE':
      return { ...state, note: action.note }

    case 'SET_CATEGORY_ID':
      return { ...state, categoryId: action.categoryId }

    case 'SET_TAGS':
      return { ...state, tags: action.tags }

    case 'TOGGLE_FAVORITE':
      return { ...state, isFavorite: !state.isFavorite }

    case 'MARK_URL_TOUCHED':
      return { ...state, urlTouched: true }

    case 'SET_SUBMIT_ERROR':
      return { ...state, submitError: action.error }

    case 'SET_TAG_ERROR':
      return { ...state, tagError: action.error }

    case 'HYDRATE_EXISTING':
      return {
        ...state,
        url: action.bookmark.url,
        title: action.bookmark.title,
        categoryId: action.bookmark.categoryId,
        tags: action.bookmark.tags,
        isFavorite: action.bookmark.isFavorite,
        faviconUrl: action.bookmark.faviconUrl,
        note: action.bookmark.note || action.initialNote || '',
        isTitleDirty: true,
      }

    case 'APPLY_METADATA': {
      const nextTitle =
        !state.isTitleDirty && action.meta.title
          ? truncateText(action.meta.title, LIMITS.TITLE_MAX_LENGTH)
          : state.title

      const nextFaviconUrl =
        !state.faviconUrl && action.meta.faviconUrl
          ? action.meta.faviconUrl
          : state.faviconUrl

      if (nextTitle === state.title && nextFaviconUrl === state.faviconUrl) {
        return state
      }

      return {
        ...state,
        title: nextTitle,
        url: action.meta.finalUrl || state.url,
        faviconUrl: nextFaviconUrl,
      }
    }
  }
}
