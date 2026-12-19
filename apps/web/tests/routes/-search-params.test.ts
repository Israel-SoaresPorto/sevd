import { validateDashboardSearchParams, validateSaveSearchParams } from '@/routes/-search-params'
import { describe, it, expect } from 'vitest'

describe('Search Params Functions', () => {
  describe('validateDashboardSearchParams', () => {
    it('valida e normaliza os parámetros de busca', () => {
      const params = {
        q: '  test query  ',
        view: 'inbox',
        cat: '  category  ',
        tags: 'tag1, tag2, #tag3, TAG1',
      }

      const result = validateDashboardSearchParams(params)

      expect(result).toEqual({
        q: 'test query',
        view: 'inbox',
        tags: 'tag1,tag2,tag3',
      })
    })

    it('retorna apenas "view" quando válido e ignora "cat"', () => {
      const params = {
        q: '  test query  ',
        view: 'inbox',
        cat: '  category  ',
        tags: 'tag1, tag2, #tag3, TAG1',
      }

      const result = validateDashboardSearchParams(params)

      expect(result).toEqual({
        q: 'test query',
        view: 'inbox',
        category: undefined,
        tags: 'tag1,tag2,tag3',
      })
    })
  })

  describe('validateSaveSearchParams', () => {
    it('valida e normaliza os parámetros de busca para salvar', () => {
      const rawParams = {
        url: '  https://example.com  ',
        title: '  Example Title  ',
        text: '  Example Text  ',
        icon: '  https://example.com/icon.png  ',
        source: 'bookmarklet',
      }

      const result = validateSaveSearchParams(rawParams)

      expect(result).toEqual({
        url: 'https://example.com',
        title: 'Example Title',
        text: 'Example Text',
        icon: 'https://example.com/icon.png',
        source: 'bookmarklet',
      })
    })

    it('ignora campos inválidos ou vazios', () => {
      const rawParams = {
        url: '',
        title: null,
        text: undefined,
        icon: '   ',
        source: 'invalidSource',
      }

      const result = validateSaveSearchParams(rawParams)

      expect(result).toEqual({})
    })
  })
})
