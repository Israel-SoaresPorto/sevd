import type { DashboardView } from '@/routes/-search-params'
import type { SidebarActiveSection } from '@/shared/components/layout/app-sidebar'

export function parseTagsParam(rawTags?: string): string[] {
  if (!rawTags) return []
  return Array.from(
    new Set(
      rawTags
        .split(',')
        .map((tag) => tag.trim().toLowerCase().replace(/^#/, ''))
        .filter(Boolean),
    ),
  )
}

export function toggleTagParam(
  rawTags: string | undefined,
  tag: string,
): string | undefined {
  const normalized = tag.trim().toLowerCase().replace(/^#/, '')
  if (!normalized) return rawTags

  const current = parseTagsParam(rawTags)
  const next = current.includes(normalized)
    ? current.filter((item) => item !== normalized)
    : [...current, normalized]

  return next.length > 0 ? next.join(',') : undefined
}

export interface ResolveActiveSectionParams {
  isHome: boolean
  isCategoriesManage: boolean
  isSettings: boolean
  view?: DashboardView
  cat?: string
}

export function resolveActiveSidebarSection({
  isHome,
  isCategoriesManage,
  isSettings,
  view,
  cat,
}: ResolveActiveSectionParams): SidebarActiveSection {
  if (isSettings) {
    return { type: 'settings' }
  }
  if (isCategoriesManage) {
    return { type: 'category-manage' }
  }
  if (!isHome) {
    return { type: 'none' }
  }
  if (view) {
    return { type: 'view', view }
  }
  if (cat) {
    return { type: 'category', categoryId: cat }
  }
  return { type: 'all' }
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  if (target.isContentEditable) {
    return true
  }
  const tagName = target.tagName.toLowerCase()
  return tagName === 'input' || tagName === 'textarea' || tagName === 'select'
}
