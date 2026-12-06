import { beforeEach, describe, expect, it } from 'vitest'
import {
  captureFormReducer,
  createInitialCaptureFormState,
} from '@/features/capture/reducers/capture-form.reducer'
import type {
  CaptureFormAction,
  CaptureFormState,
} from '@/features/capture/reducers/capture-form.reducer'
import { LIMITS } from '@sevd/core'
import type { Bookmark, MetadataDTO } from '@sevd/core'

describe('Capture Form Reducer', () => {
  let existingBookmak: Bookmark

  beforeEach(() => {
    const now = Date.now()

    existingBookmak = {
      id: '1',
      domain: 'example.com',
      url: 'https://example.com',
      normalizedUrl: 'https://example.com',
      title: 'Example',
      tags: ['tag1', 'tag2'],
      note: 'This is an example bookmark.',
      categoryId: 'cat1',
      isFavorite: false,
      faviconUrl: 'https://example.com/favicon.ico',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    }
  })

  describe('createInitialCaptureFormState', () => {
    it('inicializa com valores padrão', () => {
      const initialState = createInitialCaptureFormState()
      expect(initialState).toEqual({
        url: '',
        title: '',
        note: '',
        categoryId: null,
        tags: [],
        isFavorite: false,
        faviconUrl: undefined,
        isTitleDirty: false,
        submitError: null,
        tagError: null,
        urlTouched: false,
      })
    })

    it('inicializa com valores de um bookmark existente', () => {
      const initialState = createInitialCaptureFormState(
        undefined,
        existingBookmak,
      )
      expect(initialState).toEqual({
        url: existingBookmak.url,
        title: existingBookmak.title,
        note: existingBookmak.note,
        categoryId: existingBookmak.categoryId,
        tags: existingBookmak.tags,
        isFavorite: existingBookmak.isFavorite,
        faviconUrl: existingBookmak.faviconUrl,
        isTitleDirty: true,
        submitError: null,
        tagError: null,
        urlTouched: false,
      })
    })

    it('inicializa com valores de um bookmark existente com precedência sobre os valores iniciais', () => {
      const initialValues: CaptureFormState = {
        url: 'https://initial.com',
        title: 'Initial Title',
        note: 'Initial Note',
        faviconUrl: '',
        categoryId: 'initial-cat',
        tags: ['initial-tag'],
        isFavorite: true,
        submitError: null,
        tagError: null,
        urlTouched: true,
        isTitleDirty: false,
      }

      const initialState = createInitialCaptureFormState(
        initialValues,
        existingBookmak,
      )

      expect(initialState).toEqual({
        url: existingBookmak.url,
        title: existingBookmak.title,
        note: existingBookmak.note,
        categoryId: existingBookmak.categoryId,
        tags: existingBookmak.tags,
        isFavorite: existingBookmak.isFavorite,
        faviconUrl: existingBookmak.faviconUrl,
        isTitleDirty: true,
        submitError: null,
        tagError: null,
        urlTouched: false,
      })
    })
  })

  describe('captureFormReducer', () => {
    it('CHANGE_URL é executado: limpa erros, title e favicon', () => {
      const initialState: CaptureFormState = {
        url: '',
        title: 'Existing Title',
        note: '',
        categoryId: null,
        tags: [],
        isFavorite: false,
        faviconUrl: 'https://existing.com/favicon.ico',
        isTitleDirty: false,
        submitError: null,
        tagError: null,
        urlTouched: false,
      }

      const action: CaptureFormAction = {
        type: 'CHANGE_URL',
        url: 'https://new-url.com',
      }

      const newState = captureFormReducer(initialState, action)

      expect(newState.url).toBe('https://new-url.com')
      expect(newState.submitError).toBeNull()
      expect(newState.tagError).toBeNull()
      expect(newState.title).toBe('')
      expect(newState.faviconUrl).toBeUndefined()
    })

    it('CHANGE_URL preserva title e favicon quando isTitleDirty é true', () => {
      const initialState: CaptureFormState = {
        url: '',
        title: 'Initial Title',
        note: '',
        categoryId: null,
        tags: [],
        isFavorite: false,
        faviconUrl: 'https://initial.com/favicon.ico',
        isTitleDirty: true,
        submitError: null,
        tagError: null,
        urlTouched: false,
      }

      const action: CaptureFormAction = {
        type: 'CHANGE_URL',
        url: 'https://new-url.com',
      }

      const newState = captureFormReducer(initialState, action)

      expect(newState.url).toBe('https://new-url.com')
      expect(newState.title).toBe('Initial Title')
      expect(newState.faviconUrl).toBe('https://initial.com/favicon.ico')
    })

    it('CHANGE_TITLE marca isTitleDirty como true', () => {
      const initialState: CaptureFormState = {
        url: '',
        title: 'Initial Title',
        note: '',
        categoryId: null,
        tags: [],
        isFavorite: false,
        faviconUrl: 'https://initial.com/favicon.ico',
        isTitleDirty: false,
        submitError: null,
        tagError: null,
        urlTouched: false,
      }

      const action: CaptureFormAction = {
        type: 'CHANGE_TITLE',
        title: 'New Title',
      }

      const newState = captureFormReducer(initialState, action)

      expect(newState.title).toBe('New Title')
      expect(newState.isTitleDirty).toBe(true)
    })

    it('HYDRATE_EXISTING atualiza o estado com os valores do bookmark existente', () => {
      const initialState: CaptureFormState = {
        url: '',
        title: '',
        note: '',
        categoryId: null,
        tags: [],
        isFavorite: false,
        faviconUrl: undefined,
        isTitleDirty: false,
        submitError: null,
        tagError: null,
        urlTouched: false,
      }

      const action: CaptureFormAction = {
        type: 'HYDRATE_EXISTING',
        bookmark: existingBookmak,
      }

      const newState = captureFormReducer(initialState, action)

      expect(newState.url).toBe(existingBookmak.url)
      expect(newState.title).toBe(existingBookmak.title)
      expect(newState.note).toBe(existingBookmak.note)
      expect(newState.categoryId).toBe(existingBookmak.categoryId)
      expect(newState.tags).toEqual(existingBookmak.tags)
      expect(newState.isFavorite).toBe(existingBookmak.isFavorite)
      expect(newState.faviconUrl).toBe(existingBookmak.faviconUrl)
      expect(newState.isTitleDirty).toBe(true)
    })

    it('HYDRATE_EXISTING usa initialNote quando bookmark.note é vazio', () => {
      const initialState: CaptureFormState = {
        url: '',
        title: '',
        note: '',
        categoryId: null,
        tags: [],
        isFavorite: false,
        faviconUrl: undefined,
        isTitleDirty: false,
        submitError: null,
        tagError: null,
        urlTouched: false,
      }

      const action: CaptureFormAction = {
        type: 'HYDRATE_EXISTING',
        bookmark: { ...existingBookmak, note: '' },
        initialNote: 'Initial Note',
      }

      const newState = captureFormReducer(initialState, action)

      expect(newState.note).toBe('Initial Note')
    })

    it('APPLY_METADATA atualiza o estado com os metadados fornecidos', () => {
      const initialState: CaptureFormState = {
        url: '',
        title: '',
        note: '',
        categoryId: null,
        tags: [],
        isFavorite: false,
        faviconUrl: undefined,
        isTitleDirty: false,
        submitError: null,
        tagError: null,
        urlTouched: false,
      }

      const metadata: MetadataDTO = {
        title: 'Metadata Title',
        finalUrl: 'https://example.com/final',
        faviconUrl: 'https://example.com/favicon.ico',
      }

      const action: CaptureFormAction = {
        type: 'APPLY_METADATA',
        meta: metadata,
      }

      const newState = captureFormReducer(initialState, action)

      expect(newState.title).toBe(metadata.title)
      expect(newState.url).toBe(metadata.finalUrl)
      expect(newState.faviconUrl).toBe(metadata.faviconUrl)
    })

    it('APPLY_METADATA preenche title truncado quando isTitleDirty é falso', () => {
      const initialState: CaptureFormState = {
        url: '',
        title: '',
        note: '',
        categoryId: null,
        tags: [],
        isFavorite: false,
        faviconUrl: undefined,
        isTitleDirty: false,
        submitError: null,
        tagError: null,
        urlTouched: false,
      }

      const metadata: MetadataDTO = {
        title:
          'Metadata Title That Is Way Too Long And Should Be Truncated To Fit Within The Maximum Length Limit Set By The Application',
        finalUrl: 'https://example.com/final',
        faviconUrl: 'https://example.com/favicon.ico',
      }

      const action: CaptureFormAction = {
        type: 'APPLY_METADATA',
        meta: metadata,
      }

      const newState = captureFormReducer(initialState, action)

      expect(newState.title).toBe(metadata.title)
      expect(newState.title.length).toBeLessThanOrEqual(LIMITS.TITLE_MAX_LENGTH)
    })

    it('APPLY_METADATA não altera title quando isTitleDirty é verdadeiro', () => {
      const initialState: CaptureFormState = {
        url: '',
        title: 'User Edited Title',
        note: '',
        categoryId: null,
        tags: [],
        isFavorite: false,
        faviconUrl: undefined,
        isTitleDirty: true,
        submitError: null,
        tagError: null,
        urlTouched: false,
      }

      const metadata: MetadataDTO = {
        title: 'Metadata Title',
        finalUrl: 'https://example.com/final',
        faviconUrl: 'https://example.com/favicon.ico',
      }

      const action: CaptureFormAction = {
        type: 'APPLY_METADATA',
        meta: metadata,
      }

      const newState = captureFormReducer(initialState, action)

      expect(newState.title).toBe('User Edited Title')
    })

    it('APPLY_METADATA preenche faviconUrl apenas se estiver vazio', () => {
      const initialState: CaptureFormState = {
        url: '',
        title: '',
        note: '',
        categoryId: null,
        tags: [],
        isFavorite: false,
        faviconUrl: undefined,
        isTitleDirty: false,
        submitError: null,
        tagError: null,
        urlTouched: false,
      }

      const metadata: MetadataDTO = {
        title: 'Metadata Title',
        finalUrl: 'https://example.com/final',
        faviconUrl: 'https://example.com/favicon.ico',
      }

      const action: CaptureFormAction = {
        type: 'APPLY_METADATA',
        meta: metadata,
      }

      const newState = captureFormReducer(initialState, action)

      expect(newState.faviconUrl).toBe('https://example.com/favicon.ico')
    })
  })
})
