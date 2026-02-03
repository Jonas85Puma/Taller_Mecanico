import React from 'react'
import { Button } from '../../../components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card'
import { Badge } from '../../../components/ui/badge'
import {
  User,
  IdCard,
  Phone,
  Mail,
  MapPin,
  Calendar,
  ArrowLeft
} from 'lucide-react'
import type { Customer } from '../types/customer'
import { getCustomerFullName } from '../types/customer'

interface CustomerDetailProps {
  customer: Customer
  onBack: () => void
}

export const CustomerDetail: React.FC<CustomerDetailProps> = ({
  customer,
  onBack
}) => {
  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'No disponible'
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const InfoItem: React.FC<{
    icon: React.ReactNode
    label: string
    value: string | null
    fallback?: string
  }> = ({ icon, label, value, fallback = 'No especificado' }) => (
    <div className="flex items-start gap-3 p-4 rounded-lg bg-gray-50 dark:bg-gray-800">
      <div className="text-violet-600 dark:text-violet-400 mt-1">
        {icon}
      </div>
      <div className="flex-1">
        <p className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-1">{label}</p>
        <p className="text-gray-900 dark:text-gray-100">
          {value || <span className="text-gray-400 dark:text-gray-500 italic">{fallback}</span>}
        </p>
      </div>
    </div>
  )

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={onBack}
            className="text-violet-600 hover:text-violet-800"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Volver
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{getCustomerFullName(customer)}</h1>
            <p className="text-gray-600">Detalles del Cliente</p>
          </div>
        </div>
      </div>

      {/* Customer Information */}
      <Card>
        <CardHeader>
          <CardTitle className="text-violet-800 flex items-center gap-2">
            <User className="h-5 w-5" />
            Información Personal
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InfoItem
              icon={<User className="h-5 w-5" />}
              label="Nombre Completo"
              value={getCustomerFullName(customer)}
            />
            <InfoItem
              icon={<IdCard className="h-5 w-5" />}
              label="Número de Documento"
              value={customer.numero_documento}
            />
            <InfoItem
              icon={<Phone className="h-5 w-5" />}
              label="Teléfono"
              value={customer.telefono}
            />
            <InfoItem
              icon={<Mail className="h-5 w-5" />}
              label="Correo"
              value={customer.email}
            />
          </div>
          
          {customer.direccion && (
            <div className="mt-4">
              <InfoItem
                icon={<MapPin className="h-5 w-5" />}
                label="Dirección"
                value={customer.direccion}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* System Information */}
      <Card>
        <CardHeader>
          <CardTitle className="text-violet-800 flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Información del Sistema
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InfoItem
              icon={<Calendar className="h-5 w-5" />}
              label="Fecha de Registro"
              value={formatDate(customer.created_at)}
            />
          </div>
          
          <div className="mt-4 flex items-center gap-2">
            <span className="text-sm font-medium text-gray-600">Estado:</span>
            <Badge variant="secondary" className="bg-green-100 text-green-800">
              Activo
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-violet-800">Acciones Rápidas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Button
              variant="outline"
              className="justify-start"
              disabled
            >
              <User className="h-4 w-4 mr-2" />
              Ver Vehículos
            </Button>
            <Button
              variant="outline"
              className="justify-start"
              disabled
            >
              <Calendar className="h-4 w-4 mr-2" />
              Ver Órdenes
            </Button>
            <Button
              variant="outline"
              className="justify-start"
              disabled
            >
              <Mail className="h-4 w-4 mr-2" />
              Enviar Email
            </Button>
            <Button
              variant="outline"
              className="justify-start"
              disabled
            >
              <Phone className="h-4 w-4 mr-2" />
              Llamar
            </Button>
          </div>
          <p className="text-sm text-gray-500 mt-4">
            * Estas funciones estarán disponibles en futuras versiones
          </p>
        </CardContent>
      </Card>
    </div>
  )
}