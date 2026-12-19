import type { Bookmark } from '@sevd/core'
import type { bookmarkService } from '@/services/bookmark.service'
import type { captureService } from '@/services/capture.service'
import type { categoryService } from '@/services/category.service'

export type CaptureFormMode = 'external' | 'create' | 'edit'

export interface CaptureFormInitialValues {
  url?: string
  title?: string
  note?: string
  faviconUrl?: string
}

export interface CaptureSavedResult {
  bookmark: Bookmark
  isUpdated: boolean
}

export interface CaptureFormDeps {
  capture: Pick<
    typeof captureService,
    'saveOrUpdateBookmark' | 'findActiveByUrl' | 'enrichBookmark' | 'fetchMetadata'
  >
  category: Pick<
    typeof categoryService,
    'listActiveCategories' | 'createCategory'
  >
  bookmark: Pick<typeof bookmarkService, 'listActiveTags'>
}
