import { describe, expect, it, vi } from 'vitest'
import { LIMITS } from '@sevd/core'
import {
  generateBookmarkletSource,
  generateBookmarkletUrl,
} from '@/lib/bookmarklet'

describe('generateBookmarkletUrl', () => {
  it('gera URL javascript: válida, URL-encoded e sem quebras de linha', () => {
    const bookmarklet = generateBookmarkletUrl('https://sevd.example.com')

    expect(bookmarklet.startsWith('javascript:')).toBe(true)
    expect(bookmarklet).not.toMatch(/[\r\n\s]/)

    const encodedPayload = bookmarklet.slice('javascript:'.length)
    const decoded = decodeURIComponent(encodedPayload)
    expect(decoded).toBe(generateBookmarkletSource('https://sevd.example.com'))
  })

  it('remove barra final do origin para evitar //save', () => {
    const source = generateBookmarkletSource('https://sevd.example.com///')
    expect(source).toContain('const o="https://sevd.example.com";')
    expect(source).not.toContain('https://sevd.example.com/')
  })

  it('executa e abre popup 440x580 centralizado em /save com url, title, text (<= 280), icon e source=bookmarklet', () => {
    const bookmarklet = generateBookmarkletUrl('https://sevd.example.com')
    const decoded = decodeURIComponent(
      bookmarklet.slice('javascript:'.length),
    )

    const longSelection = 'A'.repeat(350)
    const openSpy = vi.fn()
    const mockWindow = {
      getSelection: () => ({ toString: () => longSelection }),
      open: openSpy,
    }
    const mockDocument = {
      title: 'Artigo de Teste & Demo',
      querySelector: vi.fn((selector: string) => {
        if (selector.includes('icon')) {
          return { href: 'https://blog.exemplo.com/favicon.png' }
        }
        return null
      }),
    }
    const mockLocation = {
      href: 'https://blog.exemplo.com/post?a=1&b=2',
    }
    const mockScreen = {
      width: 1440,
      height: 900,
    }

    const runner = new Function(
      'window',
      'document',
      'location',
      'screen',
      decoded,
    )
    runner(mockWindow, mockDocument, mockLocation, mockScreen)

    expect(openSpy).toHaveBeenCalledTimes(1)
    const [targetUrl, targetName, features] = openSpy.mock.calls[0] as [
      string,
      string,
      string,
    ]

    expect(targetName).toBe('sevd_capture')
    expect(features).toBe('width=440,height=580,left=500,top=160,noopener=0')

    const parsed = new URL(targetUrl)
    expect(parsed.origin).toBe('https://sevd.example.com')
    expect(parsed.pathname).toBe('/save')
    expect(parsed.searchParams.get('url')).toBe(
      'https://blog.exemplo.com/post?a=1&b=2',
    )
    expect(parsed.searchParams.get('title')).toBe('Artigo de Teste & Demo')
    expect(parsed.searchParams.get('text')).toHaveLength(LIMITS.NOTE_MAX_LENGTH)
    expect(parsed.searchParams.get('text')).toBe('A'.repeat(280))
    expect(parsed.searchParams.get('icon')).toBe(
      'https://blog.exemplo.com/favicon.png',
    )
    expect(parsed.searchParams.get('source')).toBe('bookmarklet')
  })

  it('trata ausência de seleção de texto e de link de ícone sem lançar erro', () => {
    const bookmarklet = generateBookmarkletUrl('https://sevd.example.com')
    const decoded = decodeURIComponent(
      bookmarklet.slice('javascript:'.length),
    )

    const openSpy = vi.fn()
    const runner = new Function(
      'window',
      'document',
      'location',
      'screen',
      decoded,
    )
    runner(
      { open: openSpy },
      { title: '', querySelector: () => null },
      { href: 'https://minimal.example.com' },
      { width: 320, height: 480 },
    )

    expect(openSpy).toHaveBeenCalledTimes(1)
    const [targetUrl, , features] = openSpy.mock.calls[0] as [
      string,
      string,
      string,
    ]
    expect(features).toBe('width=440,height=580,left=0,top=0,noopener=0')

    const parsed = new URL(targetUrl)
    expect(parsed.searchParams.get('url')).toBe('https://minimal.example.com')
    expect(parsed.searchParams.get('title')).toBe('')
    expect(parsed.searchParams.get('text')).toBe('')
    expect(parsed.searchParams.get('icon')).toBe('')
    expect(parsed.searchParams.get('source')).toBe('bookmarklet')
  })
})
