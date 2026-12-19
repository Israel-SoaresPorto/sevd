import { ArrowLeft } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import usePreferences from '../hooks/use-preferences'
import { usePwaInstall } from '../hooks/use-pwa-install'
import type { UsePwaInstallDeps } from '../hooks/use-pwa-install'
import { useStoragePersistence } from '../hooks/use-storage-persistence'
import type { StoragePersistenceDeps } from '../hooks/use-storage-persistence'
import { BackupSection } from './backup-section'
import type { BackupSectionDeps } from './backup-section'
import type { BookmarkletSectionProps } from './bookmarklet-section'
import { InstallSection } from './install-section'
import { PreferencesSection } from './preferences-section'
import { StorageSection } from './storage-section'
import Logo from '@/shared/components/layout/logo'

export interface SettingsPageProps {
  onBack?: () => void
  persistenceDeps?: StoragePersistenceDeps
  installDeps?: UsePwaInstallDeps
  bookmarkletDeps?: BookmarkletSectionProps
  backupDeps?: Partial<BackupSectionDeps>
}

export default function SettingsPage({
  onBack,
  persistenceDeps,
  installDeps,
  bookmarkletDeps,
  backupDeps,
}: SettingsPageProps) {
  const { preferences, updatePreferences } = usePreferences()
  const persistenceStatus = useStoragePersistence(persistenceDeps)
  const { canInstall, isInstalled, isPrompting, capabilities, promptInstall } =
    usePwaInstall(installDeps)

  return (
    <div className="flex min-h-dvh w-full flex-col bg-background">
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="flex gap-3">
          {onBack && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onBack}
              className="min-h-11 gap-2 px-3 cursor-pointer"
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
              <span>Voltar</span>
            </Button>
          )}
          <Logo />
        </div>
        <h1 className="text-md font-medium text-foreground">Configurações</h1>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6">
        <PreferencesSection
          preferences={preferences}
          onUpdate={updatePreferences}
        />

        <StorageSection status={persistenceStatus} />

        <BackupSection
          lastBackupAt={preferences.lastBackupAt}
          onLastBackupAtChange={(lastBackupAt) =>
            updatePreferences({ lastBackupAt })
          }
          deps={backupDeps}
        />

        <InstallSection
          canInstall={canInstall}
          isInstalled={isInstalled}
          isPrompting={isPrompting}
          capabilities={capabilities}
          onInstall={() => void promptInstall()}
          bookmarklet={bookmarkletDeps}
        />
      </main>
    </div>
  )
}
