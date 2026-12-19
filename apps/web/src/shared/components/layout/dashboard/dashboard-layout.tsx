import { SidebarProvider } from '@/shared/components/ui/sidebar'

export interface DashboardLayoutProps {
  children: React.ReactNode
  sidebar?: React.ReactNode
}

export default function DashboardLayout({
  children,
  sidebar,
}: DashboardLayoutProps) {
  return (
    <SidebarProvider>
      {sidebar}
      {children}
    </SidebarProvider>
  )
}
