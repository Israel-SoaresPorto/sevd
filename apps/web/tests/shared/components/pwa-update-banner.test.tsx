import { describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import { PwaUpdateBanner } from '@/shared/components/pwa-update-banner'

const { useRegisterSWMock } = vi.hoisted(() => {
  return {
    useRegisterSWMock: vi.fn()
  }
})

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: useRegisterSWMock,
}))

describe('PwaUpdateBanner', () => {
  it("exibe banner de atualização quando 'needRefresh' é verdadeiro", () => {
    useRegisterSWMock.mockReturnValue({
      needRefresh: [true, vi.fn()],
      updateServiceWorker: vi.fn(),
    })

    const { getByText } = render(<PwaUpdateBanner />)

    expect(getByText('Atualização disponível')).toBeInTheDocument()
  })

  it("não exibe banner de atualização quando 'needRefresh' é falso", () => {
    useRegisterSWMock.mockReturnValue({
      needRefresh: [false, vi.fn()],
      updateServiceWorker: vi.fn(),
    })

    const { queryByText } = render(<PwaUpdateBanner />)

    expect(queryByText('Atualização disponível')).not.toBeInTheDocument()
  })

  it("chama 'updateServiceWorker' quando o botão 'Recarregar' é clicado", () => {
    const updateServiceWorkerMock = vi.fn()
    useRegisterSWMock.mockReturnValue({
      needRefresh: [true, vi.fn()],
      updateServiceWorker: updateServiceWorkerMock,
    })

    const { getByText } = render(<PwaUpdateBanner />)

    const reloadButton = getByText('Recarregar')
    reloadButton.click()

    expect(updateServiceWorkerMock).toHaveBeenCalledWith(true)
  })
})
