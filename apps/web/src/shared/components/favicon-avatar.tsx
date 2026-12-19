import { useState } from 'react'
import { getDeterministicColor } from '@sevd/core'
import type { ColorToken, UserPreferences } from '@sevd/core'
import { cn } from '@/lib/utils'

const AVATAR_COLOR_MAP: Record<ColorToken, string> = {
  blue: 'bg-token-blue-bg text-token-blue-fg',
  indigo: 'bg-token-indigo-bg text-token-indigo-fg',
  emerald: 'bg-token-emerald-bg text-token-emerald-fg',
  rose: 'bg-token-rose-bg text-token-rose-fg',
  amber: 'bg-token-amber-bg text-token-amber-fg',
  cyan: 'bg-token-cyan-bg text-token-cyan-fg',
  violet: 'bg-token-violet-bg text-token-violet-fg',
  zinc: 'bg-token-zinc-bg text-token-zinc-fg',
}

const SIZE_MAP = {
  sm: 'size-6 text-xs',
  md: 'size-8 text-sm',
} as const

export interface FaviconAvatarProps {
  domain: string
  faviconUrl?: string
  faviconMode: UserPreferences['faviconMode']
  size?: keyof typeof SIZE_MAP
  className?: string
}

export function FaviconAvatar({
  domain,
  faviconUrl,
  faviconMode,
  size = 'md',
  className,
}: FaviconAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  const normalizedDomain = domain.trim()
  const initial = normalizedDomain.charAt(0).toUpperCase() || '?'
  const color = getDeterministicColor(normalizedDomain)

  const proxySrc =
    faviconMode === 'proxy' && faviconUrl
      ? `/api/favicon?url=${encodeURIComponent(faviconUrl)}`
      : null

  const showImage = Boolean(proxySrc) && failedUrl !== faviconUrl

  if (showImage && proxySrc) {
    return (
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted',
          SIZE_MAP[size],
          className,
        )}
      >
        <img
          src={proxySrc}
          alt={`Favicon para ${normalizedDomain}`}
          loading="lazy"
          decoding="async"
          className="size-full object-contain p-0.5"
          onError={() => setFailedUrl(faviconUrl ?? null)}
        />
      </span>
    )
  }

  return (
    <span
      aria-hidden="true"
      role="img"
      title={normalizedDomain}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-md font-semibold select-none',
        SIZE_MAP[size],
        AVATAR_COLOR_MAP[color],
        className,
      )}
    >
      {initial}
    </span>
  )
}