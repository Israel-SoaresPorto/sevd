import BookmarksPage from '@/features/bookmarks/components/bookmarks-page'
import { RouteErrorFallback } from '@/shared/components/route-error-fallback'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { validateDashboardSearchParams } from '../-search-params'

export const Route = createFileRoute('/_dashboard/')({
  component: Home,
  errorComponent: RouteErrorFallback,
  validateSearch: validateDashboardSearchParams,
  beforeLoad: ({ location, search }) => {
    const rawParams = new URLSearchParams(location.searchStr)
    if (search.view && rawParams.has('cat')) {
      throw redirect({
        to: '/',
        search,
        replace: true,
      })
    }
  },
})

function Home() {
  return <BookmarksPage />
}
