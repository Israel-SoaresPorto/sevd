import { useMemo, useRef, useState } from 'react'
import type { MergeSummary, SanitizationReport } from '@sevd/core'
import {
  AlertCircle,
  CheckCircle2,
  DatabaseBackup,
  Download,
  FileText,
  Upload,
} from 'lucide-react'
import { formatBackupDateTime } from '@/lib/date'
import { buildBackupFilename, downloadTextFile } from '@/lib/download'
import { backupService } from '@/services/backup.service'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Separator } from '@/shared/components/ui/separator'
import { toast } from '@/shared/components/ui/toast'

export interface BackupSectionDeps {
  backup: Pick<
    typeof backupService,
    'exportBackupJson' | 'exportBackupMarkdown' | 'importBackupJson'
  >
  downloadFile: typeof downloadTextFile
  toastManager: Pick<typeof toast, 'add'>
}

export interface BackupSectionProps {
  lastBackupAt: number | null
  onLastBackupAtChange: (timestamp: number) => void
  deps?: Partial<BackupSectionDeps>
}

interface ImportBannerState {
  summary: MergeSummary
  report: SanitizationReport
}

function formatSanitizationAdjustments(report: SanitizationReport): string[] {
  const items: string[] = []

  if (report.invalidUrlsDropped > 0) {
    items.push(
      report.invalidUrlsDropped === 1
        ? '1 URL inválida descartada'
        : `${report.invalidUrlsDropped} URLs inválidas descartadas`,
    )
  }
  if (report.titlesTruncated > 0) {
    items.push(
      report.titlesTruncated === 1
        ? '1 título truncado'
        : `${report.titlesTruncated} títulos truncados`,
    )
  }
  if (report.notesTruncated > 0) {
    items.push(
      report.notesTruncated === 1
        ? '1 nota truncada'
        : `${report.notesTruncated} notas truncadas`,
    )
  }
  if (report.tagsNormalized > 0) {
    items.push(
      report.tagsNormalized === 1
        ? '1 link com tags normalizadas'
        : `${report.tagsNormalized} links com tags normalizadas`,
    )
  }
  if (report.categoryNamesTruncated > 0) {
    items.push(
      report.categoryNamesTruncated === 1
        ? '1 nome de categoria truncado'
        : `${report.categoryNamesTruncated} nomes de categorias truncados`,
    )
  }
  if (report.colorsNormalized > 0) {
    items.push(
      report.colorsNormalized === 1
        ? '1 cor normalizada'
        : `${report.colorsNormalized} cores normalizadas`,
    )
  }
  if (report.iconsNormalized > 0) {
    items.push(
      report.iconsNormalized === 1
        ? '1 ícone normalizado'
        : `${report.iconsNormalized} ícones normalizados`,
    )
  }

  return items
}

