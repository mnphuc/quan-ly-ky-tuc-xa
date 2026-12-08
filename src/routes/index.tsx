import { Navigate, Route, Routes } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout'
import LoginPage from '@/features/auth/LoginPage'
import RegisterPage from '@/features/auth/RegisterPage'
import BuildingsPage from '@/features/buildings/BuildingsPage'
import ContractsPage from '@/features/contracts/ContractsPage'
import MyContractPage from '@/features/contracts/MyContractPage'
import DashboardPage from '@/features/dashboard/DashboardPage'
import InvoicesPage from '@/features/invoices/InvoicesPage'
import MyInvoicesPage from '@/features/invoices/MyInvoicesPage'
import RoomsPage from '@/features/rooms/RoomsPage'
import StudentsPage from '@/features/students/StudentsPage'
import { STAFF_ROLES } from '@/lib/constants'
import { ProtectedRoute } from './ProtectedRoute'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route element={<ProtectedRoute roles={STAFF_ROLES} />}>
            <Route path="students" element={<StudentsPage />} />
            <Route path="buildings" element={<BuildingsPage />} />
            <Route path="rooms" element={<RoomsPage />} />
            <Route path="contracts" element={<ContractsPage />} />
            <Route path="invoices" element={<InvoicesPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['STUDENT']} />}>
            <Route path="my-contract" element={<MyContractPage />} />
            <Route path="my-invoices" element={<MyInvoicesPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
