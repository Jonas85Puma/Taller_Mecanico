import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Dashboard } from '@/pages/Dashboard'
import { OrdenesPage } from '@/pages/OrdenesPage'
import OrdenesCompletadasPage from '@/pages/OrdenesCompletadasPage'
import StaffPage from '@/pages/StaffPage'
import { CustomersPage } from '@/modules/customers/pages/CustomersPage'
import { AuthPage } from '@/pages/AuthPage'
import { ThemeProvider } from '@/contexts/ThemeContext'
import { AuthProvider } from '@/contexts/AuthContext'
import { useAuth } from '@/hooks/useAuth'
import { LoadingScreen } from '@/components/LoadingScreen'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { PlaceholderPage } from '@/pages/PlaceholderPage'
import { 
  Car, 
  Calendar, 
  Wrench, 
  Package, 
  Receipt, 
  BarChart3, 
  FileText, 
  Settings 
} from 'lucide-react'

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
        
        {/* Placeholder routes for future modules */}
        <Route 
          path="/vehiculos" 
          element={
            <ProtectedRoute>
              <PlaceholderPage title="Vehículos" description="Gestión del parque automotor" icon={Car} />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/citas" 
          element={
            <ProtectedRoute>
              <PlaceholderPage title="Citas" description="Agenda y programación de servicios" icon={Calendar} />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/servicios" 
          element={
            <ProtectedRoute>
              <PlaceholderPage title="Servicios" description="Catálogo de servicios y mantenimientos" icon={Wrench} />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/inventario" 
          element={
            <ProtectedRoute>
              <PlaceholderPage title="Inventario" description="Control de repuestos y suministros" icon={Package} />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/facturacion" 
          element={
            <ProtectedRoute>
              <PlaceholderPage title="Facturación" description="Gestión de pagos y comprobantes" icon={Receipt} />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/reportes" 
          element={
            <ProtectedRoute>
              <PlaceholderPage title="Reportes" description="Análisis y estadísticas de rendimiento" icon={BarChart3} />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/documentos" 
          element={
            <ProtectedRoute>
              <PlaceholderPage title="Documentos" description="Archivos y manuales del taller" icon={FileText} />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/configuracion" 
          element={
            <ProtectedRoute>
              <PlaceholderPage title="Configuración" description="Ajustes del sistema y perfil" icon={Settings} />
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
        </ThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}
