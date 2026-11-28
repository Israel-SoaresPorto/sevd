import {
  extractDomain,
  LIMITS,
  limitTags,
  normalizeUrl,
  normalizeTag,
  truncateText,
} from '@sevd/core'
import type { CaptureData, CaptureInput } from './types'

/**
 * Normaliza a entrada de dados de captura, processando campos como URL, título, nota e tags.
 * @param input O objeto CaptureInput contendo os dados a serem normalizados.
 * @returns Um objeto CaptureData com os campos normalizados.
 */
export function normalizeCaptureData(input: CaptureInput): CaptureData {
  // Normaliza a URL, extrai o domínio, e trunca o título e a nota.
  const normalizedUrl = normalizeUrl(input.url)
  const domain = extractDomain(input.url)
  const trimmedTitle = input.title.trim()
  const normalizedTitle = trimmedTitle
    ? truncateText(trimmedTitle, LIMITS.TITLE_MAX_LENGTH)
    : domain
  const normalizedNote = input.note
    ? truncateText(input.note.trim(), LIMITS.NOTE_MAX_LENGTH)
    : null

  // Normaliza, deduplica e limita as tags.
  const normalizedTags = input.tags
    .map((tag) => truncateText(normalizeTag(tag.trim()), LIMITS.TAG_MAX_LENGTH))
    .filter((tag) => tag.length > 0)
  const deduplicatedTags = [...new Set(normalizedTags)]
  const limitedTags = limitTags(deduplicatedTags)

  // Define o valor padrão para isFavorite caso não seja fornecido.
  const isFavorite =
    typeof input.isFavorite === 'boolean' ? input.isFavorite : false

  return {
    url: input.url,
    normalizedUrl,
    domain,
    title: normalizedTitle,
    categoryId: input.categoryId,
    tags: limitedTags,
    note: normalizedNote || undefined,
    faviconUrl: input.faviconUrl,
    isFavorite,
  }
}
