import { useCallback, useMemo } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import type {
  DashboardSearchParams,
  DashboardView,
} from '@/routes/-search-params'
import { parseTagsParam, toggleTagParam } from '../utils/dashboard-filters'

export function useDashboardFilters() {
  const search = useSearch({ from: '/_dashboard/' })
  const navigate = useNavigate()

  const selectedTags = useMemo(
    () => parseTagsParam(search.tags),
    [search.tags],
  )

  const setSearchQuery = useCallback(
    (nextQuery: string) => {
      const trimmed = nextQuery.trim()
      void navigate({
        to: '/',
        search: (prev) => ({
          ...(prev as DashboardSearchParams),
          q: trimmed || undefined,
        }),
        replace: true,
      })
    },
    [navigate],
  )

  const selectAll = useCallback(() => {
    void navigate({
      to: '/',
      search: (prev) => ({
        ...(prev as DashboardSearchParams),
        view: undefined,
        cat: undefined,
      }),
      replace: false,
    })
  }, [navigate])

  const selectView = useCallback(
    (view: DashboardView) => {
      void navigate({
        to: '/',
        search: (prev) => ({
          ...(prev as DashboardSearchParams),
          view,
          cat: undefined,
        }),
        replace: false,
      })
    },
    [navigate],
  )

  const selectCategory = useCallback(
    (categoryId: string) => {
      void navigate({
        to: '/',
        search: (prev) => ({
          ...(prev as DashboardSearchParams),
          cat: categoryId,
          view: undefined,
        }),
        replace: false,
      })
    },
    [navigate],
  )

  const toggleTag = useCallback(
    (tag: string) => {
      void navigate({
        to: '/',
        search: (prev) => {
          const current = prev as DashboardSearchParams
          return {
            ...current,
            tags: toggleTagParam(current.tags, tag),
          }
        },
        replace: false,
      })
    },
    [navigate],
  )

  const clearAllFilters = useCallback(() => {
    void navigate({
      to: '/',
      search: {},
      replace: false,
    })
  }, [navigate])

  const hasActiveFilters = Boolean(
    search.q || search.view || search.cat || selectedTags.length > 0,
  )

  return {
    q: search.q ?? '',
    view: search.view,
    cat: search.cat,
    selectedTags,
    hasActiveFilters,
    setSearchQuery,
    selectAll,
    selectView,
    selectCategory,
    toggleTag,
    clearAllFilters,
  }
}
