import { LIMITS, truncateText } from '@sevd/core'

export function normalizeCategoryName(name: string): string {
  const trimmedName = name.trim()

  if (trimmedName.length === 0) {
    throw new Error('O nome da categoria não pode estar vazio.')
  }

  const truncatedName = truncateText(
    trimmedName,
    LIMITS.CATEGORY_NAME_MAX_LENGTH,
  )

  return truncatedName;
}