export function BackupSection({
  lastBackupAt,
  onLastBackupAtChange,
  deps,
}: BackupSectionProps) {
  const services = useMemo<BackupSectionDeps>(
    () => ({
      backup: deps?.backup ?? backupService,
      downloadFile: deps?.downloadFile ?? downloadTextFile,
      toastManager: deps?.toastManager ?? toast,
    }),
    [deps?.backup, deps?.downloadFile, deps?.toastManager],
  )

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isExportingJson, setIsExportingJson] = useState(false)
  const [isExportingMarkdown, setIsExportingMarkdown] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [importBanner, setImportBanner] = useState<ImportBannerState | null>(
    null,
  )
  const [importError, setImportError] = useState<string | null>(null)

  const handleExportJson = async () => {
    if (isExportingJson) return
    setIsExportingJson(true)

    try {
      const { payload, json } = await services.backup.exportBackupJson()
      const filename = buildBackupFilename('json', payload.exportedAt)
      services.downloadFile(filename, json, 'application/json;charset=utf-8')
      onLastBackupAtChange(payload.exportedAt)
      services.toastManager.add({
        title: 'Backup JSON exportado',
        type: 'success',
      })
    } catch {
      services.toastManager.add({
        title: 'Não foi possível exportar o backup JSON',
        type: 'error',
      })
    } finally {
      setIsExportingJson(false)
    }
  }

  const handleExportMarkdown = async () => {
    if (isExportingMarkdown) return
    setIsExportingMarkdown(true)

    try {
      const { payload, markdown } = await services.backup.exportBackupMarkdown()
      const filename = buildBackupFilename('md', payload.exportedAt)
      services.downloadFile(filename, markdown, 'text/markdown;charset=utf-8')
      services.toastManager.add({
        title: 'Backup Markdown exportado',
        type: 'success',
      })
    } catch {
      services.toastManager.add({
        title: 'Não foi possível exportar o backup Markdown',
        type: 'error',
      })
    } finally {
      setIsExportingMarkdown(false)
    }
  }

  const handleFileSelected = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0]
    if (!file || isImporting) return

    setIsImporting(true)
    setImportError(null)
    setImportBanner(null)

    try {
      const rawJson = await file.text()
      const result = await services.backup.importBackupJson(rawJson)
      setImportBanner({
        summary: result.summary,
        report: result.report,
      })
      services.toastManager.add({
        title: 'Backup importado com sucesso',
        type: 'success',
      })
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Não foi possível importar o arquivo de backup.'
      setImportError(message)
    } finally {
      setIsImporting(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const totalCreated = importBanner
    ? importBanner.summary.bookmarksCreated +
      importBanner.summary.categoriesCreated
    : 0
  const totalUpdated = importBanner
    ? importBanner.summary.bookmarksUpdated +
      importBanner.summary.categoriesUpdated
    : 0
  const totalIgnored = importBanner
    ? importBanner.summary.bookmarksIgnored +
      importBanner.summary.categoriesIgnored
    : 0

  const sanitizationAdjustments = importBanner
    ? formatSanitizationAdjustments(importBanner.report)
    : []

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <DatabaseBackup aria-hidden="true" className="size-4" />
          <span>Backup de dados</span>
        </CardTitle>
        <CardDescription>
          Exporte seus links e categorias em JSON (completo para restauração) ou
          Markdown (somente leitura), ou importe um backup existente para
          mesclar com os dados locais.
        </CardDescription>
      </CardHeader>

      <CardContent className="gap-4">
        <p className="text-xs text-muted-foreground">
          {lastBackupAt !== null ? (
            <>
              Último backup JSON:{' '}
              <strong className="font-medium text-foreground">
                {formatBackupDateTime(lastBackupAt)}
              </strong>
            </>
          ) : (
            'Nenhum backup JSON exportado ainda.'
          )}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isExportingJson || isImporting}
            onClick={() => void handleExportJson()}
            className="min-h-11 gap-2 px-4"
          >
            <Download aria-hidden="true" className="size-4" />
            <span>
              {isExportingJson ? 'Exportando JSON...' : 'Exportar JSON'}
            </span>
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={isExportingMarkdown || isImporting}
            onClick={() => void handleExportMarkdown()}
            className="min-h-11 gap-2 px-4"
          >
            <FileText aria-hidden="true" className="size-4" />
            <span>
              {isExportingMarkdown
                ? 'Exportando Markdown...'
                : 'Exportar Markdown'}
            </span>
          </Button>
        </div>

        <Separator />

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              aria-label="Selecionar arquivo de backup JSON"
              onChange={(event) => void handleFileSelected(event)}
              className="sr-only"
            />
            <Button
              type="button"
              disabled={isImporting}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-11 shrink-0 gap-2 px-4"
            >
              <Upload aria-hidden="true" className="size-4" />
              <span>{isImporting ? 'Importando...' : 'Importar JSON'}</span>
            </Button>
          </div>

          {importBanner && (
            <div
              role="status"
              className="flex flex-col gap-1 rounded-lg border border-border bg-muted/40 p-3.5 text-sm"
            >
              <div className="flex items-center gap-2 font-medium text-foreground">
                <CheckCircle2
                  aria-hidden="true"
                  className="size-4 shrink-0 text-token-emerald-fg"
                />
                <span>
                  {totalCreated} criados · {totalUpdated} atualizados ·{' '}
                  {totalIgnored} ignorados
                </span>
              </div>

              {sanitizationAdjustments.length > 0 && (
                <p className="pl-6 text-xs leading-relaxed text-muted-foreground">
                  Ajustes de sanitização: {sanitizationAdjustments.join(', ')}.
                </p>
              )}
            </div>
          )}

          {importError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
            >
              <AlertCircle
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              <div className="space-y-0.5">
                <p className="font-medium">{importError}</p>
                <p className="text-xs opacity-90">
                  Nenhum dado local foi alterado.
                </p>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
