import { createFileRoute, Link } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import { validateSaveSearchParams } from './-search-params'
import { FaviconAvatar } from '@/shared/components/favicon-avatar'
import { CategoryCombobox } from '@/shared/components/category-combobox'
import { TagChips } from '@/shared/components/tag-chips'
import { useState } from 'react'
import Count from '#/shared/components/count'
import { LIMITS } from '@sevd/core'

const suggestionsTags = [
  'javascript',
  'typescript',
  'react',
  'vue',
  'angular',
  'svelte',
  'nodejs',
  'express',
  'mongodb',
  'postgresql',
  'mysql',
  'graphql',
  'restapi',
  'webdev',
  'frontend',
  'backend',
  'fullstack',
  'css',
  'html',
]

export const Route = createFileRoute('/save')({
  component: SaveCapturePage,
  validateSearch: validateSaveSearchParams,
})

function SaveCapturePage() {
  const [tags, setTags] = useState<string[]>([])

  return (
    <div className="flex flex-col w-full min-h-dvh">
      <header className="flex items-center p-4 gap-8 border-b-border border-b bg-sidebar">
        <Link
          to="/"
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors border-border border rounded-md px-3 py-2 hover:bg-accent"
        >
          <ChevronLeft className="size-4" />
          <span>Ir para os Links</span>
        </Link>
        <span className="text-xl font-bold">SEVD</span>
        <p>Salvar links</p>
      </header>
      <main className="flex-1 overflow-y-auto p-4">
        <div className="flex flex-col items-center justify-center gap-4 bg-sidebar p-4 rounded-md border border-border">
          <FaviconAvatar domain="github.com" faviconMode="proxy" />
          <CategoryCombobox
            categories={[]}
            onChange={() => {}}
            value={'Technology'}
            className="max-w-xs"
            onCreateCategory={() => {}}
          />
          <div className="flex flex-col gap-1.5 w-full max-w-xs">
            <Count value={tags.length} max={LIMITS.MAX_TAGS_PER_BOOKMARK} />
            <TagChips
              className="max-w-xs"
              value={tags}
              suggestions={suggestionsTags}
              onChange={setTags}
            />
          </div>
        </div>
      </main>
    </div>
  )
}
