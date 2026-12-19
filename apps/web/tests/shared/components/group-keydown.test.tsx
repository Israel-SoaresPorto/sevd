import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import {
  GroupKeyDown,
  GroupKeyDownItem,
} from '@/shared/components/group-keydown'

function renderGroupKeyDown() {
  return render(
    <GroupKeyDown>
      <GroupKeyDownItem>Item 1</GroupKeyDownItem>
      <GroupKeyDownItem>Item 2</GroupKeyDownItem>
      <GroupKeyDownItem>Item 3</GroupKeyDownItem>
    </GroupKeyDown>,
  )
}

describe('GroupKeyDown', () => {
  it('permite navegar entre os itens usando as teclas de seta (acima/abaixo)', async () => {
    const { getAllByRole } = renderGroupKeyDown()
    const radios = getAllByRole('radio')
    await userEvent.click(radios[0])
    await userEvent.keyboard('{arrowdown}')
    expect(radios[1]).toHaveFocus()

    await userEvent.keyboard('{arrowup}')
    expect(radios[0]).toHaveFocus()
  })

  it('permite navegar entre os itens usando as teclas de seta (esquerda/direita)', async () => {
    const { getAllByRole } = renderGroupKeyDown()
    const radios = getAllByRole('radio')
    await userEvent.click(radios[0])
    await userEvent.keyboard('{arrowright}')
    expect(radios[1]).toHaveFocus()

    await userEvent.keyboard('{arrowleft}')
    expect(radios[0]).toHaveFocus()
  })

  it('retorna ao primeiro item quando é navegado ao ultimo item', async () => {
    const { getAllByRole } = renderGroupKeyDown()
    const radios = getAllByRole('radio')
    await userEvent.click(radios[0])
    
    await userEvent.keyboard('{arrowdown}')
    expect(radios[1]).toHaveFocus()

    await userEvent.keyboard('{arrowdown}')
    expect(radios[2]).toHaveFocus()

    await userEvent.keyboard('{arrowdown}')
    expect(radios[0]).toHaveFocus()
  })

  it('retorna ao ultimo item quando é navegado ao primeiro item', async () => {
    const { getAllByRole } = renderGroupKeyDown()
    const radios = getAllByRole('radio')
    await userEvent.click(radios[0])

    await userEvent.keyboard('{arrowup}')
    expect(radios[2]).toHaveFocus()
  })
})
