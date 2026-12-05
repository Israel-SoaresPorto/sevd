import { beforeEach, describe, expect, it, vi } from 'vitest'
import { metadataClient } from '@/data/remote/metadata'

describe('metadataClient', () => {
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    fetchMock = vi.mocked(globalThis.fetch)

    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        title: 'Test Title',
        faviconUrl: 'https://example.com/favicon.ico',
        finalUrl: 'https://example.com/final-url',
      }),
    })
  })

  it('retorna metadados da URL', async () => {
    const url = 'https://example.com'
    const metadata = await metadataClient.fetchMetadata(url)

    expect(metadata).toEqual({
      title: 'Test Title',
      faviconUrl: 'https://example.com/favicon.ico',
      finalUrl: 'https://example.com/final-url',
    })
  })

  it('retorna null para URL inválida', async () => {
    const url = 'invalid-url'
    const metadata = await metadataClient.fetchMetadata(url)

    expect(metadata).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('retorna null quando o fetch falha', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({}),
    })

    const url = 'https://example.com'
    const metadata = await metadataClient.fetchMetadata(url)

    expect(metadata).toBeNull()
  })

  it('retorna null quando a resposta têm title ausente', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        title: null,
        faviconUrl: 'https://example.com/favicon.ico',
        finalUrl: 'https://example.com/final-url',
      }),
    })

    const url = 'https://example.com'
    const metadata = await metadataClient.fetchMetadata(url)

    expect(metadata).toBeNull()
  })

  it('retorna null quando estiver offline', async () => {
    vi.stubGlobal('navigator', {
      onLine: false,
    })

    const url = 'https://example.com'
    const metadata = await metadataClient.fetchMetadata(url)

    expect(metadata).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([
    [400, 'Bad Request'],
    [403, 'Forbidden'],
    [415, 'Unsupported Media Type'],
    [500, 'Internal Server Error'],
    [502, 'Bad Gateway'],
    [504, 'Gateway Timeout'],
  ])('retorna null para status %i', async (status, statusText) => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status,
      statusText,
      json: async () => ({}),
    })

    const url = 'https://example.com'
    const metadata = await metadataClient.fetchMetadata(url)

    expect(metadata).toBeNull()
  })

  it('respeita o timeout de para a URL', async () => {
    vi.useFakeTimers()

    fetchMock.mockImplementationOnce((_input, init) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener(
          'abort',
          () => {
            reject(new Error('Aborted'))
          },
          { once: true },
        )
      })
    })

    const result = metadataClient.fetchMetadata('https://example.com', {
      timeoutMs: 5000,
    })

    // Simula um atraso no fetch para testar o timeout
    await vi.advanceTimersByTimeAsync(5000)

    await expect(result).resolves.toBeNull()
    expect(fetchMock.mock.calls[0]?.[1]?.signal?.aborted).toBe(true)

    vi.useRealTimers()
  })

  it('cancela a requisição quando o sinal é abortado', async () => {
    const abortController = new AbortController()

    fetchMock.mockImplementationOnce((_input, init) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener(
          'abort',
          () => {
            reject(new Error('Aborted'))
          },
          { once: true },
        )
      })
    })

    const result = metadataClient.fetchMetadata('https://example.com', {
      signal: abortController.signal,
    })

    // Aborta a requisição
    abortController.abort()

    await expect(result).resolves.toBeNull()
    expect(fetchMock.mock.calls[0]?.[1]?.signal?.aborted).toBe(true)
  })

  it.each([
    [Error, 'Failed to fetch'],
    [Error, 'Network Error'],  
  ])('retorna null para erro %s', async (ErrorClass, errorMessage) => {
    fetchMock.mockRejectedValueOnce(new ErrorClass(errorMessage))

    const url = 'https://example.com'
    const metadata = await metadataClient.fetchMetadata(url)

    expect(metadata).toBeNull()
  })
})
