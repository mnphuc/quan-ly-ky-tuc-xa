import { Navigate, Route, Routes } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout'
import LoginPage from '@/features/auth/LoginPage'
import RegisterPage from '@/features/auth/RegisterPage'
import MyContractPage from '@/features/contracts/MyContractPage'
import DashboardPage from '@/features/dashboard/DashboardPage'
import MyInvoicesPage from '@/features/invoices/MyInvoicesPage'
import { ProtectedRoute } from './ProtectedRoute'

import ApplicationsPage from '@/features/ApplicationsPage'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="applications" element={<ApplicationsPage />} />
          <Route path="my-contract" element={<MyContractPage />} />
          <Route path="my-invoices" element={<MyInvoicesPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
