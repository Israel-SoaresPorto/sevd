import { useCallback } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { ExternalCaptureView } from '@/features/capture/components/external-capture-view'
import { MinimalCaptureLayout } from '@/shared/components/layout/minimal-capture-layout'
import { RouteErrorFallback } from '@/shared/components/route-error-fallback'
import { validateSaveSearchParams } from './-search-params'

export const Route = createFileRoute('/save')({
  component: SaveCapturePage,
  errorComponent: RouteErrorFallback,
  validateSearch: validateSaveSearchParams,
})

function SaveCapturePage() {
  const search = Route.useSearch()
  const navigate = useNavigate()

  const handleOpenDashboard = useCallback(() => {
    void navigate({ to: '/' })
  }, [navigate])

  const handleCloseWindow = useCallback(() => {
    window.close()
  }, [])

  return (
    <MinimalCaptureLayout showBackLink={search.source !== 'bookmarklet'}>
      <ExternalCaptureView
        search={search}
        onOpenDashboard={handleOpenDashboard}
        onCloseWindow={handleCloseWindow}
      />
    </MinimalCaptureLayout>
  )
}
