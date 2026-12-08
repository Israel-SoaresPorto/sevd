import { DashboardSidebar } from '@/shared/components/layout/dashboard/dashboard-sidebar'
import DashboardLayout from '@/shared/components/layout/dashboard/dashboard-layout'
import { createFileRoute, Outlet } from '@tanstack/react-router'

export const Route = createFileRoute('/_dashboard')({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <DashboardLayout sidebar={<DashboardSidebar />}>
      <Outlet />
    </DashboardLayout>
  )
}
