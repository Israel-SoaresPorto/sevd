import { createFileRoute, useNavigate } from '@tanstack/react-router'
import CategoriesPage from '@/features/categories/components/categories-page'

export const Route = createFileRoute('/_dashboard/categories')({
  component: CategoriesRoute,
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
