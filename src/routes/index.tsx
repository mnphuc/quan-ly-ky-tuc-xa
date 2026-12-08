import { Navigate, Route, Routes } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout'
import LoginPage from '@/features/auth/LoginPage'
import BuildingsPage from '@/features/buildings/BuildingsPage'
import ContractPrintPage from '@/features/contracts/ContractPrintPage'
import ContractsPage from '@/features/contracts/ContractsPage'
import DashboardPage from '@/features/dashboard/DashboardPage'
import InvoicesPage from '@/features/invoices/InvoicesPage'
import RoomsPage from '@/features/rooms/RoomsPage'
import StudentsPage from '@/features/students/StudentsPage'
import { ProtectedRoute } from './ProtectedRoute'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="contracts/:id/print" element={<ContractPrintPage />} />
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="students" element={<StudentsPage />} />
          <Route path="buildings" element={<BuildingsPage />} />
          <Route path="rooms" element={<RoomsPage />} />
          <Route path="contracts" element={<ContractsPage />} />
          <Route path="invoices" element={<InvoicesPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
