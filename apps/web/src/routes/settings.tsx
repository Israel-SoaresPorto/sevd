import { createFileRoute, useNavigate } from '@tanstack/react-router'
import SettingsPage from '@/features/preferences/components/settings-page'
import { RouteErrorFallback } from '@/shared/components/route-error-fallback'

export const Route = createFileRoute('/settings')({
  component: SettingsRoute,
  errorComponent: RouteErrorFallback,
})

function SettingsRoute() {
  const navigate = useNavigate()

  return (
    <SettingsPage
      onBack={() => {
        void navigate({ to: '/' })
      }}
    />
  )
}
