import { createFileRoute, Link } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import { validateSaveSearchParams } from './-search-params'
import { FaviconAvatar } from '@/shared/components/favicon-avatar'
import { CategoryCombobox } from '@/shared/components/category-combobox'
import { TagChips } from '@/shared/components/tag-chips'
import { useState } from 'react'
import Count from '#/shared/components/count'
import { LIMITS } from '@sevd/core'
import type { Category } from '@sevd/core'
import CaptureForm from '#/features/capture/components/capture-form'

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

const predefinedCategories: Category[] = [
  {
    id: '1',
    name: 'Technology',
    color: 'blue',
    icon: 'Code',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    deletedAt: null,
  },
  {
    id: '2',
    name: 'Design',
    color: 'indigo',
    icon: 'Palette',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    deletedAt: null,
  },
  {
    id: '3',
    name: 'Productivity',
    color: 'rose',
    icon: 'Layers',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    deletedAt: null,
  },
]

export const Route = createFileRoute('/save')({
  component: SaveCapturePage,
  validateSearch: validateSaveSearchParams,
})

function SaveCapturePage() {
  const [tags, setTags] = useState<string[]>([])
  const [categories, setCategories] = useState<Category[]>(predefinedCategories)
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null,
  )

  const handleCreateCategory = (categoryName: string) => {
    const newCategory: Category = {
      id: (categories.length + 1).toString(),
      name: categoryName,
      color: 'emerald',
      icon: 'Folder',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      deletedAt: null,
    }
    setCategories([...categories, newCategory])
    setSelectedCategoryId(newCategory.id)
  }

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
      <main className="flex-1 overflow-y-auto p-4 flex flex-col items-center justify-center gap-4">
        <div className="w-full max-w-3xl flex flex-col items-center justify-center gap-4 bg-sidebar p-4 rounded-md border border-border">
          <CaptureForm
            mode="external"
            className="w-full"
            onSaved={(result) => {
              console.log('Bookmark saved:', result)
            }}
          />
        </div>
      </main>
    </div>
  )
}
