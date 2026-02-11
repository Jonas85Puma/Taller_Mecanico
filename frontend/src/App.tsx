import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Dashboard } from '@/pages/Dashboard'
import { OrdenesPage } from '@/pages/OrdenesPage'
import OrdenesCompletadasPage from '@/pages/OrdenesCompletadasPage'
import { VehiculosPage } from '@/pages/VehiculosPage'
import { InventarioPage } from '@/pages/InventarioPage'
import { ServiciosPage } from '@/pages/ServiciosPage'
import StaffPage from '@/pages/StaffPage'
import { CustomersPage } from '@/modules/customers/pages/CustomersPage'
import { AuthPage } from '@/pages/AuthPage'
import { FacturacionPage } from '@/pages/FacturacionPage'
import { ReportesPage } from '@/pages/ReportesPage'
import { DocumentosPage } from '@/pages/DocumentosPage'
import { ConfiguracionPage } from '@/pages/ConfiguracionPage'
import OrganizacionesPage from '@/pages/OrganizacionesPage'
import { ResetPasswordPage } from '@/pages/ResetPasswordPage'
import { ThemeProvider } from '@/contexts/ThemeContext'
import { AuthProvider } from '@/contexts/AuthContext'
import { useAuth } from '@/hooks/useAuth'
import { LoadingScreen } from '@/components/LoadingScreen'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { Toaster } from '@/components/ui/toaster'

// Create a client for React Query
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      retry: 1,
    },
  },
})

// Componente interno que maneja las rutas con autenticación
const AppRoutes = () => {
  const { loading, user } = useAuth()

  if (loading) {
    return <LoadingScreen message="Iniciando aplicación..." />
  }

  return (
    <Router>
      <Routes>
        {/* Ruta de autenticación */}
        <Route
          path="/auth"
          element={user ? <Navigate to="/dashboard" replace /> : <AuthPage />}
        />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Rutas protegidas */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/clientes"
          element={
            <ProtectedRoute>
              <CustomersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ordenes"
          element={
            <ProtectedRoute>
              <OrdenesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ordenes-completadas"
          element={
            <ProtectedRoute>
              <OrdenesCompletadasPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/personal"
          element={
            <ProtectedRoute>
              <StaffPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/vehiculos"
          element={
            <ProtectedRoute>
              <VehiculosPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/servicios"
          element={
            <ProtectedRoute>
              <ServiciosPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/inventario"
          element={
            <ProtectedRoute>
              <InventarioPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/facturacion"
          element={
            <ProtectedRoute>
              <FacturacionPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reportes"
          element={
            <ProtectedRoute>
              <ReportesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/documentos"
          element={
            <ProtectedRoute>
              <DocumentosPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/configuracion"
          element={
            <ProtectedRoute>
              <ConfiguracionPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/organizaciones"
          element={
            <ProtectedRoute allowedRoles={['super_admin']}>
              <OrganizacionesPage />
            </ProtectedRoute>
          }
        />

        {/* Catch all route */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  )
}

export const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ThemeProvider>
          <AppRoutes />
          <Toaster />
        </ThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}
