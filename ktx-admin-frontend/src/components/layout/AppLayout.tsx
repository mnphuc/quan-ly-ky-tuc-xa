import { Suspense } from 'react'
import { Outlet } from 'react-router'
import { PageFallback } from '@/components/common/PageFallback'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { AppSidebar } from './AppSidebar'
import { Header } from './Header'

export function AppLayout() {
  return (
    <SidebarProvider>
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md bg-background px-4 py-2 text-sm font-medium shadow-md ring-2 ring-ring focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Bỏ qua đến nội dung chính
      </a>
      <AppSidebar />
      <SidebarInset>
        <Header />
        <div
          id="main-content"
          tabIndex={-1}
          className="flex-1 space-y-6 bg-muted/30 p-4 outline-none md:p-6"
        >
          <Suspense fallback={<PageFallback />}>
            <Outlet />
          </Suspense>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
