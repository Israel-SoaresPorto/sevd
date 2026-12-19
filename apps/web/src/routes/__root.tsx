import { useEffect } from 'react'
import { Outlet, createRootRoute } from '@tanstack/react-router'

import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'

import '../styles.css'
import useThemeSync from '@/shared/hooks/use-theme'
import { Toaster } from '@/shared/components/ui/toast'
import { pwaInstallStore } from '@/lib/pwa-install'
import { RouteErrorFallback } from '@/shared/components/route-error-fallback'
import { NotFoundFallback } from '@/shared/components/not-found-fallback'
import { PwaUpdateBanner } from '@/shared/components/pwa-update-banner'

export const Route = createRootRoute({
  component: RootComponent,
  errorComponent: RouteErrorFallback,
  notFoundComponent: NotFoundFallback,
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
      <PwaUpdateBanner />
    </>
  )
}
