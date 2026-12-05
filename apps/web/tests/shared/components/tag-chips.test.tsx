import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { TagChips } from '@/shared/components/tag-chips'
import { LIMITS } from '@sevd/core'

function ControlledTagChips({
  initialTags = [],
  suggestions = [],
}: {
  initialTags?: string[]
  suggestions?: string[]
}) {
  const [tags, setTags] = useState<string[]>(initialTags)
  return <TagChips value={tags} onChange={setTags} suggestions={suggestions} />
}

function TagChipsWithError({ initialTags = [] }: { initialTags?: string[] }) {
  const [tags, setTags] = useState<string[]>(initialTags)
  const [error, setError] = useState<string | null>(null)

  return (
    <>
      <TagChips value={tags} onChange={setTags} onError={setError} />
      {error && <div role="alert">{error}</div>}
    </>
  )
}

describe('TagChips', () => {
  it('exibe as tags fornecidas', () => {
    const tags = ['tag1', 'tag2', 'tag3']

    const { getByLabelText } = render(
      <TagChips value={tags} onChange={() => {}} />,
    )

    tags.forEach((tag) => {
      expect(getByLabelText(`Tag ${tag}`)).toBeDefined()
    })
  })

  it('digita uma tag e pressiona Enter para adicioná-la', async () => {
    const user = userEvent.setup()
    const { getByRole, getByLabelText } = render(<ControlledTagChips />)

    const input = getByRole('combobox')

    await user.type(input, 'novaTag')
    await user.keyboard('{Enter}')

    expect(getByLabelText('Tag novatag')).toBeDefined()
  })

  it('colar várias tags separadas por vírgula e adicioná-las', async () => {
    const user = userEvent.setup()
    const { getByRole, getByLabelText } = render(<ControlledTagChips />)

    const input = getByRole('combobox')

    await user.click(input)
    await user.paste('tag1,tag2,tag3')

    expect(getByLabelText('Tag tag1')).toBeDefined()
    expect(getByLabelText('Tag tag2')).toBeDefined()
    expect(getByLabelText('Tag tag3')).toBeDefined()
  })

  it('remove uma tag ao clicar no botão de remoção', async () => {
    const user = userEvent.setup()
    const { getByLabelText, queryByLabelText } = render(
      <ControlledTagChips initialTags={['tagParaRemover']} />,
    )

    const removeButton = getByLabelText('Remover tag tagParaRemover')
    await user.click(removeButton)

    expect(queryByLabelText('Tag tagParaRemover')).toBeNull()
  })

  it('não adiciona tags duplicadas', async () => {
    const user = userEvent.setup()
    const { getByRole, queryAllByLabelText } = render(
      <ControlledTagChips initialTags={['tagduplicada']} />,
    )

    const input = getByRole('combobox')

    await user.type(input, 'tagDuplicada')
    await user.keyboard('{Enter}')

    const tags = queryAllByLabelText(/^Tag/)
    expect(tags.length).toBe(1)
  })

  it('não adiciona tags vazias', async () => {
    const user = userEvent.setup()
    const { getByRole, queryAllByLabelText } = render(<ControlledTagChips />)
    const input = getByRole('combobox')

    await user.type(input, '   ')
    await user.keyboard('{Enter}')

    const tags = queryAllByLabelText('Tag   ')
    expect(tags.length).toBe(0)
  })

  it('remove a última tag ao pressionar Backspace com o input vazio', async () => {
    const user = userEvent.setup()
    const { getByRole, queryByLabelText } = render(
      <ControlledTagChips initialTags={['tag1', 'tag2']} />,
    )

    const input = getByRole('combobox')

    await user.click(input)
    await user.keyboard('{Backspace}')

    expect(queryByLabelText('Tag tag2')).toBeNull()
    expect(queryByLabelText('Tag tag1')).toBeDefined()
  })

  it('não adiciona mais tags do que o limite permitido', async () => {
    const user = userEvent.setup()
    const { getByRole, queryAllByLabelText } = render(
      <ControlledTagChips
        initialTags={['tag1', 'tag2', 'tag3', 'tag4', 'tag5']}
      />,
    )

    const input = getByRole('combobox')

    await user.type(input, 'tag6')
    await user.keyboard('{Enter}')

    const tags = queryAllByLabelText(/Tag /)
    expect(tags.length).toBe(LIMITS.MAX_TAGS_PER_BOOKMARK)
  })

  it('desabilita o input quando o limite de tags é atingido', async () => {
    const { getByRole } = render(
      <ControlledTagChips
        initialTags={['tag1', 'tag2', 'tag3', 'tag4', 'tag5']}
      />,
    )

    const input = getByRole('combobox')

    expect(input).toBeDisabled()
  })

  it('não adiciona tags que excedam o limite de caracteres', async () => {
    const user = userEvent.setup()
    const { getByRole, queryAllByLabelText } = render(<ControlledTagChips />)
    const input = getByRole('combobox')

    await user.type(input, 'a'.repeat(LIMITS.TAG_MAX_LENGTH + 1))
    await user.keyboard('{Enter}')

    const tags = queryAllByLabelText(
      'Tag ' + 'a'.repeat(LIMITS.TAG_MAX_LENGTH + 1),
    )
    expect(tags.length).toBe(0)
  })

  it('exibe uma mensagem de erro quando o limite de tags é atingido', async () => {
    const user = userEvent.setup()
    const { getByRole } = render(
      <TagChipsWithError initialTags={['tag1', 'tag2', 'tag3', 'tag4']} />,
    )

    const input = getByRole('combobox')

    await user.click(input)
    await user.paste('tag5,tag6,')

    const errorMessage = getByRole('alert')
    expect(errorMessage).toHaveTextContent(
      `Limite de ${LIMITS.MAX_TAGS_PER_BOOKMARK} tags atingido.`,
    )
  })

  it('exibe uma mensagem de erro quando uma tag excede o limite de caracteres', async () => {
    const user = userEvent.setup()
    const { getByRole } = render(<TagChipsWithError />)

    const input = getByRole('combobox')

    await user.type(input, 'a'.repeat(LIMITS.TAG_MAX_LENGTH + 1))
    await user.keyboard('{Enter}')

    const errorMessage = getByRole('alert')
    expect(errorMessage).toHaveTextContent(
      `Cada tag pode ter no máximo ${LIMITS.TAG_MAX_LENGTH} caracteres.`,
    )
  })

  it('exibe sugestões de tags ao digitar', async () => {
    const user = userEvent.setup()
    const { getByRole, getByText } = render(
      <ControlledTagChips suggestions={['tag1', 'tag2', 'tag3']} />,
    )

    const input = getByRole('combobox')

    await user.type(input, 't')

    await expect(getByText('#tag1')).toBeDefined()
  })

  it('adiciona uma tag sugerida ao clicar nela', async () => {
    const user = userEvent.setup()
    const { getByRole, getByText, getByLabelText } = render(
      <ControlledTagChips suggestions={['tag1', 'tag2', 'tag3']} />,
    )

    const input = getByRole('combobox')

    await user.type(input, 't')

    const suggestion = getByText('#tag1')
    await user.click(suggestion)

    expect(getByLabelText('Tag tag1')).toBeDefined()
  })

  it('navega pelas sugestões usando as setas do teclado e adiciona a tag selecionada ao pressionar Enter', async () => {
    const user = userEvent.setup()
    const { getByRole, getByLabelText } = render(
      <ControlledTagChips suggestions={['tag1', 'tag2', 'tag3']} />,
    )

    const input = getByRole('combobox')

    await user.type(input, 't')

    await user.keyboard('{ArrowDown}')
    await user.keyboard('{ArrowDown}')
    await user.keyboard('{Enter}')

    expect(getByLabelText('Tag tag2')).toBeDefined()
  })
})
