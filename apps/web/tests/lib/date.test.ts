import { describe, expect, it } from 'vitest'
import { formatBookmarkDate } from '@/lib/date'

describe('formatBookmarkDate', () => {
  it('formata timestamp em pt-BR', () => {
    const timestamp = new Date(2026, 4, 15, 12, 0, 0).getTime()
    const formatted = formatBookmarkDate(timestamp)

    expect(formatted).toContain('15')
    expect(formatted).toContain('2026')
    expect(formatted.toLowerCase()).toContain('mai')
  })
})
