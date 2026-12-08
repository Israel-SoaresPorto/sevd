import { describe, expect, it } from 'vitest'
import {
  isEditableTarget,
  parseTagsParam,
  resolveActiveSidebarSection,
  toggleTagParam,
} from '@/features/dashboard/utils/dashboard-filters'

describe('dashboard-filters utils', () => {
  describe('parseTagsParam', () => {
    it('retorna array vazio quando ausente ou vazio', () => {
      expect(parseTagsParam(undefined)).toEqual([])
      expect(parseTagsParam('')).toEqual([])
    })

    it('normaliza, remove # e deduplica tags separadas por vírgula', () => {
      expect(parseTagsParam('React, #TS, react , , nodejs')).toEqual([
        'react',
        'ts',
        'nodejs',
      ])
    })
  })

  describe('toggleTagParam', () => {
    it('adiciona tag quando não existe', () => {
      expect(toggleTagParam(undefined, 'react')).toBe('react')
      expect(toggleTagParam('react', 'typescript')).toBe('react,typescript')
    })

    it('remove tag quando já existe e retorna undefined ao remover a última', () => {
      expect(toggleTagParam('react,typescript', 'react')).toBe('typescript')
      expect(toggleTagParam('typescript', 'typescript')).toBeUndefined()
    })
  })

  describe('resolveActiveSidebarSection', () => {
    it('garante estado ativo exclusivo entre rotas, visões e categorias', () => {
      expect(
        resolveActiveSidebarSection({
          isHome: true,
          isCategoriesManage: false,
          isSettings: false,
        }),
      ).toEqual({ type: 'all' })

      expect(
        resolveActiveSidebarSection({
          isHome: true,
          isCategoriesManage: false,
          isSettings: false,
          view: 'inbox',
          cat: 'cat-1',
        }),
      ).toEqual({ type: 'view', view: 'inbox' })

      expect(
        resolveActiveSidebarSection({
          isHome: true,
          isCategoriesManage: false,
          isSettings: false,
          cat: 'cat-1',
        }),
      ).toEqual({ type: 'category', categoryId: 'cat-1' })

      expect(
        resolveActiveSidebarSection({
          isHome: false,
          isCategoriesManage: true,
          isSettings: false,
          view: 'favorites',
        }),
      ).toEqual({ type: 'category-manage' })

      expect(
        resolveActiveSidebarSection({
          isHome: false,
          isCategoriesManage: false,
          isSettings: true,
        }),
      ).toEqual({ type: 'settings' })
    })
  })

  describe('isEditableTarget', () => {
    it('identifica campos editáveis corretamente', () => {
      const input = document.createElement('input')
      const textarea = document.createElement('textarea')
      const select = document.createElement('select')
      const button = document.createElement('button')
      const div = document.createElement('div')

      expect(isEditableTarget(input)).toBe(true)
      expect(isEditableTarget(textarea)).toBe(true)
      expect(isEditableTarget(select)).toBe(true)
      expect(isEditableTarget(button)).toBe(false)
      expect(isEditableTarget(div)).toBe(false)
      expect(isEditableTarget(null)).toBe(false)
    })
  })
})
