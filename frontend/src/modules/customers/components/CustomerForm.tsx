import React, { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '../../../components/ui/button'
import { Input } from '../../../components/ui/input'
import { Label } from '../../../components/ui/label'
import { Textarea } from '../../../components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card'
import { Loader2, Save, X } from 'lucide-react'
import type { Customer, CustomerFormData } from '../types/customer'
import { useCustomers } from '../hooks/useCustomers'

interface CustomerFormProps {
  customer?: Customer | null
  onSubmit: (data: CustomerFormData) => Promise<void>
  onCancel: () => void
  isLoading?: boolean
}

export const CustomerForm: React.FC<CustomerFormProps> = ({
  customer,
  onSubmit,
  onCancel,
  isLoading = false
}) => {
  const { checkDniExists } = useCustomers()
  
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setError,
    clearErrors
  } = useForm<CustomerFormData>({
    defaultValues: {
      nombre_completo: '',
      numero_documento: '',
      telefono: '',
      email: '',
      direccion: '',
      notas: ''
    }
  })

  // Reset form when customer changes
  useEffect(() => {
    if (customer) {
      reset({
        nombre_completo: customer.nombre_completo,
        numero_documento: customer.numero_documento,
        telefono: customer.telefono || '',
        email: customer.email || '',
        direccion: customer.direccion || '',
        notas: customer.notas || ''
      })
    } else {
      reset({
        nombre_completo: '',
        numero_documento: '',
        telefono: '',
        email: '',
        direccion: '',
        notas: ''
      })
    }
  }, [customer, reset])

  const validateDocumentId = async (documentId: string) => {
    if (!documentId) return true
    
    try {
      const exists = await checkDniExists(documentId, customer?.id)
      return !exists || 'Este número de documento ya está registrado'
    } catch {
      return 'Error al validar el documento'
    }
  }

  const onFormSubmit = async (data: CustomerFormData) => {
    try {
      clearErrors()
      
      // Validate document ID if provided
      if (data.numero_documento) {
        const documentValidation = await validateDocumentId(data.numero_documento)
        if (documentValidation !== true) {
          setError('numero_documento', { message: documentValidation })
          return
        }
      }
      
      await onSubmit(data)
    } catch (error) {
      console.error('Form submission error:', error)
    }
  }

  const isFormLoading = isLoading || isSubmitting

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="text-violet-800">
          {customer ? 'Editar Cliente' : 'Nuevo Cliente'}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
          {/* Nombre Completo */}
          <div className="space-y-2">
            <Label htmlFor="nombre_completo">Nombre Completo *</Label>
            <Input
              id="nombre_completo"
              {...register('nombre_completo', {
                required: 'El nombre completo es requerido',
                minLength: {
                  value: 2,
                  message: 'El nombre debe tener al menos 2 caracteres'
                }
              })}
              className={errors.nombre_completo ? 'border-red-500' : ''}
              disabled={isFormLoading}
            />
            {errors.nombre_completo && (
              <p className="text-sm text-red-500">{errors.nombre_completo.message}</p>
            )}
          </div>

          {/* DNI */}
          <div className="space-y-2">
            <Label htmlFor="numero_documento">Número de Documento (DNI) *</Label>
            <Input
              id="numero_documento"
              {...register('numero_documento', {
                required: 'El número de documento es requerido',
                pattern: {
                  value: /^[0-9]{8}$/,
                  message: 'El DNI debe tener 8 dígitos'
                }
              })}
              className={errors.numero_documento ? 'border-red-500' : ''}
              disabled={isFormLoading}
              placeholder="12345678"
              maxLength={8}
            />
            {errors.numero_documento && (
              <p className="text-sm text-red-500">{errors.numero_documento.message}</p>
            )}
          </div>

          {/* Teléfono */}
          <div className="space-y-2">
            <Label htmlFor="telefono">Teléfono</Label>
            <Input
              id="telefono"
              type="tel"
              {...register('telefono', {
                pattern: {
                  value: /^[+]?[0-9\s-()]+$/,
                  message: 'Formato de teléfono inválido'
                }
              })}
              className={errors.telefono ? 'border-red-500' : ''}
              disabled={isFormLoading}
              placeholder="Ej: 987654321"
            />
            {errors.telefono && (
              <p className="text-sm text-red-500">{errors.telefono.message}</p>
            )}
          </div>

          {/* Correo */}
          <div className="space-y-2">
            <Label htmlFor="email">Correo</Label>
            <Input
              id="email"
              type="email"
              {...register('email', {
                pattern: {
                  value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                  message: 'Formato de correo inválido'
                }
              })}
              className={errors.email ? 'border-red-500' : ''}
              disabled={isFormLoading}
              placeholder="ejemplo@correo.com"
            />
            {errors.email && (
              <p className="text-sm text-red-500">{errors.email.message}</p>
            )}
          </div>

          {/* Dirección */}
          <div className="space-y-2">
            <Label htmlFor="direccion">Dirección</Label>
            <Textarea
              id="direccion"
              {...register('direccion')}
              className={errors.direccion ? 'border-red-500' : ''}
              disabled={isFormLoading}
              placeholder="Dirección completa"
              rows={3}
            />
            {errors.direccion && (
              <p className="text-sm text-red-500">{errors.direccion.message}</p>
            )}
          </div>



          {/* Form Actions */}
          <div className="flex gap-3 pt-4">
            <Button
              type="submit"
              disabled={isFormLoading}
              className="bg-violet-600 hover:bg-violet-700 text-white"
            >
              {isFormLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {customer ? 'Actualizando...' : 'Creando...'}
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  {customer ? 'Actualizar' : 'Crear'} Cliente
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isFormLoading}
            >
              <X className="mr-2 h-4 w-4" />
              Cancelar
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}