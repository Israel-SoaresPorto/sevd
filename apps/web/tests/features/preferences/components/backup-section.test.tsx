import 'fake-indexeddb/auto'
import { cleanup, render, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { DEFAULT_PREFERENCES, LIMITS } from '@sevd/core'
import type { BackupPayloadV1, ColorToken } from '@sevd/core'
import { SevdDatabase } from '@/data/local/db'
import { createBackupService } from '@/services/backup.service'
import { createCaptureService } from '@/services/capture.service'
import { createCategoryService } from '@/services/category.service'
import { preferencesService } from '@/services/preferences.service'
import { Toaster, createToastManager } from '@/shared/components/ui/toast'
import { BackupSection } from '@/features/preferences/components/backup-section'
import usePreferences from '@/features/preferences/hooks/use-preferences'

let dbCounter = 0

function createTestContext() {
  dbCounter += 1
  const testDb = new SevdDatabase(`sevd_backup_section_test_${dbCounter}`, {
    indexedDB: new IDBFactory(),
    IDBKeyRange,
  })
  const backupService = createBackupService(testDb)
  const categoryService = createCategoryService(testDb)
  const captureService = createCaptureService(testDb, {
    fetchMetadata: vi.fn().mockResolvedValue(null),
  })
  const downloadFile = vi.fn()
  const toastManager = createToastManager()

  return {
    testDb,
    backupService,
    categoryService,
    captureService,
    downloadFile,
    toastManager,
  }
}

function BackupSectionHarness({
  ctx,
}: {
  ctx: ReturnType<typeof createTestContext>
}) {
  const { preferences, updatePreferences } = usePreferences()

  return (
    <div>
      <BackupSection
        lastBackupAt={preferences.lastBackupAt}
        onLastBackupAtChange={(lastBackupAt) =>
          updatePreferences({ lastBackupAt })
        }
        deps={{
          backup: ctx.backupService,
          downloadFile: ctx.downloadFile,
          toastManager: ctx.toastManager,
        }}
      />
      <Toaster toastManager={ctx.toastManager} />
    </div>
  )
}

function createJsonFile(content: string, name = 'backup.json'): File {
  const file = new File([content], name, { type: 'application/json' })
  if (typeof file.text !== 'function') {
    Object.defineProperty(file, 'text', {
      value: async () => content,
    })
  }
  return file
}

describe('BackupSection', () => {
  let ctx: ReturnType<typeof createTestContext>

  beforeEach(() => {
    preferencesService.updatePreferences(DEFAULT_PREFERENCES)
    ctx = createTestContext()
  })

  afterEach(async () => {
    cleanup()
    ctx.toastManager.close()
    preferencesService.updatePreferences(DEFAULT_PREFERENCES)
    await ctx.testDb.delete()
  })

  it('exporta JSON atualizando lastBackupAt e exporta Markdown sem alterar lastBackupAt', async () => {
    const user = userEvent.setup()

    const category = await ctx.categoryService.createCategory(
      'Leitura',
      'blue',
      'BookOpen',
    )
    if (!category) throw new Error('Falha ao criar categoria')

    await ctx.captureService.saveOrUpdateBookmark({
      url: 'https://react.dev',
      title: 'React Docs',
      categoryId: category.id,
      tags: ['react'],
      isFavorite: false,
    })

    const { getByRole, getByText, findByText } = render(
      <BackupSectionHarness ctx={ctx} />,
    )

    expect(
      getByText('Nenhum backup JSON exportado ainda.'),
    ).toBeInTheDocument()

    // Exportar Markdown não altera lastBackupAt
    await user.click(getByRole('button', { name: 'Exportar Markdown' }))
    expect(await findByText('Backup Markdown exportado')).toBeInTheDocument()
    expect(ctx.downloadFile).toHaveBeenCalledWith(
      expect.stringMatching(/^sevd-backup-\d{4}-\d{2}-\d{2}\.md$/),
      expect.stringContaining('## Leitura'),
      'text/markdown;charset=utf-8',
    )
    expect(preferencesService.getPreferences().lastBackupAt).toBeNull()
    expect(
      getByText('Nenhum backup JSON exportado ainda.'),
    ).toBeInTheDocument()

    // Exportar JSON atualiza lastBackupAt na UI
    await user.click(getByRole('button', { name: 'Exportar JSON' }))
    expect(await findByText('Backup JSON exportado')).toBeInTheDocument()
    expect(ctx.downloadFile).toHaveBeenCalledWith(
      expect.stringMatching(/^sevd-backup-\d{4}-\d{2}-\d{2}\.json$/),
      expect.stringContaining('"version": 1'),
      'application/json;charset=utf-8',
    )
    expect(preferencesService.getPreferences().lastBackupAt).not.toBeNull()
    expect(await findByText(/Último backup JSON:/)).toBeInTheDocument()
  })

  it('exporta e reimporta exibindo banner "X criados · Y atualizados · Z ignorados" sem 2ª linha quando não há ajustes', async () => {
    const user = userEvent.setup()

    const category = await ctx.categoryService.createCategory(
      'Dev',
      'indigo',
      'Code',
    )
    if (!category) throw new Error('Falha ao criar categoria')

    await ctx.captureService.saveOrUpdateBookmark({
      url: 'https://vitest.dev',
      title: 'Vitest',
      categoryId: category.id,
      tags: ['test'],
      isFavorite: false,
    })

    const { getByRole, getByLabelText, findByRole, queryByText } = render(
      <BackupSectionHarness ctx={ctx} />,
    )

    await user.click(getByRole('button', { name: 'Exportar JSON' }))

    await waitFor(() => {
      expect(ctx.downloadFile).toHaveBeenCalledTimes(1)
    })

    const exportedJson = ctx.downloadFile.mock.calls[0][1] as string
    const fileInput = getByLabelText('Selecionar arquivo de backup JSON')
    await user.upload(fileInput, createJsonFile(exportedJson))

    const banner = await findByRole('status')
    expect(banner).toHaveTextContent(
      '0 criados · 0 atualizados · 2 ignorados',
    )
    expect(queryByText(/Ajustes de sanitização/)).toBeNull()
  })

  it('exibe a 2ª linha condicional de ajustes de sanitização quando o arquivo precisa de correções', async () => {
    const user = userEvent.setup()
    const now = Date.now()

    const payloadWithAdjustments: BackupPayloadV1 = {
      version: 1,
      exportedAt: now,
      categories: [
        {
          id: 'cat-sanitized',
          name: 'Categoria Nova',
          color: 'cor-inexistente' as unknown as ColorToken,
          icon: 'Folder',
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        },
      ],
      bookmarks: [
        {
          id: 'bm-long-title',
          url: 'https://example.com/artigo',
          normalizedUrl: 'https://example.com/artigo',
          title: 'X'.repeat(LIMITS.TITLE_MAX_LENGTH + 10),
          domain: 'example.com',
          categoryId: 'cat-sanitized',
          tags: [],
          isFavorite: false,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        },
        {
          id: 'bm-invalid-url',
          url: 'javascript:alert(1)',
          normalizedUrl: 'javascript:alert(1)',
          title: 'Malicioso',
          domain: '',
          categoryId: null,
          tags: [],
          isFavorite: false,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        },
      ],
    }

    const { getByLabelText, findByRole } = render(
      <BackupSectionHarness ctx={ctx} />,
    )

    const fileInput = getByLabelText('Selecionar arquivo de backup JSON')
    await user.upload(
      fileInput,
      createJsonFile(JSON.stringify(payloadWithAdjustments)),
    )

    const banner = await findByRole('status')
    expect(banner).toHaveTextContent(
      '2 criados · 0 atualizados · 0 ignorados',
    )
    expect(banner).toHaveTextContent(/Ajustes de sanitização:/)
    expect(banner).toHaveTextContent(/1 URL inválida descartada/)
    expect(banner).toHaveTextContent(/1 título truncado/)
    expect(banner).toHaveTextContent(/1 cor normalizada/)
  })

  it('exibe erro estrutural claro para arquivo inválido e não altera dados locais', async () => {
    const user = userEvent.setup()

    await ctx.captureService.saveOrUpdateBookmark({
      url: 'https://hono.dev',
      title: 'Hono',
      categoryId: null,
      tags: [],
      isFavorite: false,
    })

    const { getByLabelText, findByRole } = render(
      <BackupSectionHarness ctx={ctx} />,
    )

    const fileInput = getByLabelText('Selecionar arquivo de backup JSON')

    // Versão inválida
    await user.upload(
      fileInput,
      createJsonFile(
        JSON.stringify({
          version: 2,
          exportedAt: Date.now(),
          bookmarks: [],
          categories: [],
        }),
      ),
    )

    const alert = await findByRole('alert')
    expect(alert).toHaveTextContent(
      /Apenas a versão 1 do backup é suportada/i,
    )
    expect(alert).toHaveTextContent(/Nenhum dado local foi alterado/i)

    // Dados locais intactos
    const localBookmarks = await ctx.testDb.bookmarks.toArray()
    expect(localBookmarks).toHaveLength(1)
    expect(localBookmarks[0].title).toBe('Hono')
  })
})
