import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout'
import { PageFallback } from '@/components/common/PageFallback'
import { ProtectedRoute } from './ProtectedRoute'

const UsersPage = lazy(() => import('@/features/users/UsersPage'))
const LoginPage = lazy(() => import('@/features/auth/LoginPage'))
const BuildingsPage = lazy(() => import('@/features/buildings/BuildingsPage'))
const ContractPrintPage = lazy(() => import('@/features/contracts/ContractPrintPage'))
const ContractsPage = lazy(() => import('@/features/contracts/ContractsPage'))
const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage'))
const InvoicesPage = lazy(() => import('@/features/invoices/InvoicesPage'))
const RoomsPage = lazy(() => import('@/features/rooms/RoomsPage'))
const StudentsPage = lazy(() => import('@/features/students/StudentsPage'))

const ApplicationsPage = lazy(() => import('@/features/ApplicationsPage'))

export function AppRoutes() {
  return (
    <Suspense fallback={<PageFallback fullScreen />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="contracts/:id/print" element={<ContractPrintPage />} />
          <Route element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="applications" element={<ApplicationsPage />} />
            <Route element={<ProtectedRoute adminOnly />}>
              <Route path="users" element={<UsersPage />} />
            </Route>
            <Route path="students" element={<StudentsPage />} />
            <Route path="buildings" element={<BuildingsPage />} />
            <Route path="rooms" element={<RoomsPage />} />
            <Route path="contracts" element={<ContractsPage />} />
            <Route path="invoices" element={<InvoicesPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
