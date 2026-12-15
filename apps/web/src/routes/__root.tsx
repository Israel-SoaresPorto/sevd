import { useEffect } from 'react'
import { Outlet, createRootRoute } from '@tanstack/react-router'

import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'

import '../styles.css'
import useThemeSync from '@/shared/hooks/use-theme'
import { Toaster } from '@/shared/components/ui/toast'
import { pwaInstallStore } from '@/lib/pwa-install'

export const Route = createRootRoute({
  component: RootComponent,
})

function RootComponent() {
  useThemeSync()

  useEffect(() => {
    pwaInstallStore.init()
  }, [])

  return (
    <>
      <Outlet />
      <Toaster />
      <TanStackDevtools
        config={{
          position: 'bottom-right',
        }}
        plugins={[
          {
            name: 'TanStack Router',
            render: <TanStackRouterDevtoolsPanel />,
          },
        ]}
      />
    </>
  )
}
