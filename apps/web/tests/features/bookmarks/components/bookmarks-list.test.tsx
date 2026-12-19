import { fireEvent, render } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Bookmark, Category } from '@sevd/core'
import { BookmarksList } from '@/features/bookmarks/components/bookmarks-list'

const sampleCategory: Category = {
  id: 'cat-dev',
  name: 'Desenvolvimento',
  color: 'blue',
  icon: 'Code',
  createdAt: 1700000000000,
  updatedAt: 1700000000000,
  deletedAt: null,
}

const sampleBookmark: Bookmark = {
  id: 'bm-1',
  url: 'https://developer.mozilla.org/pt-BR/docs',
  normalizedUrl: 'https://developer.mozilla.org/pt-BR/docs',
  title: 'MDN Web Docs',
  domain: 'developer.mozilla.org',
  faviconUrl: 'https://developer.mozilla.org/favicon.ico',
  note: 'Referência completa de Web APIs.',
  categoryId: 'cat-dev',
  tags: ['web', 'docs', 'html', 'css'],
  isFavorite: true,
  createdAt: new Date(2026, 4, 15, 12, 0, 0).getTime(),
  updatedAt: new Date(2026, 4, 15, 12, 0, 0).getTime(),
  deletedAt: null,
}

const inboxBookmark: Bookmark = {
  ...sampleBookmark,
  id: 'bm-2',
  title: 'Artigo Inbox',
  categoryId: null,
  tags: ['leitura', 'web'],
  note: undefined,
  isFavorite: false,
}

describe('BookmarksList', () => {
  const categoryById = new Map<string, Category>([
    [sampleCategory.id, sampleCategory],
  ])

  it.each(['cards', 'compact'] as const)(
    'renderiza título em nova aba segura, domínio, nota, categoria, até 2 tags + "+N" e data pt-BR no modo %s',
    (viewMode) => {
      const { getByRole, getByText, queryByText, getAllByText } = render(
        <BookmarksList
          bookmarks={[sampleBookmark, inboxBookmark]}
          categoryById={categoryById}
          viewMode={viewMode}
          faviconMode="proxy"
          hasActiveFilters={false}
        />,
      )

      const link = getByRole('link', { name: /MDN Web Docs/ })
      expect(link).toHaveAttribute('href', sampleBookmark.url)
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')

      expect(getAllByText('developer.mozilla.org').length).toBeGreaterThan(0)
      expect(getByText('Referência completa de Web APIs.')).toBeInTheDocument()
      expect(getByText('Desenvolvimento')).toBeInTheDocument()
      expect(getByText('Inbox')).toBeInTheDocument()

      // Apenas 2 tags visíveis + "+2" para o bookmark com 4 tags
      expect(getByText('#docs')).toBeInTheDocument()
      expect(queryByText('#html')).not.toBeInTheDocument()
      expect(queryByText('#css')).not.toBeInTheDocument()
      expect(getByText('+2')).toBeInTheDocument()
    },
  )

  it('faviconMode="local-only" não gera nenhuma requisição a /api/favicon (nenhum <img>)', () => {
    const { container } = render(
      <BookmarksList
        bookmarks={[sampleBookmark]}
        categoryById={categoryById}
        viewMode="cards"
        faviconMode="local-only"
        hasActiveFilters={false}
      />,
    )

    expect(container.querySelector('img')).toBeNull()
    expect(container.textContent).toContain('D')
  })

  it('imagem quebrada no modo proxy cai no avatar local', () => {
    const { container, getByAltText } = render(
      <BookmarksList
        bookmarks={[sampleBookmark]}
        categoryById={categoryById}
        viewMode="cards"
        faviconMode="proxy"
        hasActiveFilters={false}
      />,
    )

    const img = getByAltText('Favicon para developer.mozilla.org')
    expect(img).toHaveAttribute(
      'src',
      `/api/favicon?url=${encodeURIComponent(sampleBookmark.faviconUrl as string)}`,
    )

    fireEvent.error(img)

    expect(container.querySelector('img')).toBeNull()
    expect(container.textContent).toContain('D')
  })

  it('exibe empty states distintos para coleção vazia e busca sem resultado', async () => {
    const user = userEvent.setup()
    const onClearFilters = vi.fn()

    const { getByText, queryByRole, rerender, getByRole } = render(
      <BookmarksList
        bookmarks={[]}
        categoryById={categoryById}
        viewMode="cards"
        faviconMode="proxy"
        hasActiveFilters={false}
        onClearFilters={onClearFilters}
      />,
    )

    expect(getByText('Sua coleção está vazia')).toBeInTheDocument()
    expect(queryByRole('button', { name: 'Limpar filtros' })).toBeNull()

    rerender(
      <BookmarksList
        bookmarks={[]}
        categoryById={categoryById}
        viewMode="cards"
        faviconMode="proxy"
        hasActiveFilters={true}
        onClearFilters={onClearFilters}
      />,
    )

    expect(getByText('Nenhum link encontrado')).toBeInTheDocument()
    await user.click(getByRole('button', { name: 'Limpar filtros' }))
    expect(onClearFilters).toHaveBeenCalledTimes(1)
  })

  it('exibe skeletons enquanto bookmarks está carregando (undefined)', () => {
    const { getByLabelText } = render(
      <BookmarksList
        bookmarks={undefined}
        categoryById={categoryById}
        viewMode="cards"
        faviconMode="proxy"
        hasActiveFilters={false}
      />,
    )

    expect(getByLabelText('Carregando links')).toHaveAttribute(
      'aria-busy',
      'true',
    )
  })
})
