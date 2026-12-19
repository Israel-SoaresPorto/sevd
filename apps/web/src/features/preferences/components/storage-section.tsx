import { HardDrive, ShieldAlert, ShieldCheck } from 'lucide-react'
import { Badge } from '@/shared/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Skeleton } from '@/shared/components/ui/skeleton'
import type { StoragePersistenceStatus } from '../hooks/use-storage-persistence'

export interface StorageSectionProps {
  status: StoragePersistenceStatus
}

export function StorageSection({ status }: StorageSectionProps) {
  const isProtected = status === 'persisted'

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <HardDrive aria-hidden="true" className="size-4" />
          <span>Armazenamento local</span>
        </CardTitle>
        <CardDescription>
          Seus links ficam salvos neste dispositivo via IndexedDB.
        </CardDescription>
      </CardHeader>

      <CardContent className="gap-3">
        {status === 'loading' ? (
          <Skeleton
            aria-label="Verificando persistência do armazenamento"
            className="h-12 w-full rounded-lg"
          />
        ) : isProtected ? (
          <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-3.5">
            <div className="flex items-center gap-2">
              <ShieldCheck
                aria-hidden="true"
                className="size-5 shrink-0 text-token-emerald-fg"
              />
              <span className="text-sm font-medium text-foreground">
                Armazenamento protegido
              </span>
              <Badge variant="secondary" className="ml-auto">
                Persistente
              </Badge>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              O navegador concedeu armazenamento persistente. Seus dados locais
              não serão removidos automaticamente em limpezas de espaço.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-3.5">
            <div className="flex items-center gap-2">
              <ShieldAlert
                aria-hidden="true"
                className="size-5 shrink-0 text-token-amber-fg"
              />
              <span className="text-sm font-medium text-foreground">
                Pode ser apagado pelo navegador
              </span>
              <Badge variant="outline" className="ml-auto">
                Atenção
              </Badge>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              O navegador pode remover os dados deste site se houver pouco
              espaço livre ou após períodos sem uso (no Safari/iOS, isso pode
              ocorrer em cerca de 7 dias se o app não estiver instalado).
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Recomendação: instale o SEVD na tela inicial e exporte um backup
              periodicamente.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
