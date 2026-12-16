import { act, render, waitFor, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_PREFERENCES } from '@sevd/core'
import { generateBookmarkletUrl } from '@/lib/bookmarklet'
import {
  createPwaInstallStore,
  detectDeviceCapabilities,
} from '@/lib/pwa-install'
import type { BeforeInstallPromptEvent } from '@/lib/pwa-install'
import { preferencesService } from '@/services/preferences.service'
import { Toaster, createToastManager } from '@/shared/components/ui/toast'
import usePreferences from '@/features/preferences/hooks/use-preferences'
import SettingsPage from '@/features/preferences/components/settings-page'

function DashboardPreferencesProbe() {
  const { preferences, updatePreferences } = usePreferences()

  return (
    <div>
      <span data-testid="dashboard-sort">{preferences.sortBy}</span>
      <span data-testid="dashboard-view">{preferences.viewMode}</span>
      <span data-testid="dashboard-theme">{preferences.theme}</span>
      <span data-testid="dashboard-metadata">
        {String(preferences.fetchMetadata)}
      </span>
      <span data-testid="dashboard-favicon">{preferences.faviconMode}</span>
      <button
        type="button"
        onClick={() => updatePreferences({ sortBy: 'oldest' })}
      >
        Dashboard: Mais antigos
      </button>
    </div>
  )
}

function createInstallPromptEvent(
  outcome: 'accepted' | 'dismissed' = 'accepted',
) {
  const prompt = vi.fn().mockResolvedValue(undefined)
  const event = new Event('beforeinstallprompt', {
    cancelable: true,
  }) as BeforeInstallPromptEvent
  Object.defineProperties(event, {
    platforms: { value: ['web'], configurable: true },
    prompt: { value: prompt, configurable: true },
    userChoice: {
      value: Promise.resolve({ outcome, platform: 'web' }),
      configurable: true,
    },
  })
  return { event, prompt }
}

