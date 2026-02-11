import React, { useState, useEffect, useCallback } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { Textarea } from '../ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card'
import { Separator } from '../ui/separator'
import { Switch } from '../ui/switch'
import {
  User,
  Car,
  FileText,
  Calculator,
  Save,
  Plus,
  Trash2,
  Package,
  Check,
  ChevronsUpDown,
  Edit3,
  Lock
} from 'lucide-react'
import { Popover, PopoverTrigger, PopoverContent } from '../ui/popover';
import { Command, CommandInput, CommandEmpty, CommandGroup, CommandItem, CommandList } from '../ui/command';
import { cn } from '../../lib/utils';
import { type OrdenTrabajoConCliente, ordenesTrabajoService } from '../../services/ordenesTrabajoService';
import { RepuestosService } from '../../services/repuestosService';
import { ServiciosService } from '../../services/serviciosService';
import type { Repuesto, Servicio } from '../../types/database';
import { validateEmail, validateNumber, validatePlate, validateYear, validateRequiredText, getValidationMessage, sanitizeInput, validateNoXSS } from '../../utils/validations';
import { toast } from 'sonner'

import { PaymentModal } from './PaymentModal'
import { useAuth } from '../../hooks/useAuth'
import { type MetodoPago } from '../../types/database'

interface CompleteOrderModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  orden: OrdenTrabajoConCliente | null
  onSuccess?: () => void
}

interface RepuestoItem {
  id: string
  repuesto_id?: string
  nombre: string
  cantidad: number
  precio_unitario: number
  precio_total: number
}

interface ServicioItem {
  id: string
  descripcion: string
}

interface CompleteOrderData {
  // Datos del cliente
  nombre_completo: string
  numero_documento: string
  telefono: string
  direccion: string
  email: string

  // Datos del vehículo
  placa: string
  marca: string
  modelo: string
  anio: string  // Cambiado de 'año' a 'anio' para coincidir con la función SQL
  color: string
  vin: string
  kilometraje: string

  // Diagnóstico y servicios
  diagnostico: string
  servicios_realizados: string

  // Fechas
  fecha_estimada_finalizacion: string

  // Items de trabajo
  repuestos: RepuestoItem[]
  servicios: ServicioItem[]

  // Costos
  costo_mano_obra: number
  descuento: number
  costo_total: number
}

