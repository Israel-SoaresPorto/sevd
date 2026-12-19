import 'fake-indexeddb/auto'
import { Component } from 'react'
import type { ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { render, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { classifyAppError } from '@/lib/storage-error'
import { NotFoundView } from '@/shared/components/not-found-fallback'
import { RouteErrorView } from '@/shared/components/route-error-fallback'

class TestErrorBoundary extends Component<
  { children: ReactNode; onRetry?: () => void },
  { error: unknown }
> {
  state: { error: unknown } = { error: null }

  static getDerivedStateFromError(error: unknown) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <RouteErrorView
          error={this.state.error}
          onRetry={() => {
            this.props.onRetry?.()
            this.setState({ error: null })
          }}
        />
      )
    }
    return this.props.children
  }
}

function FailingIndexedDbConsumer({ shouldFail }: { shouldFail: boolean }) {
  const data = useLiveQuery(async () => {
    if (shouldFail) {
      const err = new Error('A mutation operation was attempted on a database that did not allow mutations.')
      err.name = 'OpenFailedError'
      throw err
    }
    return ['Link recuperado']
  }, [shouldFail])

  if (!data) return <div>Carregando...</div>
  return <div>{data[0]}</div>
}

describe('Estados de erros daa aplicação', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('classifyAppError classifica erros de quota, IndexedDB indisponível e erro genérico', () => {
    const quotaError = {
      name: 'DatabaseClosedError',
      message: 'Quota exceeded',
      inner: { name: 'QuotaExceededError', message: 'Disk full' },
    }
    expect(classifyAppError(quotaError).kind).toBe('storage-quota')
    expect(classifyAppError(quotaError).title).toBe(
      'Espaço de armazenamento esgotado',
    )

    const openError = new Error('IndexedDB blocked in private mode')
    openError.name = 'OpenFailedError'
    expect(classifyAppError(openError).kind).toBe('storage-unavailable')
    expect(classifyAppError(openError).title).toBe(
      'Não foi possível acessar os dados',
    )

    const genericError = new Error('Falha inesperada')
    expect(classifyAppError(genericError).kind).toBe('unexpected')
    expect(classifyAppError(genericError).title).toBe(
      'Algo deu errado ao carregar esta tela',
    )
  })

  it('simula falha de abertura do IndexedDB no useLiveQuery e exibe mensagem útil em pt-BR (sem tela branca)', async () => {
    const user = userEvent.setup()
    vi.spyOn(console, 'error').mockImplementation(() => undefined)

    let fail = true
    const { findByRole, getByRole, rerender, findByText } = render(
      <TestErrorBoundary
        onRetry={() => {
          fail = false
        }}
      >
        <FailingIndexedDbConsumer shouldFail={fail} />
      </TestErrorBoundary>,
    )

    const alert = await findByRole('alert')
    expect(alert).toHaveTextContent('Não foi possível acessar os dados')
    expect(alert).toHaveTextContent(/modo|privada|anônima/i)
    expect(alert).not.toHaveTextContent(/OpenFailedError/)
    expect(alert).not.toHaveTextContent('Detalhes técnicos')

    // Recuperação ao tentar novamente
    rerender(
      <TestErrorBoundary
        onRetry={() => {
          fail = false
        }}
      >
        <FailingIndexedDbConsumer shouldFail={false} />
      </TestErrorBoundary>,
    )
    await user.click(getByRole('button', { name: 'Tentar novamente' }))

    await waitFor(async () => {
      expect(await findByText('Link recuperado')).toBeInTheDocument()
    })
  })

  it('exibe orientação de espaço esgotado e backup quando ocorre QuotaExceededError', () => {
    const quotaErr = new Error('The quota has been exceeded.')
    quotaErr.name = 'QuotaExceededError'

    const { getByRole } = render(
      <RouteErrorView
        error={quotaErr}
        onRetry={vi.fn()}
        onReload={vi.fn()}
        onGoHome={vi.fn()}
      />,
    )

    const alert = getByRole('alert')
    expect(alert).toHaveTextContent('Espaço de armazenamento esgotado')
    expect(alert).toHaveTextContent(/backup em JSON/i)
  })

  it('NotFoundView exibe mensagem em pt-BR e aciona navegação para o Dashboard', async () => {
    const user = userEvent.setup()
    const onGoHome = vi.fn()

    const { getByRole, getByText } = render(
      <NotFoundView onGoHome={onGoHome} />,
    )

    expect(getByText('Página não encontrada')).toBeInTheDocument()
    await user.click(
      getByRole('button', { name: 'Voltar para o Dashboard' }),
    )
    expect(onGoHome).toHaveBeenCalledTimes(1)
  })
})
