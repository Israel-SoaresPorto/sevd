import { useState } from 'react'

export type UseModalState<T> =
  | { open: false }
  | { open: true; mode: 'create' }
  | { open: true; mode: 'edit'; data: T }

export default function useModal<T>(initialState?: UseModalState<T>) {
  const [modal, setModal] = useState<UseModalState<T>>(
    initialState || { open: false },
  )

  const openCreateModal = () => {
    setModal({ open: true, mode: 'create' })
  }

  const openEditModal = (data: T) => {
    setModal({ open: true, mode: 'edit', data })
  }

  return { modal, setModal, openCreateModal, openEditModal }
}
