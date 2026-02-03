import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog'
import { Button } from '../../../components/ui/button'
import { Input } from '../../../components/ui/input'
import { Label } from '../../../components/ui/label'
import { Textarea } from '../../../components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card'
import { Alert, AlertDescription } from '../../../components/ui/alert'
import { UserPlus, Save, X, AlertCircle, CheckCircle } from 'lucide-react'
import type { ReniecResponse } from '@/services/reniecService'
import type { CustomerFormData, Customer } from '../types/customer'

interface PrefilledRegistrationModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: (customer: Customer) => void
  reniecData: ReniecResponse
  createCustomer: (data: CustomerFormData) => Promise<Customer>
  loading?: boolean
}

export const PrefilledRegistrationModal: React.FC<PrefilledRegistrationModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  reniecData,
  createCustomer,
  loading = false
}) => {
  const [formData, setFormData] = useState<CustomerFormData>({
    numero_documento: reniecData?.data?.dni || '',
    nombre_completo: reniecData?.data?.nombre_completo || 
                     `${reniecData?.data?.nombres || ''} ${reniecData?.data?.apellido_paterno || ''} ${reniecData?.data?.apellido_materno || ''}`.trim(),
    telefono: '',
    email: '',
    direccion: reniecData?.data?.direccion || ''
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState('')

  // Prellenar formulario con datos de RENIEC
  useEffect(() => {
    if (reniecData?.data && isOpen) {
      setFormData({
        numero_documento: reniecData.data.dni || '',
        nombre_completo: reniecData.data.nombre_completo || 
                         `${reniecData.data.nombres || ''} ${reniecData.data.apellido_paterno || ''} ${reniecData.data.apellido_materno || ''}`.trim(),
        telefono: '',
        email: '',
        direccion: reniecData.data.direccion || ''
      })
      setErrors({})
      setSubmitError('')
    }
  }, [reniecData, isOpen])

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    // Validaciones requeridas
    if (!formData.nombre_completo.trim()) {
      newErrors.nombre_completo = 'El nombre completo es requerido'
    }
    if (!formData.numero_documento.trim()) {
      newErrors.numero_documento = 'El número de documento es requerido'
    } else if (!/^\d{8}$/.test(formData.numero_documento)) {
      newErrors.numero_documento = 'El DNI debe tener 8 dígitos'
    }

    if (!formData.telefono?.trim()) {
      newErrors.telefono = 'El teléfono es requerido'
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'El correo no tiene un formato válido'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleInputChange = (field: keyof CustomerFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    // Limpiar error del campo al escribir
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }))
    }
    if (submitError) {
      setSubmitError('')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }

    try {
      const newCustomer = await createCustomer(formData)
      onSuccess(newCustomer)
    } catch (error) {
      console.error('Error al registrar cliente:', error)
      setSubmitError('Error al registrar el cliente. Inténtalo nuevamente.')
    }
  }

  const handleClose = () => {
    if (!loading) {
      onClose()
    }
  }

  if (!reniecData?.data) return null

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-violet-800">
            <UserPlus className="h-5 w-5" />
            Registro de Nuevo Cliente
          </DialogTitle>
          <DialogDescription>
            Completa la información adicional para registrar al cliente en tu base de datos.
            Los datos de RENIEC ya están prellenados.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Datos de RENIEC (prellenados y bloqueados) */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm text-green-700 flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                Datos Verificados por RENIEC
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="numero_documento">DNI *</Label>
                  <Input
                    id="numero_documento"
                    value={formData.numero_documento}
                    disabled
                    className="bg-green-50 border-green-200"
                  />
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="nombre_completo">Nombre Completo *</Label>
                  <Input
                    id="nombre_completo"
                    value={formData.nombre_completo}
                    onChange={(e) => handleInputChange('nombre_completo', e.target.value)}
                    className={`bg-green-50 border-green-200 ${errors.nombre_completo ? 'border-red-500' : ''}`}
                    disabled={loading}
                  />
                  {errors.nombre_completo && (
                    <p className="text-red-500 text-sm mt-1">{errors.nombre_completo}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Información Adicional */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm text-violet-700">Información Adicional</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="telefono">Teléfono *</Label>
                  <Input
                    id="telefono"
                    value={formData.telefono}
                    onChange={(e) => handleInputChange('telefono', e.target.value)}
                    className={errors.telefono ? 'border-red-500' : ''}
                    placeholder="999 999 999"
                    disabled={loading}
                  />
                  {errors.telefono && (
                    <p className="text-red-500 text-sm mt-1">{errors.telefono}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="email">Correo</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="ejemplo@correo.com"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className={errors.email ? 'border-red-500' : ''}
                    disabled={loading}
                  />
                  {errors.email && (
                    <p className="text-red-500 text-sm mt-1">{errors.email}</p>
                  )}
                </div>

              </div>
              <div>
                <Label htmlFor="direccion">Dirección</Label>
                <Textarea
                  id="direccion"
                  placeholder="Av. Principal 123, Distrito, Provincia"
                  value={formData.direccion}
                  onChange={(e) => handleInputChange('direccion', e.target.value)}
                  rows={3}
                  disabled={loading}
                />
              </div>
            </CardContent>
          </Card>

          {/* Error de envío */}
          {submitError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{submitError}</AlertDescription>
            </Alert>
          )}

          {/* Información */}
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 dark:border-0">
            <p className="text-sm text-blue-700">
              <strong>Nota:</strong> Los campos marcados con * son obligatorios. 
              Los datos de RENIEC no se pueden modificar.
            </p>
          </div>
        </form>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={loading}
            className="flex items-center gap-2"
          >
            <X className="h-4 w-4" />
            Cancelar
          </Button>
          <Button
            type="submit"
            onClick={handleSubmit}
            disabled={loading}
            className="bg-violet-600 hover:bg-violet-700 text-white flex items-center gap-2"
          >
            {loading ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Guardando...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Guardar Cliente
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}