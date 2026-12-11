import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import LoginPage from './modules/auth/LoginPage'
import DashboardPage from './modules/dashboard/DashboardPage'
import InventoryPage from './modules/inventory/InventoryPage'
import ExpiryPage from './modules/expiry/ExpiryPage'
import OrdersPage from './modules/orders/OrdersPage'
import ReportsPage from './modules/reports/ReportsPage'
import UsersPage from './modules/users/UsersPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            element={
              <ProtectedRoute>
                <Layout>
                  <Outlet />
                </Layout>
              </ProtectedRoute>
            }
          >
            <Route
              index
              element={
                <ProtectedRoute permission="dashboard">
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="inventario"
              element={
                <ProtectedRoute permission="inventario">
                  <InventoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="vencimientos"
              element={
                <ProtectedRoute permission="vencimientos">
                  <ExpiryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="pedidos"
              element={
                <ProtectedRoute permission="pedidos">
                  <OrdersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="reportes"
              element={
                <ProtectedRoute permission="reportes">
                  <ReportsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="usuarios"
              element={
                <ProtectedRoute permission="usuarios">
                  <UsersPage />
                </ProtectedRoute>
              }
            />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
