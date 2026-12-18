import { useId } from 'react'
import type { UserPreferences } from '@sevd/core'
import {
  Globe,
  LayoutGrid,
  List,
  Monitor,
  Moon,
  Shield,
  Sun,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Field, FieldLabel } from '@/shared/components/ui/field'
import {
  NativeSelect,
  NativeSelectOption,
} from '@/shared/components/ui/native-select'
import { Separator } from '@/shared/components/ui/separator'
import { GroupKeyDown, GroupKeyDownItem } from '@/shared/components/group-keydown'

export interface PreferencesSectionProps {
  preferences: UserPreferences
  onUpdate: (patch: Partial<UserPreferences>) => void
}

const THEME_OPTIONS: ReadonlyArray<{
  value: UserPreferences['theme']
  label: string
  Icon: typeof Monitor
}> = [
  { value: 'system', label: 'Sistema', Icon: Monitor },
  { value: 'light', label: 'Claro', Icon: Sun },
  { value: 'dark', label: 'Escuro', Icon: Moon },
]

const VIEW_MODE_OPTIONS: ReadonlyArray<{
  value: UserPreferences['viewMode']
  label: string
  Icon: typeof LayoutGrid
}> = [
  { value: 'cards', label: 'Cards', Icon: LayoutGrid },
  { value: 'compact', label: 'Lista compacta', Icon: List },
]

const FAVICON_MODE_OPTIONS: ReadonlyArray<{
  value: UserPreferences['faviconMode']
  label: string
  description: string
  Icon: typeof Globe
}> = [
  {
    value: 'proxy',
    label: 'Via proxy',
    description: 'Busca ícones pela própria origem sem expor seu IP a terceiros.',
    Icon: Globe,
  },
  {
    value: 'local-only',
    label: 'Apenas avatares locais',
    description: 'Não faz requisições de favicon; exibe iniciais com cor local.',
    Icon: Shield,
  },
]

export function PreferencesSection({
  preferences,
  onUpdate,
}: PreferencesSectionProps) {
  const sectionId = useId()
  const sortSelectId = `${sectionId}-sort`
  const metadataLabelId = `${sectionId}-metadata-label`
  const metadataDescId = `${sectionId}-metadata-desc`

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Aparência e exibição</CardTitle>
          <CardDescription>
            Preferências sincronizadas automaticamente com o Dashboard.
          </CardDescription>
        </CardHeader>

        <CardContent className="gap-5">
          <Field>
            <FieldLabel>Tema</FieldLabel>
            <GroupKeyDown
              aria-label="Tema da interface"
              className="grid grid-cols-3 gap-2"
            >
              {THEME_OPTIONS.map(({ value, label, Icon }) => {
                const isSelected = preferences.theme === value
                return (
                  <GroupKeyDownItem
                    key={value}
                    aria-checked={isSelected}
                    onClick={() => onUpdate({ theme: value })}
                    className={cn(
                      'flex min-h-11 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none hover:bg-primary/20',
                      isSelected
                        ? 'border-primary bg-primary/10 text-foreground'
                        : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    <Icon aria-hidden="true" className="size-4 shrink-0" />
                    <span>{label}</span>
                  </GroupKeyDownItem>
                )
              })}
            </GroupKeyDown>
          </Field>

          <Separator />

          <Field>
            <FieldLabel>Modo de exibição</FieldLabel>
            <GroupKeyDown
              role="radiogroup"
              aria-label="Modo de exibição"
              className="grid grid-cols-2 gap-2"
            >
              {VIEW_MODE_OPTIONS.map(({ value, label, Icon }) => {
                const isSelected = preferences.viewMode === value
                return (
                  <GroupKeyDownItem
                    key={value}
                    aria-checked={isSelected}
                    onClick={() => onUpdate({ viewMode: value })}
                    className={cn(
                      'flex min-h-11 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none hover:bg-primary/20',
                      isSelected
                        ? 'border-primary bg-primary/10 text-foreground'
                        : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    <Icon aria-hidden="true" className="size-4 shrink-0" />
                    <span>{label}</span>
                  </GroupKeyDownItem>
                )
              })}
            </GroupKeyDown>
          </Field>

          <Separator />

          <Field>
            <FieldLabel htmlFor={sortSelectId}>Ordenação padrão</FieldLabel>
            <NativeSelect
              id={sortSelectId}
              aria-label="Ordenação padrão"
              value={preferences.sortBy}
              onChange={(event) =>
                onUpdate({
                  sortBy: event.target.value as UserPreferences['sortBy'],
                })
              }
              className="min-h-11 w-full bg-muted text-sm sm:max-w-xs"
            >
              <NativeSelectOption value="newest">
                Mais recentes
              </NativeSelectOption>
              <NativeSelectOption value="oldest">
                Mais antigos
              </NativeSelectOption>
              <NativeSelectOption value="alpha">
                Ordem alfabética (A-Z)
              </NativeSelectOption>
            </NativeSelect>
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Privacidade e captura</CardTitle>
          <CardDescription>
            Controle como o SEVD busca metadados e exibe ícones dos links
            salvos.
          </CardDescription>
        </CardHeader>

        <CardContent className="gap-5">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
              <p
                id={metadataLabelId}
                className="text-sm font-medium text-foreground"
              >
                Buscar metadados automaticamente
              </p>
              <p id={metadataDescId} className="text-sm text-muted-foreground">
                Consulta api de metadados ao colar ou compartilhar uma
                URL para sugerir título e favicon.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={preferences.fetchMetadata}
              aria-labelledby={metadataLabelId}
              aria-describedby={metadataDescId}
              onClick={() =>
                onUpdate({ fetchMetadata: !preferences.fetchMetadata })
              }
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'relative inline-flex h-6 w-11 items-center rounded-full border border-transparent transition-colors',
                  preferences.fetchMetadata ? 'bg-primary' : 'bg-input',
                )}
              >
                <span
                  className={cn(
                    'inline-block size-5 rounded-full bg-background shadow-xs transition-transform',
                    preferences.fetchMetadata
                      ? 'translate-x-5'
                      : 'translate-x-0.5',
                  )}
                />
              </span>
            </button>
          </div>

          <Separator />

          <Field>
            <FieldLabel>Exibição de favicons</FieldLabel>
            <GroupKeyDown
              aria-label="Exibição de favicons"
              className="grid grid-cols-1 gap-2 sm:grid-cols-2"
            >
              {FAVICON_MODE_OPTIONS.map(
                ({ value, label, description, Icon }) => {
                  const isSelected = preferences.faviconMode === value
                  return (
                    <GroupKeyDownItem
                      key={value}
                      aria-checked={isSelected}
                      onClick={() => onUpdate({ faviconMode: value })}
                      className={cn(
                        'flex min-w-0 min-h-fit whitespace-normal flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                        isSelected
                          ? 'border-primary bg-primary/10 text-foreground hover:bg-primary/20'
                          : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground',
                      )}
                    >
                      <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                        <Icon aria-hidden="true" className="size-4 shrink-0" />
                        <span>{label}</span>
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {description}
                      </span>
                    </GroupKeyDownItem>
                  )
                },
              )}
            </GroupKeyDown>
          </Field>
        </CardContent>
      </Card>
    </div>
  )
}
