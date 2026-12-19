import { render } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DashboardSearchBar } from '@/features/dashboard/components/dashboard-search-bar'

describe('DashboardSearchBar', () => {
  it('atualiza o termo de busca ao digitar e permite limpar via botão e Esc', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    const { getByRole, queryByRole } = render(
      <DashboardSearchBar value="" onChange={onChange} debounceMs={0} />,
    )

    const input = getByRole('searchbox', { name: 'Buscar links' })
    expect(queryByRole('button', { name: 'Limpar busca' })).toBeNull()

    await user.type(input, 'programacao')
    expect(onChange).toHaveBeenLastCalledWith('programacao')

    const clearButton = getByRole('button', { name: 'Limpar busca' })
    await user.click(clearButton)
    expect(input).toHaveValue('')
    expect(onChange).toHaveBeenLastCalledWith('')

    await user.type(input, 'react')
    await user.keyboard('{Escape}')
    expect(input).toHaveValue('')
    expect(onChange).toHaveBeenLastCalledWith('')
  })

  it('foca a busca com atalho "/" fora de inputs e com Ctrl+K', async () => {
    const user = userEvent.setup()

    const { getByRole, getByPlaceholderText } = render(
      <div>
        <DashboardSearchBar value="" onChange={vi.fn()} debounceMs={0} />
        <input type="text" placeholder="Outro campo" />
      </div>,
    )

    const searchInput = getByRole('searchbox', { name: 'Buscar links' })
    const otherInput = getByPlaceholderText('Outro campo')

    // "/" fora de campo editável foca a busca
    await user.keyboard('/')
    expect(searchInput).toHaveFocus()

    // "/" dentro de outro input não rouba o foco
    await user.click(otherInput)
    expect(otherInput).toHaveFocus()
    await user.keyboard('/')
    expect(otherInput).toHaveFocus()
    expect(otherInput).toHaveValue('/')

    // Ctrl+K foca a busca mesmo estando em outro input
    await user.keyboard('{Control>}k{/Control}')
    expect(searchInput).toHaveFocus()
  })

  it('sincroniza o input quando a prop value muda externamente (Voltar/Avançar)', () => {
    const { getByRole, rerender } = render(
      <DashboardSearchBar value="inicial" onChange={vi.fn()} debounceMs={0} />,
    )

    const searchInput = getByRole('searchbox', { name: 'Buscar links' })
    expect(searchInput).toHaveValue('inicial')

    rerender(
      <DashboardSearchBar
        value="restaurado"
        onChange={vi.fn()}
        debounceMs={0}
      />,
    )
    expect(searchInput).toHaveValue('restaurado')
  })
})
