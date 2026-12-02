export type DashboardView = 'inbox' | 'favorites'

export interface DashboardSearchParams {
  q?: string
  view?: DashboardView
  cat?: string
  tags?: string
}

export interface SaveSearchParams {
  url?: string
  title?: string
  text?: string
  icon?: string
  source?: 'bookmarklet' | 'share'
}

function asNonEmptyString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

export function validateDashboardSearchParams(
  params: Record<string, unknown>,
): DashboardSearchParams {
  const q = asNonEmptyString(params.q)
  const view: DashboardView | undefined =
    params.view === 'inbox' || params.view === 'favorites'
      ? params.view
      : undefined

  const cat = view ? undefined : asNonEmptyString(params.cat)

  const rawTags = asNonEmptyString(params.tags)
  const normalizedTags = rawTags
    ? Array.from(
        new Set(
          rawTags
            .split(',')
            .map((tag) => tag.trim().toLowerCase().replace(/^#/, '')),
        ),
      )
        .filter(Boolean)
        .join(',')
    : undefined

  return {
    ...(q ? { q } : {}),
    ...(view ? { view } : {}),
    ...(cat ? { cat } : {}),
    ...(normalizedTags ? { tags: normalizedTags } : {}),
  }
}

export function validateSaveSearchParams(
  raw: Record<string, unknown>,
): SaveSearchParams {
  const url = asNonEmptyString(raw.url)
  const title = asNonEmptyString(raw.title)
  const text = asNonEmptyString(raw.text)
  const icon = asNonEmptyString(raw.icon)
  const source =
    raw.source === 'bookmarklet' || raw.source === 'share'
      ? raw.source
      : undefined
  return {
    ...(url ? { url } : {}),
    ...(title ? { title } : {}),
    ...(text ? { text } : {}),
    ...(icon ? { icon } : {}),
    ...(source ? { source } : {}),
  }
}
