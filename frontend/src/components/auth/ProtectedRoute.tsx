import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'


interface ProtectedRouteProps {
  children: React.ReactNode
  allowedRoles?: string[]
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { user, loading, perfil } = useAuth()
  const location = useLocation()

  // Mostrar loading mientras se verifica la autenticación
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Verificando autenticación...</p>
        </div>
      </div>
    )
  }

  // Si no hay usuario autenticado, redirigir al login
  if (!user) {
    return <Navigate to="/auth" state={{ from: location }} replace />
  }

  // Si se requieren roles específicos y el perfil no está cargado o no tiene el rol
  if (allowedRoles && (!perfil || !allowedRoles.includes(perfil.rol))) {
    // Redirigir a dashboard si no tiene permiso (o 403 si prefieres)
    return <Navigate to="/dashboard" replace />
  }

  // Si el usuario está autenticado, mostrar el contenido protegido
  return <>{children}</>
}

export default ProtectedRoute