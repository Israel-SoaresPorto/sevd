export type AppErrorKind =
  | 'storage-quota'
  | 'storage-unavailable'
  | 'unexpected'

export interface ClassifiedAppError {
  kind: AppErrorKind
  title: string
  description: string
  hints: string[]
}

const STORAGE_UNAVAILABLE_ERROR_NAMES = new Set([
  'OpenFailedError',
  'DatabaseClosedError',
  'MissingAPIError',
  'SecurityError',
  'InvalidStateError',
  'VersionError',
  'BackingStoreError',
])

interface ErrorLike {
  name?: unknown
  message?: unknown
  inner?: ErrorLike
}

function asErrorLike(error: unknown): ErrorLike | null {
  if (typeof error === 'object' && error !== null) {
    return error
  }
  return null
}

function collectErrorNames(error: unknown): string[] {
  const names: string[] = []
  let current = asErrorLike(error)
  let depth = 0

  while (current && depth < 4) {
    if (typeof current.name === 'string' && current.name.trim()) {
      names.push(current.name.trim())
    }
    current = asErrorLike(current.inner)
    depth += 1
  }

  return names
}

function extractTechnicalDetails(error: unknown): string | null {
  if (typeof error === 'string') {
    const trimmed = error.trim()
    return trimmed || null
  }

  const errObj = asErrorLike(error)
  if (!errObj) return null

  const parts: string[] = []
  if (typeof errObj.name === 'string' && errObj.name.trim()) {
    parts.push(errObj.name.trim())
  }
  if (typeof errObj.message === 'string' && errObj.message.trim()) {
    parts.push(errObj.message.trim())
  }

  if (parts.length > 0) {
    return parts.join(': ')
  }

  return null
}

export function classifyAppError(error: unknown): ClassifiedAppError {
  const names = collectErrorNames(error)
  const details = extractTechnicalDetails(error)
  const lowerDetails = (details ?? '').toLowerCase()

  const isQuotaError =
    names.includes('QuotaExceededError') || lowerDetails.includes('quota')

  if (isQuotaError) {
    return {
      kind: 'storage-quota',
      title: 'Espaço de armazenamento esgotado',
      description:
        'O navegador atingiu o limite de espaço local e não conseguiu salvar ou ler os dados do SEVD.',
      hints: [
        'Libere espaço no dispositivo ou nos dados de sites do navegador.',
        'Se conseguir abrir as Configurações, exporte um backup em JSON para proteger seus links.',
      ],
    }
  }

  const isStorageUnavailable =
    names.some((name) => STORAGE_UNAVAILABLE_ERROR_NAMES.has(name)) ||
    lowerDetails.includes('indexeddb') ||
    lowerDetails.includes('dexie') ||
    lowerDetails.includes('idbfactory')

  if (isStorageUnavailable) {
    return {
      kind: 'storage-unavailable',
      title: 'Não foi possível acessar os dados',
      description:
        'O SEVD armazena localmente seus links neste dispositivo, mas o navegador bloqueou ou falhou.',
      hints: [
        'Verifique se você está em uma aba privada/anônima.',
        'Confira se os dados e cookies deste site não estão bloqueados nas configurações do navegador.',
        'Tente recarregar a página.',
      ],
    }
  }

  return {
    kind: 'unexpected',
    title: 'Algo deu errado ao carregar esta tela',
    description:
      'Ocorreu um erro inesperado ao exibir o conteúdo. Seus dados salvos no dispositivo permanecem preservados.',
    hints: [
      'Tente recarregar a visualização ou voltar para o Dashboard.',
    ],
  }
}
