import { useCallback, useEffect, useState } from 'react'
import { DuplicateNameError } from '@sevd/core'
import type { Category } from '@sevd/core'
import { bookmarkService } from '@/services/bookmark.service'
import { categoryService } from '@/services/category.service'
import type { CaptureFormDeps } from '../types'

export type CaptureFormOptionsDeps = Pick<
  CaptureFormDeps,
  'category' | 'bookmark'
>

const DEFAULT_DEPS: CaptureFormOptionsDeps = {
  category: categoryService,
  bookmark: bookmarkService,
}

export interface UseCaptureFormOptionsParams {
  deps?: Partial<CaptureFormOptionsDeps>
}

export function useCaptureFormOptions({
  deps,
}: UseCaptureFormOptionsParams = {}) {
  const category = deps?.category ?? DEFAULT_DEPS.category
  const bookmark = deps?.bookmark ?? DEFAULT_DEPS.bookmark

  const [categories, setCategories] = useState<Category[]>([])
  const [tagSuggestions, setTagSuggestions] = useState<string[]>([])
  const [categoryError, setCategoryError] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<unknown>(null)

  useEffect(() => {
    let cancelled = false

    async function loadOptions() {
      try {
        const [activeCategories, activeTags] = await Promise.all([
          category.listActiveCategories(),
          bookmark.listActiveTags(),
        ])

        if (cancelled) return
        setLoadError(null)
        setCategories(activeCategories)
        setTagSuggestions(activeTags.map((item) => item.tag))
      } catch (error) {
        if (cancelled) return
        setLoadError(error)
      }
    }

    void loadOptions()
    return () => {
      cancelled = true
    }
  }, [category, bookmark])

  if (loadError) {
    throw loadError
  }

  const createCategory = useCallback(
    async (name: string): Promise<Category | null> => {
      setCategoryError(null)
      try {
        const created = await category.createCategory(name)
        if (!created) return null

        setCategories((prev) =>
          [...prev, created].sort((a, b) =>
            a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }),
          ),
        )
        return created
      } catch (error) {
        if (error instanceof DuplicateNameError) {
          setCategoryError(error.message)
        } else {
          setCategoryError('Não foi possível criar a categoria.')
        }
        return null
      }
    },
    [category],
  )

  return {
    categories,
    tagSuggestions,
    categoryError,
    createCategory,
  }
}
