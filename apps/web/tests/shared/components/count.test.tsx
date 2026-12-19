import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import Count from '@/shared/components/count'

describe('Count', () => {
  it('aplica o limite quando o valor excede o máximo', () => {
    const { getByText } = render(<Count value={15} max={10} />)
    const countElement = getByText('15/10')
    expect(countElement).toHaveClass('text-amber-600')
  })
})