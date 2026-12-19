import { DashboardSidebar } from '@/shared/components/layout/dashboard/dashboard-sidebar'
import DashboardLayout from '@/shared/components/layout/dashboard/dashboard-layout'
import { RouteErrorFallback } from '@/shared/components/route-error-fallback'
import { createFileRoute, Outlet } from '@tanstack/react-router'

export const Route = createFileRoute('/_dashboard')({
  component: RouteComponent,
  errorComponent: RouteErrorFallback,
})

function RouteComponent() {
  return (
    <DashboardLayout sidebar={<DashboardSidebar />}>
      <Outlet />
    </DashboardLayout>
  )
}
