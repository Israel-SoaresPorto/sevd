import { createFileRoute, useNavigate } from '@tanstack/react-router'
import CategoriesPage from '@/features/categories/components/categories-page'
import { RouteErrorFallback } from '@/shared/components/route-error-fallback'

export const Route = createFileRoute('/_dashboard/categories')({
  component: CategoriesRoute,
  errorComponent: RouteErrorFallback,
})

function CategoriesRoute() {
  const navigate = useNavigate()

  return (
    <CategoriesPage
      onSelectCategory={(cat) => {
        void navigate({
          to: '/',
          search: { cat },
        })
      }}
    />
  )
}
