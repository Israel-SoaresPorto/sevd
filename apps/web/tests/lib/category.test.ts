import { normalizeCategoryName } from '@/lib/category'
import { LIMITS } from '@sevd/core'
import { describe, expect, it } from 'vitest'

describe('normalizeCategoryName', () => {
  it('remove espacos em branco', () => {
    const name = '   Category Name   '
    const normalized = normalizeCategoryName(name)
    expect(normalized).toBe('Category Name')
  })

  it('lança um erro para nomes vazios', () => {
    expect(() => normalizeCategoryName('')).toThrow(
      'O nome da categoria não pode estar vazio.',
    )
  })

  it('trunca nomes que excedem o comprimento máximo', () => {
    const longName = 'A'.repeat(LIMITS.CATEGORY_NAME_MAX_LENGTH + 10)
    const normalized = normalizeCategoryName(longName)
    expect(normalized.length).toBe(LIMITS.CATEGORY_NAME_MAX_LENGTH)
  })
})
