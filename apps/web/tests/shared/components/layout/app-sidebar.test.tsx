import { render } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Category } from '@sevd/core'
import { SidebarProvider } from '@/shared/components/ui/sidebar'
import AppSidebar from '@/shared/components/layout/app-sidebar'
import type { AppSidebarProps } from '@/shared/components/layout/app-sidebar'

const sampleCategories: Category[] = [
  {
    id: 'cat-dev',
    name: 'Desenvolvimento',
    color: 'blue',
    icon: 'Code',
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
  },
  {
    id: 'cat-design',
    name: 'Design',
    color: 'indigo',
    icon: 'Palette',
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
  },
]

function renderSidebar(overrides: Partial<AppSidebarProps> = {}) {
  const props: AppSidebarProps = {
    activeSection: { type: 'all' },
    counts: {
      total: 10,
      inbox: 3,
      favorites: 2,
      categories: { 'cat-dev': 5, 'cat-design': 2 },
    },
    categories: sampleCategories,
    tags: [
      { tag: 'react', count: 4 },
      { tag: 'typescript', count: 2 },
    ],
    selectedTags: ['react'],
    onSelectAll: vi.fn(),
    onSelectView: vi.fn(),
    onSelectCategory: vi.fn(),
    onManageCategories: vi.fn(),
    onSelectSettings: vi.fn(),
    onToggleTag: vi.fn(),
    ...overrides,
  }

  return {
    props,
    ...render(
      <SidebarProvider>
        <AppSidebar {...props} />
      </SidebarProvider>,
    ),
  }
}

describe('AppSidebar', () => {
  it('exibe visões, categorias e tags com contadores e estado ativo exclusivo', () => {
    const { getByRole } = renderSidebar({
      activeSection: { type: 'view', view: 'inbox' },
    })

    const allButton = getByRole('button', { name: /Todos os Links 10/ })
    const inboxButton = getByRole('button', { name: /Inbox 3/ })
    const favoritesButton = getByRole('button', { name: /Favoritos 2/ })
    const devButton = getByRole('button', { name: /Desenvolvimento 5/ })

    expect(inboxButton).toHaveAttribute('aria-current', 'page')
    expect(allButton).not.toHaveAttribute('aria-current')
    expect(favoritesButton).not.toHaveAttribute('aria-current')
    expect(devButton).not.toHaveAttribute('aria-current')

    const reactTagButton = getByRole('button', { name: '#react (4)' })
    const tsTagButton = getByRole('button', { name: '#typescript (2)' })
    expect(reactTagButton).toHaveAttribute('aria-pressed', 'true')
    expect(tsTagButton).toHaveAttribute('aria-pressed', 'false')
  })

  it('dispara callbacks com category.id, toggle de tag, Gerenciar e Configurações', async () => {
    const user = userEvent.setup()
    const { props, getByRole } = renderSidebar()

    await user.click(getByRole('button', { name: /Desenvolvimento 5/ }))
    expect(props.onSelectCategory).toHaveBeenCalledWith('cat-dev')

    await user.click(getByRole('button', { name: '#typescript (2)' }))
    expect(props.onToggleTag).toHaveBeenCalledWith('typescript')

    await user.click(getByRole('button', { name: 'Gerenciar' }))
    expect(props.onManageCategories).toHaveBeenCalledTimes(1)

    await user.click(getByRole('button', { name: 'Configurações' }))
    expect(props.onSelectSettings).toHaveBeenCalledTimes(1)
  })
})