describe('SettingsPage', () => {
  beforeEach(() => {
    preferencesService.updatePreferences(DEFAULT_PREFERENCES)
  })

  afterEach(() => {
    preferencesService.updatePreferences(DEFAULT_PREFERENCES)
  })

  it('sincroniza tema, viewMode, sortBy, fetchMetadata e faviconMode bidirecionalmente com o Dashboard', async () => {
    const user = userEvent.setup()
    const store = createPwaInstallStore()

    const { getByRole, getByTestId } = render(
      <div>
        <SettingsPage
          persistenceDeps={{ checkPersisted: async () => true }}
          installDeps={{
            store,
            capabilities: {
              platform: 'desktop',
              isStandalone: false,
              supportsShareTarget: false,
            },
          }}
        />
        <DashboardPreferencesProbe />
      </div>,
    )

    // Alterar sortBy em Settings reflete no Dashboard
    const sortSelect = getByRole('combobox', { name: 'Ordenação padrão' })
    await user.selectOptions(sortSelect, 'alpha')
    expect(getByTestId('dashboard-sort')).toHaveTextContent('alpha')

    // Alterar sortBy no Dashboard reflete em Settings
    await user.click(getByRole('button', { name: 'Dashboard: Mais antigos' }))
    expect(sortSelect).toHaveValue('oldest')

    // Alterar tema
    const themeGroup = getByRole('radiogroup', { name: 'Tema da interface' })
    await user.click(within(themeGroup).getByRole('radio', { name: 'Escuro' }))
    expect(getByTestId('dashboard-theme')).toHaveTextContent('dark')

    // Alterar viewMode
    const viewGroup = getByRole('radiogroup', { name: 'Modo de exibição' })
    await user.click(
      within(viewGroup).getByRole('radio', { name: 'Lista compacta' }),
    )
    expect(getByTestId('dashboard-view')).toHaveTextContent('compact')

    // Alternar fetchMetadata
    const metadataSwitch = getByRole('switch', {
      name: 'Buscar metadados automaticamente',
    })
    expect(metadataSwitch).toHaveAttribute('aria-checked', 'true')
    await user.click(metadataSwitch)
    expect(metadataSwitch).toHaveAttribute('aria-checked', 'false')
    expect(getByTestId('dashboard-metadata')).toHaveTextContent('false')

    // Alterar faviconMode
    const faviconGroup = getByRole('radiogroup', {
      name: 'Exibição de favicons',
    })
    await user.click(
      within(faviconGroup).getByRole('radio', {
        name: /Apenas avatares locais/,
      }),
    )
    expect(getByTestId('dashboard-favicon')).toHaveTextContent('local-only')

    store.dispose()
  })

  it('exibe status de persistência "Armazenamento protegido" quando storage.persisted() retorna true', async () => {
    const store = createPwaInstallStore()

    const { findByText, queryByText } = render(
      <SettingsPage
        persistenceDeps={{ checkPersisted: async () => true }}
        installDeps={{
          store,
          capabilities: {
            platform: 'desktop',
            isStandalone: false,
            supportsShareTarget: false,
          },
        }}
      />,
    )

    expect(await findByText('Armazenamento protegido')).toBeInTheDocument()
    expect(queryByText('Pode ser apagado pelo navegador')).toBeNull()

    store.dispose()
  })

  it('exibe "Pode ser apagado pelo navegador" e orientação quando storage.persisted() retorna false', async () => {
    const store = createPwaInstallStore()

    const { findByText } = render(
      <SettingsPage
        persistenceDeps={{ checkPersisted: async () => false }}
        installDeps={{
          store,
          capabilities: {
            platform: 'desktop',
            isStandalone: false,
            supportsShareTarget: false,
          },
        }}
      />,
    )

    expect(
      await findByText('Pode ser apagado pelo navegador'),
    ).toBeInTheDocument()
    expect(
      await findByText(/instale o SEVD na tela inicial e exporte um backup/i),
    ).toBeInTheDocument()

    store.dispose()
  })

  it('exibe o botão de instalar somente quando beforeinstallprompt existe e executa prompt()', async () => {
    const user = userEvent.setup()
    const store = createPwaInstallStore()

    const { queryByRole, findByRole, findByText } = render(
      <SettingsPage
        persistenceDeps={{ checkPersisted: async () => true }}
        installDeps={{
          store,
          capabilities: {
            platform: 'android',
            isStandalone: false,
            supportsShareTarget: true,
          },
        }}
      />,
    )

    // Sem evento -> botão não existe
    expect(queryByRole('button', { name: 'Instalar aplicativo' })).toBeNull()

    // Dispara beforeinstallprompt -> botão aparece
    const { event, prompt } = createInstallPromptEvent('accepted')
    act(() => {
      window.dispatchEvent(event)
    })

    expect(event.defaultPrevented).toBe(true)

    const installButton = await findByRole('button', {
      name: 'Instalar aplicativo',
    })
    await user.click(installButton)

    expect(prompt).toHaveBeenCalledTimes(1)

    await waitFor(() => {
      expect(queryByRole('button', { name: 'Instalar aplicativo' })).toBeNull()
    })
    expect(await findByText('App instalado')).toBeInTheDocument()

    store.dispose()
  })

  it('adapta instruções da seção "Salvar de qualquer lugar" para Android e iOS', () => {
    const store = createPwaInstallStore()

    const { getByText, queryByText, rerender } = render(
      <SettingsPage
        persistenceDeps={{ checkPersisted: async () => true }}
        installDeps={{
          store,
          capabilities: {
            platform: 'android',
            isStandalone: false,
            supportsShareTarget: true,
          },
        }}
      />,
    )

    expect(getByText('Android (Chrome / Edge)')).toBeInTheDocument()
    expect(getByText(/Compartilhar → SEVD/)).toBeInTheDocument()
    expect(queryByText('iPhone / iPad (Safari)')).toBeNull()

    rerender(
      <SettingsPage
        persistenceDeps={{ checkPersisted: async () => true }}
        installDeps={{
          store,
          capabilities: {
            platform: 'ios',
            isStandalone: false,
            supportsShareTarget: false,
          },
        }}
      />,
    )

    expect(getByText('iPhone / iPad (Safari)')).toBeInTheDocument()
    expect(getByText(/Adicionar à Tela de Início/)).toBeInTheDocument()
    expect(queryByText('Android (Chrome / Edge)')).toBeNull()

    store.dispose()
  })

  it('detecta capacidades corretamente para Android, iOS e Desktop', () => {
    expect(
      detectDeviceCapabilities({
        userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/125.0',
        isStandalone: false,
      }),
    ).toEqual({
      platform: 'android',
      isStandalone: false,
      supportsShareTarget: true,
    })

    expect(
      detectDeviceCapabilities({
        userAgent:
          'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) Safari/604.1',
        isStandalone: true,
      }),
    ).toEqual({
      platform: 'ios',
      isStandalone: true,
      supportsShareTarget: false,
    })

    expect(
      detectDeviceCapabilities({
        userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/125.0',
        isStandalone: false,
      }),
    ).toEqual({
      platform: 'desktop',
      isStandalone: false,
      supportsShareTarget: false,
    })
  })

  it('renderiza bookmarklet arrastável com window.location.origin e permite copiar o código', async () => {
    const user = userEvent.setup()
    const store = createPwaInstallStore()
    const toastManager = createToastManager()
    const copyText = vi.fn().mockResolvedValue(true)
    const origin = 'https://meu-sevd.workers.dev'
    const expectedUrl = generateBookmarkletUrl(origin)

    const { getByRole, findByText } = render(
      <div>
        <SettingsPage
          persistenceDeps={{ checkPersisted: async () => true }}
          installDeps={{
            store,
            capabilities: {
              platform: 'desktop',
              isStandalone: false,
              supportsShareTarget: false,
            },
          }}
          bookmarkletDeps={{
            origin,
            copyText,
          }}
        />
        <Toaster toastManager={toastManager} />
      </div>,
    )

    const dragLink = getByRole('link', {
      name: /Salvar no SEVD/,
    })
    expect(dragLink).toHaveAttribute('href', expectedUrl)
    expect(dragLink).toHaveAttribute('draggable', 'true')

    await user.click(getByRole('button', { name: 'Copiar código' }))

    expect(copyText).toHaveBeenCalledWith(expectedUrl)
    expect(await findByText('Código do bookmarklet copiado')).toBeInTheDocument()

    toastManager.close()
    store.dispose()
  })
})
