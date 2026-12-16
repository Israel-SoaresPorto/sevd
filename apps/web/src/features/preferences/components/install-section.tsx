import {
  CheckCircle2,
  Download,
  Laptop,
  Share2,
  Smartphone,
} from 'lucide-react'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import type { DeviceCapabilities } from '@/lib/pwa-install'
import { BookmarkletSection } from './bookmarklet-section'
import type { BookmarkletSectionProps } from './bookmarklet-section'

export interface InstallSectionProps {
  canInstall: boolean
  isInstalled: boolean
  isPrompting: boolean
  capabilities: DeviceCapabilities
  onInstall: () => void
  bookmarklet?: BookmarkletSectionProps
}

export function InstallSection({
  canInstall,
  isInstalled,
  isPrompting,
  capabilities,
  onInstall,
  bookmarklet,
}: InstallSectionProps) {
  const { platform } = capabilities

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Share2 aria-hidden="true" className="size-4" />
          <span>Salvar de qualquer lugar</span>
        </CardTitle>
        <CardDescription>
          Instale o SEVD como aplicativo para capturar links com menos atrito no
          celular e no desktop.
        </CardDescription>
      </CardHeader>

      <CardContent className="gap-4">
        {isInstalled && (
          <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 text-sm">
            <CheckCircle2
              aria-hidden="true"
              className="size-4 shrink-0 text-token-emerald-fg"
            />
            <span className="font-medium text-foreground">App instalado</span>
            <Badge variant="secondary" className="ml-auto">
              Modo app
            </Badge>
          </div>
        )}

        {canInstall && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Instale o SEVD na tela inicial para acesso offline rápido e
              integração com o sistema.
            </p>
            <Button
              type="button"
              onClick={onInstall}
              disabled={isPrompting}
              className="min-h-11 shrink-0 px-4"
            >
              <Download aria-hidden="true" className="size-4" />
              <span>
                {isPrompting ? 'Instalando...' : 'Instalar aplicativo'}
              </span>
            </Button>
          </div>
        )}

        {platform === 'android' && <AndroidInstructions />}
        {platform === 'ios' && <IosInstructions />}
        {platform === 'desktop' && (
          <div className="flex flex-col gap-3">
            <DesktopInstructions />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <AndroidInstructions compact />
              <IosInstructions compact />
            </div>
          </div>
        )}

        <BookmarkletSection {...bookmarklet} />
      </CardContent>
    </Card>
  )
}

function AndroidInstructions({ compact = false }: { compact?: boolean }) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 p-3.5">
      <div className="mb-1.5 flex items-center gap-2">
        <Smartphone aria-hidden="true" className="size-4 text-muted-foreground" />
        <h3 className="text-sm font-medium text-foreground">
          Android (Chrome / Edge)
        </h3>
        {!compact && <Badge variant="secondary">Dispositivo atual</Badge>}
      </div>
      <ol className="list-decimal space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">
        <li>
          Instale o SEVD usando o botão acima ou pelo menu do navegador (
          <strong>Adicionar à tela inicial</strong>).
        </li>
        <li>
          Em qualquer aplicativo ou navegador, toque em{' '}
          <strong>Compartilhar → SEVD</strong> para salvar o link direto na sua
          coleção.
        </li>
      </ol>
    </div>
  )
}

function IosInstructions({ compact = false }: { compact?: boolean }) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 p-3.5">
      <div className="mb-1.5 flex items-center gap-2">
        <Smartphone aria-hidden="true" className="size-4 text-muted-foreground" />
        <h3 className="text-sm font-medium text-foreground">
          iPhone / iPad (Safari)
        </h3>
        {!compact && <Badge variant="secondary">Dispositivo atual</Badge>}
      </div>
      <ol className="list-decimal space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">
        <li>
          No Safari, toque no botão <strong>Compartilhar</strong> e escolha{' '}
          <strong>Adicionar à Tela de Início</strong>.
        </li>
        <li>
          Como o iOS não suporta Web Share Target para PWAs, copie o link e use
          o botão <strong>Novo Link</strong> no Dashboard — título e favicon são
          preenchidos automaticamente.
        </li>
      </ol>
    </div>
  )
}

function DesktopInstructions() {
  return (
    <div className="rounded-lg border border-border bg-muted/30 p-3.5">
      <div className="mb-1.5 flex items-center gap-2">
        <Laptop aria-hidden="true" className="size-4 text-muted-foreground" />
        <h3 className="text-sm font-medium text-foreground">Desktop</h3>
        <Badge variant="secondary">Dispositivo atual</Badge>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Use o botão <strong>Instalar aplicativo</strong> (quando disponível no
        navegador) ou salve links rapidamente colando a URL no botão{' '}
        <strong>Novo Link</strong> do Dashboard.
      </p>
    </div>
  )
}
