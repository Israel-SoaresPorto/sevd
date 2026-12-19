import { describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { CategoryCombobox } from '@/shared/components/category-combobox'
import { LIMITS } from '@sevd/core'
import type { Category } from '@sevd/core'
import { useState } from 'react'

function SetupCategoryCombobox({
  categories,
  value,
  onChange,
}: {
  categories: Category[]
  value: string | null
  onChange?: (categoryId: string | null) => void
}) {
  const [categoriesState, setCategories] = useState<Category[]>(categories)
  const [valueState, setValue] = useState(value)

  const handleChange = (categoryId: string | null) => {
    setValue(categoryId)
    onChange?.(categoryId)
  }

  const handleCreateCategory = (categoryName: string) => {
    const newCategory: Category = {
      id: (categoriesState.length + 1).toString(),
      name: categoryName,
      color: 'emerald',
      icon: 'Folder',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      deletedAt: null,
    }
    setCategories([...categoriesState, newCategory])
    setValue(newCategory.id)
    onChange?.(newCategory.id)
  }

  return (
    <CategoryCombobox
      categories={categoriesState}
      value={valueState}
      onChange={handleChange}
      onCreateCategory={handleCreateCategory}
    />
  )
}

describe('CategoryCombobox', () => {
  const categories: Category[] = [
    {
      id: '1',
      name: 'Programação',
      color: 'cyan',
      icon: 'Code',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      deletedAt: null,
    },
    {
      id: '2',
      name: 'Design',
      color: 'amber',
      icon: 'Palette',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      deletedAt: null,
    },
  ]

  it('inbox (sem categoria) deve ser selecionado quando value for null', () => {
    const { getByText } = render(
      <CategoryCombobox categories={[]} value={null} onChange={() => {}} />,
    )

    expect(getByText('Inbox (Sem Categoria)')).toBeInTheDocument()
  })

  it('exibe o nome da categoria selecionada quando value for uma categoria existente', () => {
    const { getByText } = render(
      <CategoryCombobox
        categories={categories}
        value="1"
        onChange={() => {}}
      />,
    )

    expect(getByText('Programação')).toBeInTheDocument()
  })

  it('abre o dropdown quando clicado', async () => {
    const user = userEvent.setup()
    const { getByRole, findByRole } = render(
      <CategoryCombobox
        categories={categories}
        value={null}
        onChange={() => {}}
      />,
    )

    const combobox = getByRole('combobox')
    await user.click(combobox)
    expect(await findByRole('dialog')).toBeInTheDocument()
  })

  it('seleciona a categoria quando uma opção é clicada', async () => {
    const user = userEvent.setup()
    const handleChange = vi.fn()
    const { getByRole, findByRole } = render(
      <SetupCategoryCombobox
        categories={categories}
        value={null}
        onChange={handleChange}
      />,
    )

    await user.click(getByRole('combobox'))
    const option = await findByRole('option', { name: 'Design' })
    await user.click(option)

    expect(handleChange).toHaveBeenCalledWith('2')
    expect(getByRole('combobox')).toHaveTextContent('Design')
  })

  it('digita o nome da categoria e seleciona a opção correspondente', async () => {
    const user = userEvent.setup()
    const handleChange = vi.fn()
    const { getByRole, findByRole } = render(
      <SetupCategoryCombobox
        categories={categories}
        value="1"
        onChange={handleChange}
      />,
    )

    await user.click(getByRole('combobox'))
    const input = await findByRole('combobox', { name: "Filtrar categoria" })
    await user.type(input, 'programacao')
    const option = await findByRole('option', { name: 'Programação' })
    await user.click(option)

    expect(handleChange).toHaveBeenCalledWith('1')
    expect(getByRole('combobox')).toHaveTextContent('Programação')
  })

  it('exibe "+ Criar" quando não há categorias correspondentes ao filtro', async () => {
    const user = userEvent.setup()
    const categoryInput = 'Testes'
    const { getByRole, findByRole } = render(
      <SetupCategoryCombobox
        categories={categories}
        value={null}
        onChange={() => {}}
      />,
    )

    await user.click(getByRole('combobox'))
    const input = await findByRole('combobox', { name: "Filtrar categoria" })
    await user.type(input, categoryInput)
    const createOption = await findByRole('option', { name: `Criar "${categoryInput}"` })

    expect(createOption).toBeInTheDocument()
  })

  it('cria uma nova categoria quando "+ Criar" é clicado', async () => {
    const user = userEvent.setup()
    const handleChange = vi.fn()
    const categoryInput = 'Testes'
    const { getByRole, findByRole } = render(
      <SetupCategoryCombobox
        categories={categories}
        value={null}
        onChange={handleChange}
      />,
    )

    const combobox = getByRole('combobox')
    await user.click(combobox)
    const input = await findByRole('combobox', { name: "Filtrar categoria" })
    await user.type(input, categoryInput)
    const createOption = await findByRole('option', { name: `Criar "${categoryInput}"` })
    await user.click(createOption)

    expect(combobox).toHaveTextContent(categoryInput)
    expect(handleChange).toHaveBeenCalledWith(expect.any(String))
  })

  it('não exibe "+ Criar" quando há correspondência exata no filtro', async () => {
    const user = userEvent.setup()
    const { getByRole, findByRole, queryByRole } = render(
      <SetupCategoryCombobox
        categories={categories}
        value={null}
        onChange={() => {}}
      />,
    )

    await user.click(getByRole('combobox'))
    const input = await findByRole('combobox', { name: "Filtrar categoria" })
    await user.type(input, 'programacao')
    const createOption = queryByRole('option', { name: /Criar/ })

    expect(createOption).not.toBeInTheDocument()
  })

  it("trunca o texto da opção de criar categoria quando o input ultrapassa o limite de caracteres", async () => {
    const user = userEvent.setup()
    const { getByRole, findByRole } = render(
      <SetupCategoryCombobox
        categories={categories}
        value={null}
        onChange={() => {}}
      />,
    )

    const combobox = getByRole('combobox')
    
    await user.click(combobox)
    const input = await findByRole('combobox', { name: "Filtrar categoria" })
    const expectedMaxLengthInput = 'a'.repeat(LIMITS.CATEGORY_NAME_MAX_LENGTH + 2)
    await user.type(input, expectedMaxLengthInput)
    
    const dialog = await findByRole('dialog')
    expect(input).toHaveValue('a'.repeat(LIMITS.CATEGORY_NAME_MAX_LENGTH))
    expect(dialog).toHaveTextContent(`Criar "${'a'.repeat(LIMITS.CATEGORY_NAME_MAX_LENGTH)}"`)
  })

  it('executa comandos de teclado para criar uma nova categoria', async () => {
    const user = userEvent.setup()
    const handleChange = vi.fn()
    const categoryInput = 'Testes'
    const { getByRole, findByRole } = render(
      <SetupCategoryCombobox
        categories={categories}
        value={null}
        onChange={handleChange}
      />,
    )

    const combobox = getByRole('combobox')
    await user.click(combobox)
    const input = await findByRole('combobox', { name: "Filtrar categoria" })
    await user.type(input, categoryInput)
    await user.keyboard("{ArrowDown}")
    await user.keyboard("{ArrowUp}")
    await user.keyboard("{ArrowDown}")
    await user.keyboard('{Enter}')

    expect(combobox).toHaveTextContent(categoryInput)
    expect(handleChange).toHaveBeenCalledWith(expect.any(String))
  })

  it('fecha o dropdown com "Esc"', async () => {
    const user = userEvent.setup()
    const { getByRole, findByRole, queryByRole } = render(
      <SetupCategoryCombobox
        categories={categories}
        value={null}
        onChange={() => {}}
      />,
    )

    await user.click(getByRole('combobox'))
    await findByRole('dialog')
    await user.keyboard('{Escape}')
    const dialog = queryByRole('dialog')

    expect(dialog).not.toBeInTheDocument()
  })
})