export const CompleteOrderModal: React.FC<CompleteOrderModalProps> = ({
  open,
  onOpenChange,
  orden,
  onSuccess
}) => {
  const { user } = useAuth()

  const [formData, setFormData] = useState<CompleteOrderData>({
    nombre_completo: '',
    numero_documento: '',
    telefono: '',
    direccion: '',
    email: '',
    placa: '',
    marca: '',
    modelo: '',
    anio: '',
    color: '',
    vin: '',
    kilometraje: '',
    diagnostico: '',
    servicios_realizados: '',
    fecha_estimada_finalizacion: '',
    repuestos: [],
    servicios: [],
    costo_mano_obra: 0,
    descuento: 0,
    costo_total: 0
  })

  // Catalogos
  const [availableRepuestos, setAvailableRepuestos] = useState<Repuesto[]>([])
  const [availableServicios, setAvailableServicios] = useState<Servicio[]>([])
  // Estado para los comboboxes de cada fila es complejo, mejor usar un componente o un estado temporal si fuera uno solo.
  // Al ser filas dinámicas, usaremos un Popover controlado por ID de fila o un componente wrapper.
  // Simplificación: Un estado para abrir/cerrar "nuevo repuesto" no aplica aqui porque son filas editables.
  // Reemplazaremos el INPUT de "Nombre" por un Combobox. Necesitamos gestionar el estado 'open' de cada combobox.
  const [openComboboxRepuesto, setOpenComboboxRepuesto] = useState<string | null>(null) // ID del row abierto
  const [openComboboxServicio, setOpenComboboxServicio] = useState<string | null>(null) // ID del row abierto

  // Estado para rastrear los datos originales y detectar cambios
  const [originalData, setOriginalData] = useState<CompleteOrderData | null>(null)

  // Estados para controlar la edición
  const [editarCliente, setEditarCliente] = useState(false)
  const [editarVehiculo, setEditarVehiculo] = useState(false)

  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<{ [key: string]: string }>({})
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [orderDataForPayment, setOrderDataForPayment] = useState<CompleteOrderData | null>(null)

  // Cargar datos existentes cuando se abre el modal
  useEffect(() => {
    if (open) {
      // Cargar catálogos
      const loadCatalogs = async () => {
        try {
          const [repuestos, servicios] = await Promise.all([
            RepuestosService.getAll(),
            ServiciosService.getAll()
          ])
          setAvailableRepuestos(repuestos || [])
          setAvailableServicios(servicios || [])
        } catch (e) {
          console.error("Error cargando catálogos", e)
        }
      }
      loadCatalogs()

      if (orden) {
        const cliente = orden.clientes
        const vehiculo = orden.vehiculos

        // Lógica para datos del vehículo: verificar si la placa ya existe con datos completos
        const vehiculoExiste = vehiculo && vehiculo.marca && vehiculo.modelo && vehiculo.anio

        const initialData = {
          // Datos del cliente
          nombre_completo: cliente?.nombre_completo || '',
          numero_documento: cliente?.numero_documento || '',

          // Datos editables del cliente
          telefono: cliente?.telefono || '',
          direccion: cliente?.direccion || '',
          email: cliente?.email || '',

          // Datos del vehículo
          placa: vehiculo?.placa || '',
          marca: vehiculoExiste ? (vehiculo?.marca || '') : '',
          modelo: vehiculoExiste ? (vehiculo?.modelo || '') : '',
          anio: vehiculoExiste ? (vehiculo?.anio?.toString() || '') : '',
          color: vehiculoExiste ? (vehiculo?.color || '') : '',
          vin: vehiculoExiste ? (vehiculo?.vin || '') : '',
          kilometraje: orden.kilometraje_ingreso?.toString() || vehiculo?.kilometraje_actual?.toString() || '',

          // Datos de la orden
          diagnostico: orden.diagnostico_tecnico || '',
          servicios_realizados: '',
          fecha_estimada_finalizacion: orden.fecha_prometida ? new Date(orden.fecha_prometida).toISOString().split('T')[0] : '',
          repuestos: [],
          servicios: [],
          costo_mano_obra: 0,
          descuento: 0,
          costo_total: 0
        }

        setFormData(initialData)
        setOriginalData(initialData) // Guardar datos originales para comparación
        // Reset any previous errors
        setErrors({})
      }
    }
  }, [open, orden])

  const handleInputChange = (field: keyof CompleteOrderData, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))

    // Validar en tiempo real
    const newErrors = { ...errors }

    switch (field) {
      case 'email':
        if (!validateEmail(value as string)) {
          newErrors[field] = getValidationMessage('email', 'correo')
        } else {
          delete newErrors[field]
        }
        break
      case 'placa':
        if (!validatePlate(value as string)) {
          newErrors[field] = getValidationMessage('placa', 'plate')
        } else {
          delete newErrors[field]
        }
        break
      case 'anio':
        if (!validateYear(value as string)) {
          newErrors[field] = getValidationMessage('año', 'year')
        } else {
          delete newErrors[field]
        }
        break
      case 'descuento':
      case 'costo_mano_obra':
        if (value && !validateNumber(value.toString())) {
          newErrors[field] = getValidationMessage(field, 'number')
        } else {
          delete newErrors[field]
        }
        break
      case 'diagnostico':
      case 'servicios_realizados':
        if (!validateRequiredText(value as string, 10)) {
          newErrors[field] = getValidationMessage(field, 'required')
        } else {
          delete newErrors[field]
        }
        break
      default:
        delete newErrors[field]
    }

    setErrors(newErrors)
  }

  // Función para calcular automáticamente el costo total
  const calcularCostoTotal = useCallback(() => {
    const totalRepuestos = formData.repuestos.reduce((sum, item) => sum + item.precio_total, 0)
    const costoTotal = totalRepuestos + formData.costo_mano_obra - formData.descuento
    return Math.max(0, costoTotal)
  }, [formData.repuestos, formData.costo_mano_obra, formData.descuento])

  // Efecto para actualizar automáticamente el costo total
  useEffect(() => {
    const nuevoTotal = calcularCostoTotal()
    if (nuevoTotal !== formData.costo_total) {
      setFormData(prev => ({
        ...prev,
        costo_total: nuevoTotal
      }))
    }
  }, [calcularCostoTotal, formData.costo_total])

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {}

    // Validar que al menos uno de los campos de diagnóstico esté completo
    // Para servicios simples como cambio de aceite, solo necesitamos una descripción breve
    const tieneDiagnostico = formData.diagnostico && formData.diagnostico.trim().length >= 3
    const tieneServicios = formData.servicios_realizados && formData.servicios_realizados.trim().length >= 3

    if (!tieneDiagnostico && !tieneServicios) {
      newErrors.diagnostico = 'Ingrese al menos el diagnóstico o los servicios realizados (mínimo 3 caracteres)'
    }

    // Validar correo solo si está presente
    if (formData.email && !validateEmail(formData.email)) {
      newErrors.email = getValidationMessage('email', 'correo')
    }

    // Validar placa solo si está presente
    if (formData.placa && !validatePlate(formData.placa)) {
      newErrors.placa = getValidationMessage('placa', 'plate')
    }

    // Validar año solo si está presente
    if (formData.anio && !validateYear(formData.anio)) {
      newErrors.anio = getValidationMessage('anio', 'year')
    }

    // Validar costo total (permitir 0 para garantías/servicios gratuitos)
    if (formData.costo_total < 0) {
      newErrors.costo_total = 'El costo total no puede ser negativo'
    }

    if (formData.descuento < 0) {
      newErrors.descuento = 'El descuento no puede ser negativo'
    }

    if (formData.descuento > formData.costo_total && formData.costo_total > 0) {
      newErrors.descuento = 'El descuento no puede ser mayor al costo total'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Funciones para manejar repuestos
  const addRepuesto = () => {
    const newRepuesto: RepuestoItem = {
      id: Date.now().toString(),
      nombre: '',
      cantidad: 0,
      precio_unitario: 0,
      precio_total: 0
    }
    setFormData(prev => ({
      ...prev,
      repuestos: [...prev.repuestos, newRepuesto]
    }))
  }

  const updateRepuesto = (id: string, field: keyof RepuestoItem, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      repuestos: prev.repuestos.map(item => {
        if (item.id === id) {
          let processedValue = value

          // Para campos numéricos, manejar valores vacíos correctamente
          if (field === 'cantidad') {
            processedValue = value === '' ? 0 : (parseInt(value as string) || 0)
            // Si el valor es 0, establecer mínimo de 1 para el cálculo
            if (processedValue === 0 && value !== '') processedValue = 1
          } else if (field === 'precio_unitario') {
            processedValue = value === '' ? 0 : (parseFloat(value as string) || 0)
          }

          const updated = { ...item, [field]: processedValue }
          if (field === 'cantidad' || field === 'precio_unitario') {
            // Solo calcular precio total si la cantidad es mayor a 0
            updated.precio_total = updated.cantidad > 0 ? updated.cantidad * updated.precio_unitario : 0
          }
          return updated
        }
        return item
      })
    }))
  }

  const removeRepuesto = (id: string) => {
    setFormData(prev => ({
      ...prev,
      repuestos: prev.repuestos.filter(item => item.id !== id)
    }))
  }

  // Funciones para manejar servicios
  const addServicio = () => {
    const newServicio: ServicioItem = {
      id: Date.now().toString(),
      descripcion: ''
    }
    setFormData(prev => ({
      ...prev,
      servicios: [...prev.servicios, newServicio]
    }))
  }

  const updateServicio = (id: string, field: keyof ServicioItem, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      servicios: prev.servicios.map(item => {
        if (item.id === id) {
          return { ...item, [field]: value }
        }
        return item
      })
    }))
  }

  const removeServicio = (id: string) => {
    setFormData(prev => ({
      ...prev,
      servicios: prev.servicios.filter(item => item.id !== id)
    }))
  }

  const handleSave = async () => {
    if (!orden) return

    // Re-validar todo antes de guardar
    if (!validateForm()) return

    // Validar XSS en campos de texto libre
    if (!validateNoXSS(formData.diagnostico) || !validateNoXSS(formData.servicios_realizados)) {
      toast.error('El diagnóstico o servicios contienen caracteres no permitidos')
      return
    }

    // Sanitizar datos
    const sanitizedDiagnostico = sanitizeInput(formData.diagnostico)
    const sanitizedServicios = sanitizeInput(formData.servicios_realizados)

    // Detectar qué campos han cambiado comparando con los datos originales
    const camposModificados: Partial<CompleteOrderData> = {}

    if (originalData) {
      // Comparar campos del cliente
      if (formData.telefono !== originalData.telefono) camposModificados.telefono = sanitizeInput(formData.telefono)
      if (formData.email !== originalData.email) camposModificados.email = formData.email // Email ya validado en validateForm
      if (formData.direccion !== originalData.direccion) camposModificados.direccion = sanitizeInput(formData.direccion)

      // Comparar campos del vehículo
      if (formData.placa !== originalData.placa) {
        const sanitizedPlaca = sanitizeInput(formData.placa).toUpperCase()
        if (!validatePlate(sanitizedPlaca)) {
          toast.error('La placa no tiene un formato válido')
          return
        }
        camposModificados.placa = sanitizedPlaca
      }
      if (formData.marca !== originalData.marca) camposModificados.marca = sanitizeInput(formData.marca)
      if (formData.modelo !== originalData.modelo) camposModificados.modelo = sanitizeInput(formData.modelo)
      if (formData.anio !== originalData.anio) camposModificados.anio = formData.anio // Año ya validado
      if (formData.color !== originalData.color) camposModificados.color = sanitizeInput(formData.color)
      if (formData.vin !== originalData.vin) camposModificados.vin = sanitizeInput(formData.vin).toUpperCase()
    }

    // Preparar los datos completos para el pago
    const datosFinales: CompleteOrderData = {
      // Campos requeridos del cliente
      nombre_completo: formData.nombre_completo,
      numero_documento: formData.numero_documento,
      telefono: sanitizeInput(formData.telefono),
      direccion: sanitizeInput(formData.direccion),
      email: formData.email,
      // Campos requeridos del vehículo
      placa: sanitizeInput(formData.placa).toUpperCase(),
      marca: sanitizeInput(formData.marca),
      modelo: sanitizeInput(formData.modelo),
      anio: formData.anio,
      color: sanitizeInput(formData.color),
      vin: sanitizeInput(formData.vin).toUpperCase(),
      kilometraje: formData.kilometraje, // validateForm should handle this if required? added check below
      // Campos de la orden
      diagnostico: sanitizedDiagnostico,
      servicios_realizados: sanitizedServicios,
      fecha_estimada_finalizacion: formData.fecha_estimada_finalizacion,
      repuestos: formData.repuestos,
      servicios: formData.servicios.map(s => ({ ...s, descripcion: sanitizeInput(s.descripcion) })),
      costo_mano_obra: formData.costo_mano_obra,
      descuento: formData.descuento,
      costo_total: formData.costo_total
    }

    // Guardar los datos para el modal de pago y abrirlo
    setOrderDataForPayment(datosFinales)
    setShowPaymentModal(true)
  }

  const handlePaymentComplete = async (paymentMethod: MetodoPago) => {
    if (!orden || !orderDataForPayment) return

    setLoading(true)

    try {
      const datosCompletos = {
        ...orderDataForPayment,
        metodo_pago: paymentMethod,
        fecha_pago: new Date().toISOString(),
        estado: 'entregado',
        mecanico_id: user?.id || null
      }

      console.log('🔄 CompleteOrderModal - Enviando datos completos al backend:', datosCompletos)
      console.log('🔄 CompleteOrderModal - ID de la orden:', orden.id)
      console.log('🔄 CompleteOrderModal - Usuario logueado (mecánico):', user?.id)

      // Completar la orden con el método de pago
      await ordenesTrabajoService.completarOrden(orden.id, datosCompletos)

      console.log('✅ CompleteOrderModal - Orden completada exitosamente')
      toast.success('Orden completada exitosamente')
      setShowPaymentModal(false)
      onSuccess?.()
      onOpenChange(false)
    } catch (error) {
      console.error('💥 CompleteOrderModal - Error al completar orden:', error)
      const errorMessage = error instanceof Error ? error.message : 'Error al completar la orden'
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    if (!loading) {
      onOpenChange(false)
    }
  }

  if (!orden) return null

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" zIndex="nested">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-violet-800">
            Completar Orden de Trabajo #{orden.numero_orden}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">


          {/* Datos del Cliente */}
          <Card>
            <CardHeader>
              <CardTitle className="text-violet-800 flex items-center gap-2 justify-between">
                <div className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Datos del Cliente
                </div>
                <div className="flex items-center gap-2">
                  <Label htmlFor="editar-cliente" className="text-sm font-normal">
                    {editarCliente ? (
                      <span className="flex items-center gap-1 text-green-600">
                        <Edit3 className="h-4 w-4" />
                        Edición habilitada
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-gray-500">
                        <Lock className="h-4 w-4" />
                        Solo lectura
                      </span>
                    )}
                  </Label>
                  <Switch
                    id="editar-cliente"
                    checked={editarCliente}
                    onCheckedChange={setEditarCliente}
                  />
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Datos de RENIEC - Solo lectura */}
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-700">
                <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-3">Datos de Cliente (Solo lectura)</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-blue-800 dark:text-blue-200">Nombre Completo</Label>
                    <Input
                      value={formData.nombre_completo}
                      disabled
                      className="bg-blue-100 dark:bg-blue-800/30 text-blue-900 dark:text-blue-100 cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <Label className="text-blue-800 dark:text-blue-200">Documento</Label>
                    <Input
                      value={formData.numero_documento}
                      disabled
                      className="bg-blue-100 dark:bg-blue-800/30 text-blue-900 dark:text-blue-100 cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>

              {/* Campos editables del cliente */}
              <div className="space-y-4">
                <h4 className="font-medium text-gray-900 dark:text-gray-100">Datos Editables</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="telefono">Teléfono</Label>
                    <Input
                      id="telefono"
                      value={formData.telefono}
                      onChange={(e) => handleInputChange('telefono', e.target.value)}
                      placeholder="Número de teléfono"
                      disabled={!editarCliente}
                      className={`${!editarCliente ? 'bg-gray-100 dark:bg-neutral-800 cursor-not-allowed' : ''}`}
                    />
                  </div>

                  <div>
                    <Label htmlFor="email">Correo</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      placeholder="correo@ejemplo.com"
                      disabled={!editarCliente}
                      className={`${errors.email ? 'border-red-500' : ''} ${!editarCliente ? 'bg-gray-100 dark:bg-neutral-800 cursor-not-allowed' : ''}`}
                    />
                    {errors.email && (
                      <p className="text-sm text-red-500 mt-1">{errors.email}</p>
                    )}
                  </div>
                </div>

                <div>
                  <Label htmlFor="direccion">Dirección</Label>
                  <Input
                    id="direccion"
                    value={formData.direccion}
                    onChange={(e) => handleInputChange('direccion', e.target.value)}
                    placeholder="Dirección completa"
                    disabled={!editarCliente}
                    className={`${!editarCliente ? 'bg-gray-100 dark:bg-neutral-800 cursor-not-allowed' : ''}`}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Datos del Vehículo */}
          <Card>
            <CardHeader>
              <CardTitle className="text-violet-800 flex items-center gap-2 justify-between">
                <div className="flex items-center gap-2">
                  <Car className="h-5 w-5" />
                  Datos del Vehículo
                </div>
                <div className="flex items-center gap-2">
                  <Label htmlFor="editar-vehiculo" className="text-sm font-normal">
                    {editarVehiculo ? (
                      <span className="flex items-center gap-1 text-green-600">
                        <Edit3 className="h-4 w-4" />
                        Edición habilitada
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-gray-500">
                        <Lock className="h-4 w-4" />
                        Solo lectura
                      </span>
                    )}
                  </Label>
                  <Switch
                    id="editar-vehiculo"
                    checked={editarVehiculo}
                    onCheckedChange={setEditarVehiculo}
                  />
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="placa">Placa</Label>
                  <Input
                    id="placa"
                    value={formData.placa}
                    onChange={(e) => handleInputChange('placa', e.target.value.toUpperCase())}
                    placeholder="ABC-123"
                    disabled={!editarVehiculo}
                    className={`${errors.placa ? 'border-red-500' : ''} ${!editarVehiculo ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                  />
                  {errors.placa && (
                    <p className="text-sm text-red-500 mt-1">{errors.placa}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="marca">Marca</Label>
                  <Input
                    id="marca"
                    value={formData.marca}
                    onChange={(e) => handleInputChange('marca', e.target.value)}
                    placeholder="Toyota, Honda, etc."
                    disabled={!editarVehiculo}
                    className={`${!editarVehiculo ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                  />
                </div>
                <div>
                  <Label htmlFor="modelo">Modelo</Label>
                  <Input
                    id="modelo"
                    value={formData.modelo}
                    onChange={(e) => handleInputChange('modelo', e.target.value)}
                    placeholder="Corolla, Civic, etc."
                    disabled={!editarVehiculo}
                    className={`${!editarVehiculo ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                  />
                </div>
                <div>
                  <Label htmlFor="anio">Año</Label>
                  <Input
                    id="anio"
                    type="number"
                    min="1900"
                    max="2030"
                    value={formData.anio}
                    onChange={(e) => handleInputChange('anio', e.target.value)}
                    placeholder="2020"
                    disabled={!editarVehiculo}
                    className={`${errors.anio ? 'border-red-500' : ''} ${!editarVehiculo ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                  />
                  {errors.anio && (
                    <p className="text-sm text-red-500 mt-1">{errors.anio}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="color">Color</Label>
                  <Input
                    id="color"
                    value={formData.color}
                    onChange={(e) => handleInputChange('color', e.target.value)}
                    placeholder="Blanco, Negro, etc."
                    disabled={!editarVehiculo}
                    className={`${!editarVehiculo ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                  />
                </div>
                <div>
                  <Label htmlFor="vin">VIN (Número de Identificación)</Label>
                  <Input
                    id="vin"
                    value={formData.vin}
                    onChange={(e) => handleInputChange('vin', e.target.value.toUpperCase())}
                    placeholder="17 caracteres alfanuméricos"
                    maxLength={17}
                    disabled={!editarVehiculo}
                    className={`${!editarVehiculo ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                  />
                </div>
                <div>
                  <Label htmlFor="kilometraje">Kilometraje</Label>
                  <Input
                    id="kilometraje"
                    type="number"
                    value={formData.kilometraje}
                    onChange={(e) => handleInputChange('kilometraje', e.target.value)}
                    placeholder="Ej: 50000"
                    disabled={!editarVehiculo}
                    min="0"
                    className={`${!editarVehiculo ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Diagnóstico y Servicios */}
          <Card>
            <CardHeader>
              <CardTitle className="text-violet-800 flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Diagnóstico y Servicios
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="diagnostico">Diagnóstico Técnico *</Label>
                <Textarea
                  id="diagnostico"
                  value={formData.diagnostico}
                  onChange={(e) => handleInputChange('diagnostico', e.target.value)}
                  placeholder="Describa el diagnóstico técnico del problema..."
                  rows={3}
                  className={errors.diagnostico ? 'border-red-500' : ''}
                />
                {errors.diagnostico && (
                  <p className="text-sm text-red-500 mt-1">{errors.diagnostico}</p>
                )}
              </div>
              <div>
                <Label htmlFor="servicios_realizados">Servicios Realizados *</Label>
                <Textarea
                  id="servicios_realizados"
                  value={formData.servicios_realizados}
                  onChange={(e) => handleInputChange('servicios_realizados', e.target.value)}
                  placeholder="Describa los servicios y reparaciones realizadas..."
                  rows={3}
                  className={errors.servicios_realizados ? 'border-red-500' : ''}
                />
                {errors.servicios_realizados && (
                  <p className="text-sm text-red-500 mt-1">{errors.servicios_realizados}</p>
                )}
              </div>
              <div>
                <Label htmlFor="fecha_estimada_finalizacion">
                  Fecha Estimada de Finalización
                  <span className="text-sm text-gray-500 ml-2">
                    (Opcional si se completa hoy)
                  </span>
                </Label>
                <Input
                  id="fecha_estimada_finalizacion"
                  type="date"
                  value={formData.fecha_estimada_finalizacion}
                  onChange={(e) => handleInputChange('fecha_estimada_finalizacion', e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  placeholder="Dejar vacío si se completa hoy"
                />
                <p className="text-xs text-gray-600 mt-1">
                  Si el trabajo se completa hoy, no es necesario especificar una fecha estimada.
                  Solo complete este campo si el trabajo se finalizará en una fecha futura.
                </p>
              </div>

            </CardContent>
          </Card>

          {/* Repuestos y Servicios */}
          <Card>
            <CardHeader>
              <CardTitle className="text-violet-800 flex items-center gap-2">
                <Package className="h-5 w-5" />
                Repuestos y Servicios
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Repuestos */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-medium text-gray-700">Repuestos Utilizados</h4>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addRepuesto}
                    className="flex items-center gap-1"
                  >
                    <Plus className="h-4 w-4" />
                    Agregar Repuesto
                  </Button>
                </div>

                {formData.repuestos.length === 0 ? (
                  <p className="text-gray-500 text-sm italic">No hay repuestos agregados</p>
                ) : (
                  <div className="space-y-3">
                    {formData.repuestos.map((repuesto) => (
                      <div key={repuesto.id} className="grid grid-cols-1 md:grid-cols-5 gap-3 p-3 border rounded-lg">
                        <div className="md:col-span-2">
                          <Label>Nombre del Repuesto</Label>
                          <Popover
                            open={openComboboxRepuesto === repuesto.id}
                            onOpenChange={(isOpen) => setOpenComboboxRepuesto(isOpen ? repuesto.id : null)}
                          >
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                role="combobox"
                                className="w-full justify-between font-normal bg-white text-left h-10 px-3"
                              >
                                {repuesto.nombre || "Seleccionar repuesto..."}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[300px] p-0 z-[70]" align="start">
                              <Command>
                                <CommandInput placeholder="Buscar repuesto..." />
                                <CommandList>
                                  <CommandEmpty>No encontrado.</CommandEmpty>
                                  <CommandGroup>
                                    {availableRepuestos.map((r) => (
                                      <CommandItem
                                        key={r.id}
                                        value={r.nombre}
                                        onSelect={() => {
                                          updateRepuesto(repuesto.id, 'nombre', r.nombre)
                                          updateRepuesto(repuesto.id, 'repuesto_id', r.id)
                                          updateRepuesto(repuesto.id, 'precio_unitario', r.precio_venta || 0)
                                          setOpenComboboxRepuesto(null)
                                        }}
                                      >
                                        <Check
                                          className={cn(
                                            "mr-2 h-4 w-4",
                                            repuesto.repuesto_id === r.id ? "opacity-100" : "opacity-0"
                                          )}
                                        />
                                        <div className="flex flex-col">
                                          <span>{r.nombre}</span>
                                          <span className="text-xs text-gray-500">Stock: {r.stock_actual} | S/ {r.precio_venta}</span>
                                        </div>
                                      </CommandItem>
                                    ))}
                                  </CommandGroup>
                                </CommandList>
                              </Command>
                            </PopoverContent>
                          </Popover>
                        </div>
                        <div>
                          <Label>Cantidad</Label>
                          <Input
                            type="number"
                            min="1"
                            value={repuesto.cantidad === 0 ? '' : repuesto.cantidad}
                            onChange={(e) => updateRepuesto(repuesto.id, 'cantidad', e.target.value)}
                            placeholder="1"
                          />
                        </div>
                        <div>
                          <Label>Precio Unitario</Label>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={repuesto.precio_unitario === 0 ? '' : repuesto.precio_unitario}
                            onChange={(e) => updateRepuesto(repuesto.id, 'precio_unitario', e.target.value)}
                          />
                        </div>
                        <div className="flex items-end gap-2">
                          <div className="flex-1">
                            <Label>Total</Label>
                            <Input
                              value={`S/ ${repuesto.precio_total.toFixed(2)}`}
                              readOnly
                              className="bg-gray-50 dark:bg-gray-800 dark:text-gray-100"
                            />
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => removeRepuesto(repuesto.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Separator />

              {/* Servicios */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-medium text-gray-700">Servicios de Mano de Obra</h4>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addServicio}
                    className="flex items-center gap-1"
                  >
                    <Plus className="h-4 w-4" />
                    Agregar Servicio
                  </Button>
                </div>

                {formData.servicios.length === 0 ? (
                  <p className="text-gray-500 text-sm italic">No hay servicios agregados</p>
                ) : (
                  <div className="space-y-3">
                    {formData.servicios.map((servicio) => (
                      <div key={servicio.id} className="flex gap-3 p-3 border rounded-lg">
                        <div className="flex-1">
                          <Label>Descripción del Servicio</Label>
                          <Popover
                            open={openComboboxServicio === servicio.id}
                            onOpenChange={(isOpen) => setOpenComboboxServicio(isOpen ? servicio.id : null)}
                          >
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                role="combobox"
                                className="w-full justify-between font-normal bg-white text-left h-10 px-3"
                              >
                                {servicio.descripcion || "Seleccionar servicio..."}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[300px] p-0 z-[70]" align="start">
                              <Command>
                                <CommandInput placeholder="Buscar servicio..." />
                                <CommandList>
                                  <CommandEmpty>No encontrado.</CommandEmpty>
                                  <CommandGroup>
                                    {availableServicios.map((s) => (
                                      <CommandItem
                                        key={s.id}
                                        value={s.nombre}
                                        onSelect={() => {
                                          updateServicio(servicio.id, 'descripcion', s.nombre)
                                          setOpenComboboxServicio(null)
                                        }}
                                      >
                                        <Check
                                          className={cn(
                                            "mr-2 h-4 w-4",
                                            servicio.descripcion === s.nombre ? "opacity-100" : "opacity-0"
                                          )}
                                        />
                                        <div className="flex flex-col">
                                          <span>{s.nombre}</span>
                                          <span className="text-xs text-gray-500">S/ {s.precio_estandar} (Ref.)</span>
                                        </div>
                                      </CommandItem>
                                    ))}
                                  </CommandGroup>
                                </CommandList>
                              </Command>
                            </PopoverContent>
                          </Popover>
                        </div>
                        <div className="flex items-end">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => removeServicio(servicio.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Costos */}
          <Card>
            <CardHeader>
              <CardTitle className="text-violet-800 flex items-center gap-2">
                <Calculator className="h-5 w-5" />
                Costos del Servicio
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Resumen de costos */}
              <div className="space-y-4">
                <div className="text-sm">
                  <div className="flex justify-between">
                    <span>Subtotal Repuestos:</span>
                    <span>S/ {formData.repuestos.reduce((sum, item) => sum + item.precio_total, 0).toFixed(2)}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">Los servicios de mano de obra se incluyen en el costo total final</p>
                </div>

                <Separator />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="costo_mano_obra">Costo de Mano de Obra</Label>
                    <Input
                      id="costo_mano_obra"
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.costo_mano_obra === 0 ? '' : formData.costo_mano_obra}
                      onChange={(e) => handleInputChange('costo_mano_obra', e.target.value === '' ? 0 : parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      className={errors.costo_mano_obra ? 'border-red-500' : ''}
                    />
                    {errors.costo_mano_obra && (
                      <p className="text-sm text-red-500 mt-1">{errors.costo_mano_obra}</p>
                    )}
                    <p className="text-xs text-gray-500 mt-1">Costo por servicios de mano de obra</p>
                  </div>
                  <div>
                    <Label htmlFor="descuento">Descuento</Label>
                    <Input
                      id="descuento"
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.descuento === 0 ? '' : formData.descuento}
                      onChange={(e) => handleInputChange('descuento', e.target.value === '' ? 0 : parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      className={errors.descuento ? 'border-red-500' : ''}
                    />
                    {errors.descuento && (
                      <p className="text-sm text-red-500 mt-1">{errors.descuento}</p>
                    )}
                  </div>
                </div>

                <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg">
                  <div className="flex justify-between text-sm mb-2">
                    <span>Subtotal Repuestos:</span>
                    <span>S/ {formData.repuestos.reduce((sum, item) => sum + item.precio_total, 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm mb-2">
                    <span>Costo Mano de Obra:</span>
                    <span>S/ {formData.costo_mano_obra.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm mb-2">
                    <span>Descuento:</span>
                    <span>- S/ {formData.descuento.toFixed(2)}</span>
                  </div>
                  <Separator className="my-2" />
                  <div className="flex justify-between font-semibold">
                    <span>Total Calculado:</span>
                    <span className="text-violet-800">S/ {formData.costo_total.toFixed(2)}</span>
                  </div>
                </div>

                <Separator className="my-4" />

                <div className="flex justify-between items-center text-lg font-semibold">
                  <span>Total a Pagar:</span>
                  <span className="text-violet-800">S/ {formData.costo_total.toFixed(2)}</span>
                </div>
              </div>
            </CardContent>
          </Card>



          {/* Botones de acción */}
          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              onClick={handleClose}
              disabled={loading}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSave}
              disabled={loading}
              className="flex-1 bg-violet-600 hover:bg-violet-700"
            >
              {loading ? (
                <>
                  <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Guardando...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Proceder al Pago
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>

      {/* Modal de Pago */}
      {orderDataForPayment && (
        <PaymentModal
          open={showPaymentModal}
          onOpenChange={setShowPaymentModal}
          orderData={orderDataForPayment}
          totalAmount={orderDataForPayment.costo_total}
          onPaymentComplete={handlePaymentComplete}
          loading={loading}
        />
      )}
    </Dialog>
  )
}