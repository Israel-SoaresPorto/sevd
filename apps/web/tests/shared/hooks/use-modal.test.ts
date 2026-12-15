import { describe, expect, it } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import useModal from '@/shared/hooks/use-modal'
import type { UseModalState } from '@/shared/hooks/use-modal'

interface TestData {
  id: number
  name: string
}

describe('useModal', () => {
  it('inicializa com o estado padrão quando nenhum estado inicial é fornecido', () => {
    const { result } = renderHook(() => useModal<TestData>())
    expect(result.current.modal).toEqual({ open: false })
  })

  it('inicializa com o estado fornecido quando um estado inicial é fornecido', () => {
    const initialState: UseModalState<TestData> = {
      open: true,
      mode: 'edit',
      data: { id: 1, name: 'Test' },
    }
    const { result } = renderHook(() => useModal<TestData>(initialState))
    expect(result.current.modal).toEqual(initialState)
  })

  it('abre modal em estado de criação', () => {
    const { result } = renderHook(() => useModal<TestData>())
    act(() => {
      result.current.openCreateModal()
    })
    expect(result.current.modal).toEqual({ open: true, mode: 'create' })
  })

  it('abre modal em estado de edição com os dados fornecidos', () => {
    const { result } = renderHook(() => useModal<TestData>())
    const testData: TestData = { id: 1, name: 'Test' }
    act(() => {
      result.current.openEditModal(testData)
    })
    expect(result.current.modal).toEqual({
      open: true,
      mode: 'edit',
      data: testData,
    })
  })

  it('fecha modal', () => {
    const { result } = renderHook(() =>
      useModal<TestData>({ open: true, mode: 'create' }),
    )
    act(() => {
      result.current.setModal({ open: false })
    })
    expect(result.current.modal).toEqual({ open: false })
  })
})
