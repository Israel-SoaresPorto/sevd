import { useMatchRoute, useNavigate, useSearch } from '@tanstack/react-router'
import type {
  DashboardSearchParams,
  DashboardView,
} from '@/routes/-search-params'
import AppSidebar from '@/shared/components/layout/app-sidebar'
import { useSidebarData } from '@/features/dashboard/hooks/use-sidebar-data'
import type { SidebarDataDeps } from '@/features/dashboard/hooks/use-sidebar-data'
import {
  parseTagsParam,
  resolveActiveSidebarSection,
  toggleTagParam,
} from '@/features/dashboard/utils/dashboard-filters'

export interface DashboardSidebarProps {
  deps?: Partial<SidebarDataDeps>
}

export function DashboardSidebar({ deps }: DashboardSidebarProps = {}) {
  const navigate = useNavigate()
  const matchRoute = useMatchRoute()
  const search = useSearch({ strict: false }) as DashboardSearchParams

  const isHome = Boolean(matchRoute({ to: '/' }))
  const isCategoriesManage = Boolean(matchRoute({ to: '/categories' }))
  const isSettings = Boolean(matchRoute({ to: '/settings' }))

  const selectedTags = isHome ? parseTagsParam(search.tags) : []

  const activeSection = resolveActiveSidebarSection({
    isHome,
    isCategoriesManage,
    isSettings,
    view: search.view,
    cat: search.cat,
  })

  const { counts, categories, tags } = useSidebarData(deps)

  return (
    <AppSidebar
      counts={counts}
      categories={categories}
      tags={tags}
      activeSection={activeSection}
      selectedTags={selectedTags}
      onSelectAll={() =>
        void navigate({
          to: '/',
          search: (prev) => ({
            ...(prev as DashboardSearchParams),
            view: undefined,
            cat: undefined,
          }),
          replace: false,
        })
      }
      onSelectView={(view: DashboardView) =>
        void navigate({
          to: '/',
          search: (prev) => ({
            ...(prev as DashboardSearchParams),
            view,
            cat: undefined,
          }),
          replace: false,
        })
      }
      onSelectCategory={(categoryId: string) =>
        void navigate({
          to: '/',
          search: (prev) => ({
            ...(prev as DashboardSearchParams),
            cat: categoryId,
            view: undefined,
          }),
          replace: false,
        })
      }
      onToggleTag={(tag: string) =>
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
      }
      onManageCategories={() => void navigate({ to: '/categories' })}
      onSelectSettings={() => void navigate({ to: '/settings' })}
    />
  )
}
