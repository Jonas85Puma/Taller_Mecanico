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


import { Tabs, TabsList, TabsTrigger } from '../ui/tabs'
import { Popover, PopoverTrigger, PopoverContent } from '../ui/popover'
import { Command, CommandInput, CommandEmpty, CommandGroup, CommandItem, CommandList } from '../ui/command'
import { cn } from '../../lib/utils' // Asumiendo que existe utils
import {
  CheckCircle,
  AlertCircle,
  Wrench,
  Calculator,
  Check,
  ChevronsUpDown,
  FileText,
  Plus,
  Trash2,
  Save
} from 'lucide-react'
import { Alert, AlertDescription } from '../ui/alert'
import { type OrdenTrabajoConCliente, ordenesTrabajoService } from '../../services/ordenesTrabajoService'
import { ItemsOrdenTrabajoService } from '../../services/itemsOrdenTrabajoService'
import { RepuestosService } from '../../services/repuestosService'
import { ServiciosService } from '../../services/serviciosService'
import { ClientesService } from '../../services/clientesService'
import { VehiculosService } from '../../services/vehiculosService'
import type { Repuesto, Servicio } from '../../types/database'
import { CompleteOrderModal } from './CompleteOrderModal'
import { validateNumber, validateEmail, validateYear, validatePlate, sanitizeInput, validateNoXSS, validateRequiredText, getValidationMessage } from '../../utils/validations'
import { User, Car, Edit3, Lock } from 'lucide-react'
import { Switch } from '../ui/switch'

type DiagnosticItem = {
  id?: string
  cantidad: number
  precio_unitario: number
  repuesto_id?: string
  servicio_id?: string
  tipo: 'repuesto' | 'servicio'
  nombre?: string // Para mostrar en la tabla (no se guarda, se infiere del ID)
}

interface DiagnosticModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  orden: OrdenTrabajoConCliente | null
  onDiagnosticComplete?: () => void
  mode?: 'view' | 'edit' // Nuevo prop para controlar el modo
}

const getCustomerFullName = (orden: OrdenTrabajoConCliente) => {
  if (orden.cliente_nombre) return orden.cliente_nombre
  if (!orden.clientes) return 'Cliente no encontrado'
  return orden.clientes.nombre_completo || 'Cliente no encontrado'
}



export const DiagnosticModal: React.FC<DiagnosticModalProps> = ({
  open,
  onOpenChange,
  orden,
  onDiagnosticComplete,
  mode = 'view' // Por defecto en modo vista
}) => {
  const [diagnostico, setDiagnostico] = useState('')
  const [recomendaciones, setRecomendaciones] = useState('')
  const [fechaPrometida, setFechaPrometida] = useState('')
  const [kilometrajeIngreso, setKilometrajeIngreso] = useState('')
  const [items, setItems] = useState<DiagnosticItem[]>([])
  const [newItem, setNewItem] = useState<DiagnosticItem>({
    cantidad: 1,
    precio_unitario: 0,
    tipo: 'repuesto'
  })

  // State for extended customer/vehicle editing
  const [customerData, setCustomerData] = useState({
    telefono: '',
    email: '',
    direccion: ''
  })
  const [vehicleData, setVehicleData] = useState({
    placa: '',
    marca: '',
    modelo: '',
    anio: '',
    color: '',
    vin: ''
  })
  const [enableCustomerEdit, setEnableCustomerEdit] = useState(false)
  const [enableVehicleEdit, setEnableVehicleEdit] = useState(false)

  // Estados para catálogos
  const [availableRepuestos, setAvailableRepuestos] = useState<Repuesto[]>([])
  const [availableServicios, setAvailableServicios] = useState<Servicio[]>([])
  const [selectedTipo, setSelectedTipo] = useState<'repuesto' | 'servicio'>('repuesto')
  const [openCombobox, setOpenCombobox] = useState(false)
  const [loading, setLoading] = useState(false)
  const [saveLoading, setSaveLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const [currentMode, setCurrentMode] = useState<'view' | 'edit'>('view')
  const [showCompleteModal, setShowCompleteModal] = useState(false)

  // Log para monitorear cambios en showCompleteModal
  useEffect(() => {
    console.log('🔄 showCompleteModal cambió a:', showCompleteModal);
  }, [showCompleteModal]);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)
  const [cancelLoading, setCancelLoading] = useState(false)
  const [ordenCompleta, setOrdenCompleta] = useState<OrdenTrabajoConCliente | null>(null)

  // Cargar catálogos al montar (una sola vez)
  useEffect(() => {
    const loadCatalogs = async () => {
      try {
        const [repuestosData, serviciosData] = await Promise.all([
          RepuestosService.getAll(),
          ServiciosService.getAll()
        ])
        setAvailableRepuestos(repuestosData || [])
        setAvailableServicios(serviciosData || [])
        // setCatalogsLoaded(true)
      } catch (err) {
        console.error('Error cargando catálogos:', err)
      }
    }
    loadCatalogs()
  }, [])

  const loadExistingData = useCallback(async () => {
    if (!orden) return

    setLoading(true)
    try {
      setDiagnostico(orden.diagnostico_tecnico || '')
      setRecomendaciones(orden.recomendaciones || '')
      setFechaPrometida(orden.fecha_prometida ? new Date(orden.fecha_prometida).toISOString().split('T')[0] : '')
      setKilometrajeIngreso(orden.kilometraje_ingreso?.toString() || '')

      const existingItems = await ItemsOrdenTrabajoService.getByOrdenId(orden.id)
      if (existingItems) {
        const formattedItems: DiagnosticItem[] = existingItems.map((item: any) => ({
          id: item.id,
          cantidad: item.cantidad,
          precio_unitario: item.precio_unitario,
          repuesto_id: item.tipo === 'repuesto' ? (item.repuesto_id || undefined) : undefined,
          servicio_id: item.tipo === 'servicio' ? (item.servicio_id || undefined) : undefined,
          tipo: item.tipo || 'repuesto',
          nombre: item.tipo === 'repuesto' ? item.repuestos?.nombre : item.servicios?.nombre
        }))
        setItems(formattedItems)
      } else {
        setItems([])
      }

      // Populate extended data
      if (orden.clientes) {
        setCustomerData({
          telefono: orden.clientes.telefono || '',
          email: orden.clientes.email || '',
          direccion: orden.clientes.direccion || ''
        })
      }
      if (orden.vehiculos) {
        setVehicleData({
          placa: orden.vehiculos.placa || '',
          marca: orden.vehiculos.marca || '',
          modelo: orden.vehiculos.modelo || '',
          anio: orden.vehiculos.anio?.toString() || '',
          color: orden.vehiculos.color || '',
          vin: orden.vehiculos.vin || ''
        })
      }
    } catch (error) {
      console.error('Error al cargar datos:', error)
      setError('Error al cargar los datos existentes')
    } finally {
      setLoading(false)
    }
  }, [orden])

  // Función para cargar orden completa con datos del cliente y vehículo
  const loadOrdenCompleta = useCallback(async () => {
    console.log('🔄 Iniciando loadOrdenCompleta');
    console.log('📋 orden?.id:', orden?.id);

    if (!orden?.id) {
      console.log('❌ No hay orden.id, saliendo de loadOrdenCompleta');
      return;
    }

    try {
      console.log('🔍 Llamando a ordenesTrabajoService.getById con ID:', orden.id);
      const ordenCompleta = await ordenesTrabajoService.getById(orden.id);
      console.log('✅ Orden completa cargada:', ordenCompleta);
      setOrdenCompleta(ordenCompleta);
      console.log('✅ setOrdenCompleta ejecutado correctamente');
    } catch (error) {
      console.error('❌ Error al cargar orden completa:', error);
      setError('Error al cargar los datos completos de la orden');
    }
  }, [orden?.id])

  // Cargar datos existentes cuando se abre el modal
  useEffect(() => {
    if (open && orden) {
      // Determinar el modo inicial basado en el estado de la orden
      const initialMode = (['recibida', 'en_diagnostico', 'pendiente', 'diagnostico'].includes(orden.estado) && (!orden.diagnostico_tecnico || orden.diagnostico_tecnico.trim() === '')) ? 'view' : mode
      setCurrentMode(initialMode)

      // Cargar items siempre (ya no condicional)
      loadExistingData()
    }
  }, [open, orden, loadExistingData, mode])

  const resetForm = () => {
    setDiagnostico('')
    setRecomendaciones('')
    setFechaPrometida('')
    setKilometrajeIngreso('')
    setItems([])
    setNewItem({
      cantidad: 1,
      precio_unitario: 0,
      tipo: 'repuesto'
    })
    setSelectedTipo('repuesto')
    setError('')
    setSuccess(false)
  }

  const handleModalClose = (open: boolean) => {
    if (!open) {
      resetForm()
    }
    onOpenChange(open)
  }

  // Función calculateSubtotal removida ya que no se usa

  // Función de cálculo de subtotal removida ya que no se almacena en la base de datos

  const addItem = () => {
    const newErrors: { [key: string]: string } = {}

    // Validar cantidad
    if (!validateNumber(String(newItem.cantidad)) || newItem.cantidad <= 0) {
      newErrors.newItemCantidad = 'La cantidad debe ser un número mayor a 0'
    }

    // Validar item seleccionado
    if (newItem.tipo === 'repuesto' && !newItem.repuesto_id) {
      newErrors.itemSelection = 'Seleccione un repuesto'
    }
    if (newItem.tipo === 'servicio' && !newItem.servicio_id) {
      newErrors.itemSelection = 'Seleccione un servicio'
    }

    // Validar precio
    if (!validateNumber(String(newItem.precio_unitario)) || newItem.precio_unitario < 0) { // precio puede ser 0
      newErrors.newItemPrecio = 'El precio debe ser un número válido'
    }

    if (Object.keys(newErrors).length > 0) {

      setError('Complete correctamente todos los campos del item')
      return
    }

    const item: DiagnosticItem = {
      ...newItem
    }

    setItems(prev => [...prev, item])
    setItems(prev => [...prev, item])
    setNewItem({
      cantidad: 1,
      precio_unitario: 0,
      tipo: selectedTipo,
      repuesto_id: undefined,
      servicio_id: undefined,
      nombre: undefined
    })

    setError('')
  }

  const removeItem = (index: number) => {
    setItems(prev => prev.filter((_, i) => i !== index))
  }



  const calculateTotal = () => {
    return items.reduce((total, item) => total + (item.cantidad * item.precio_unitario), 0)
  }

  const handleCancelOrder = async () => {
    if (!orden) return

    setCancelLoading(true)
    setError('')

    try {
      await ordenesTrabajoService.cancelarOrden(orden.id)

      setSuccess(true)
      setTimeout(() => {
        handleModalClose(false)
        onDiagnosticComplete?.()
      }, 1500)
    } catch (error) {
      console.error('Error al cancelar orden:', error)
      setError('Error al cancelar la orden. Intente nuevamente.')
    } finally {
      setCancelLoading(false)
      setShowCancelConfirm(false)
    }
  }

  const handleCompleteOrderSuccess = () => {
    setShowCompleteModal(false)
    setSuccess(true)
    setTimeout(() => {
      handleModalClose(false)
      onDiagnosticComplete?.()
    }, 1500)
  }

  const handleSaveDiagnostic = async () => {
    if (!orden) return

    // Validar y sanitizar diagnóstico
    const sanitizedDiagnostico = sanitizeInput(diagnostico)
    const sanitizedRecomendaciones = sanitizeInput(recomendaciones)

    if (!validateNoXSS(diagnostico) || !validateNoXSS(recomendaciones)) {
      setError('El diagnóstico o recomendaciones contienen caracteres no permitidos')
      return
    }

    if (!sanitizedDiagnostico.trim()) {
      setError('El diagnóstico es obligatorio')
      return
    }

    if (!validateRequiredText(sanitizedDiagnostico, 10)) {
      setError(getValidationMessage('diagnóstico', 'required') + ' (mínimo 10 caracteres)')
      return
    }

    // Validaciones de datos extendidos
    if (enableCustomerEdit) {
      if (customerData.email && !validateEmail(customerData.email)) {
        setError('El formato del correo electrónico no es válido')
        return
      }
      // Sanitizar datos de cliente
      customerData.telefono = sanitizeInput(customerData.telefono)
      customerData.direccion = sanitizeInput(customerData.direccion)
    }

    if (enableVehicleEdit) {
      if (!vehicleData.placa) {
        setError('La placa del vehículo es obligatoria')
        return
      }

      const sanitizedPlaca = sanitizeInput(vehicleData.placa).toUpperCase()

      if (!validatePlate(sanitizedPlaca)) {
        setError(getValidationMessage('placa', 'plate'))
        return
      }
      if (vehicleData.anio && !validateYear(vehicleData.anio)) {
        setError(getValidationMessage('año', 'year'))
        return
      }

      // Sanitizar datos vehículo
      vehicleData.marca = sanitizeInput(vehicleData.marca)
      vehicleData.modelo = sanitizeInput(vehicleData.modelo)
      vehicleData.color = sanitizeInput(vehicleData.color)
      vehicleData.vin = sanitizeInput(vehicleData.vin).toUpperCase()
      vehicleData.placa = sanitizedPlaca
    }

    setSaveLoading(true)
    setError('')

    try {
      // 1. Actualizar datos de cliente y vehículo si corresponde
      const updates = []

      if (enableCustomerEdit && orden.clientes?.id) {
        updates.push(ClientesService.update(orden.clientes.id, {
          telefono: customerData.telefono,
          email: customerData.email,
          direccion: customerData.direccion
        }))
      }

      if (enableVehicleEdit && orden.vehiculos?.id) {
        updates.push(VehiculosService.update(orden.vehiculos.id, {
          placa: vehicleData.placa,
          marca: vehicleData.marca,
          modelo: vehicleData.modelo,
          anio: parseInt(vehicleData.anio) || 0,
          color: vehicleData.color,
          vin: vehicleData.vin
        }))
      }

      if (updates.length > 0) {
        await Promise.all(updates)
      }

      // 2. Guardar diagnóstico (Lógica original)
      const total = calculateTotal()

      // Actualizar orden
      await ordenesTrabajoService.actualizarOrden(orden.id, {
        diagnostico_tecnico: sanitizedDiagnostico,
        recomendaciones: sanitizedRecomendaciones,
        total_estimado: total,
        fecha_prometida: fechaPrometida || null,
        kilometraje_ingreso: kilometrajeIngreso ? parseInt(kilometrajeIngreso) : undefined,
        estado: items.length > 0 ? 'en_progreso' : 'diagnostico'
      })

      // Eliminar items existentes
      const existingItems = await ItemsOrdenTrabajoService.getByOrdenId(orden.id)
      if (existingItems && existingItems.length > 0) {
        for (const item of existingItems) {
          await ItemsOrdenTrabajoService.delete(item.id)
        }
      }

      // Crear nuevos items
      for (const item of items) {
        await ItemsOrdenTrabajoService.create({
          ot_id: orden.id,
          repuesto_id: item.tipo === 'repuesto' ? (item.repuesto_id || null) : null,
          servicio_id: item.tipo === 'servicio' ? (item.servicio_id || null) : null,
          tipo: item.tipo,
          cantidad: item.cantidad,
          precio_unitario: item.precio_unitario
        })
      }

      setSuccess(true)
      setTimeout(() => {
        handleModalClose(false)
        onDiagnosticComplete?.()
      }, 2000)
    } catch (error) {
      console.error('Error al guardar diagnóstico:', error)
      setError('Error al guardar el diagnóstico. Intente nuevamente.')
    } finally {
      setSaveLoading(false)
    }
  }

  if (!orden) return null

  return (
    <Dialog open={open} onOpenChange={handleModalClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-violet-800">
            {currentMode === 'edit' ? 'Completar Diagnóstico' : 'Detalles de la Orden'}
          </DialogTitle>
        </DialogHeader>

        {success ? (
          <div className="text-center py-8">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-green-800 mb-2">
              ¡Diagnóstico guardado exitosamente!
            </h3>
            <p className="text-gray-600">
              La información ha sido actualizada en el sistema.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Información de la orden - Solo visible en modo view */}
            {currentMode === 'view' && (
              <div className="bg-white dark:bg-neutral-900 rounded-lg border dark:border-neutral-800 shadow-sm p-4">
                <div className="flex items-center gap-2 mb-4 text-violet-800 dark:text-violet-400 font-semibold border-b dark:border-neutral-800 pb-2">
                  <FileText className="h-5 w-5" />
                  <span>Información de la Orden</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1">Cliente</label>
                    <div className="font-medium text-gray-900 dark:text-gray-100">{getCustomerFullName(orden)}</div>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1">Documento</label>
                    <div className="font-medium text-gray-900 dark:text-gray-100">{orden.clientes?.numero_documento || 'No especificado'}</div>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1">Número de Orden</label>
                    <div className="font-medium text-gray-900 dark:text-gray-100">{orden.numero_orden}</div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1">Vehículo</label>
                    <div className="font-medium text-gray-900 dark:text-gray-100">{orden.vehiculos?.placa || '---'}</div>
                    <div className="text-xs text-gray-500">{orden.vehiculos?.marca} {orden.vehiculos?.modelo}</div>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1">Estado</label>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${orden.estado === 'entregado' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' :
                      orden.estado === 'pendiente' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300' :
                        'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
                      }`}>
                      {orden.estado.replace('_', ' ')}
                    </span>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1">Fecha</label>
                    <div className="font-medium text-gray-900 dark:text-gray-100">{new Date(orden.created_at).toLocaleDateString()}</div>
                  </div>
                </div>

                <div className="mt-6">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1">Problema Reportado</label>
                  <div className="bg-gray-50 dark:bg-neutral-800 p-3 rounded-md border dark:border-neutral-700 text-gray-700 dark:text-gray-300 text-sm italic">
                    "{orden.diagnostico_cliente || 'No especificado'}"
                  </div>
                </div>
              </div>
            )}

            {/* Botones de acción en modo view */}
            {currentMode === 'view' && (
              <div className="flex gap-3 justify-end pt-2">
                <Button
                  variant="outline"
                  onClick={() => handleModalClose(false)}
                >
                  Cerrar
                </Button>
                {(['pendiente', 'diagnostico', 'en_progreso'].includes(orden.estado)) && (
                  <Button
                    onClick={async () => {
                      setCurrentMode('edit')
                      await loadExistingData()
                    }}
                    className="bg-violet-600 hover:bg-violet-700 text-white"
                  >
                    <Wrench className="h-4 w-4 mr-2" />
                    Completar Diagnóstico
                  </Button>
                )}
                {(['pendiente', 'diagnostico', 'en_progreso', 'recibida'].includes(orden.estado)) && (
                  <Button
                    onClick={async () => {
                      try {
                        await loadOrdenCompleta();
                        setShowCompleteModal(true);
                      } catch (e) { console.error(e) }
                    }}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Completar Orden
                  </Button>
                )}
              </div>
            )}

            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-600 mx-auto"></div>
                <p className="text-gray-600 dark:text-gray-400 mt-2">Cargando datos...</p>
              </div>
            ) : (
              <>
                {/* New Client and Vehicle Forms in Edit Mode */}
                {currentMode === 'edit' && (
                  <div className="space-y-6">
                    {/* Header contextual en modo edición */}
                    <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-semibold text-blue-900 dark:text-blue-300">Problema Reportado</h4>
                          <p className="text-blue-800 dark:text-blue-400 text-sm mt-1 italic">"{orden.diagnostico_cliente || 'No especificado'}"</p>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-bold text-blue-500 uppercase tracking-wide block">Orden #</span>
                          <span className="font-mono font-bold text-blue-900 dark:text-blue-300">{orden.numero_orden}</span>
                        </div>
                      </div>
                    </div>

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
                              {enableCustomerEdit ? (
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
                              checked={enableCustomerEdit}
                              onCheckedChange={setEnableCustomerEdit}
                            />
                          </div>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {/* Datos de Solo lectura */}
                        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-700">
                          <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-3">Datos de Cliente (Solo lectura)</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <Label className="text-blue-800 dark:text-blue-200">Nombre Completo</Label>
                              <Input
                                value={orden.clientes?.nombre_completo || ''}
                                disabled
                                className="bg-blue-100 dark:bg-blue-800/30 text-blue-900 dark:text-blue-100 cursor-not-allowed"
                              />
                            </div>
                            <div>
                              <Label className="text-blue-800 dark:text-blue-200">Documento</Label>
                              <Input
                                value={orden.clientes?.numero_documento || ''}
                                disabled
                                className="bg-blue-100 dark:bg-blue-800/30 text-blue-900 dark:text-blue-100 cursor-not-allowed"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Campos editables del cliente */}
                        <div className="space-y-4">
                          <h4 className="font-medium text-gray-900">Datos Editables</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <Label htmlFor="telefono">Teléfono</Label>
                              <Input
                                id="telefono"
                                value={customerData.telefono}
                                onChange={(e) => setCustomerData({ ...customerData, telefono: e.target.value })}
                                placeholder="Número de teléfono"
                                disabled={!enableCustomerEdit}
                                className={!enableCustomerEdit ? 'bg-gray-100 cursor-not-allowed' : ''}
                              />
                            </div>
                            <div>
                              <Label htmlFor="email">Correo</Label>
                              <Input
                                id="email"
                                value={customerData.email}
                                onChange={(e) => setCustomerData({ ...customerData, email: e.target.value })}
                                placeholder="correo@ejemplo.com"
                                disabled={!enableCustomerEdit}
                                className={!enableCustomerEdit ? 'bg-gray-100 cursor-not-allowed' : ''}
                              />
                            </div>
                            <div className="md:col-span-2">
                              <Label htmlFor="direccion">Dirección</Label>
                              <Input
                                id="direccion"
                                value={customerData.direccion}
                                onChange={(e) => setCustomerData({ ...customerData, direccion: e.target.value })}
                                placeholder="Dirección completa"
                                disabled={!enableCustomerEdit}
                                className={!enableCustomerEdit ? 'bg-gray-100 cursor-not-allowed' : ''}
                              />
                            </div>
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
                              {enableVehicleEdit ? (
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
                              checked={enableVehicleEdit}
                              onCheckedChange={setEnableVehicleEdit}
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
                              value={vehicleData.placa}
                              onChange={(e) => setVehicleData({ ...vehicleData, placa: e.target.value.toUpperCase() })}
                              placeholder="ABC-123"
                              disabled={!enableVehicleEdit}
                              className={!enableVehicleEdit ? 'bg-gray-100 cursor-not-allowed' : ''}
                            />
                          </div>
                          <div>
                            <Label htmlFor="marca">Marca</Label>
                            <Input
                              id="marca"
                              value={vehicleData.marca}
                              onChange={(e) => setVehicleData({ ...vehicleData, marca: e.target.value })}
                              placeholder="Marca"
                              disabled={!enableVehicleEdit}
                              className={!enableVehicleEdit ? 'bg-gray-100 cursor-not-allowed' : ''}
                            />
                          </div>
                          <div>
                            <Label htmlFor="modelo">Modelo</Label>
                            <Input
                              id="modelo"
                              value={vehicleData.modelo}
                              onChange={(e) => setVehicleData({ ...vehicleData, modelo: e.target.value })}
                              placeholder="Modelo"
                              disabled={!enableVehicleEdit}
                              className={!enableVehicleEdit ? 'bg-gray-100 cursor-not-allowed' : ''}
                            />
                          </div>
                          <div>
                            <Label htmlFor="anio">Año</Label>
                            <Input
                              id="anio"
                              type="number"
                              value={vehicleData.anio}
                              onChange={(e) => setVehicleData({ ...vehicleData, anio: e.target.value })}
                              placeholder="YYYY"
                              disabled={!enableVehicleEdit}
                              className={!enableVehicleEdit ? 'bg-gray-100 cursor-not-allowed' : ''}
                            />
                          </div>
                          <div>
                            <Label htmlFor="color">Color</Label>
                            <Input
                              id="color"
                              value={vehicleData.color}
                              onChange={(e) => setVehicleData({ ...vehicleData, color: e.target.value })}
                              placeholder="Color"
                              disabled={!enableVehicleEdit}
                              className={!enableVehicleEdit ? 'bg-gray-100 cursor-not-allowed' : ''}
                            />
                          </div>
                          <div>
                            <Label htmlFor="vin">VIN</Label>
                            <Input
                              id="vin"
                              value={vehicleData.vin}
                              onChange={(e) => setVehicleData({ ...vehicleData, vin: e.target.value.toUpperCase() })}
                              placeholder="VIN"
                              disabled={!enableVehicleEdit}
                              className={!enableVehicleEdit ? 'bg-gray-100 cursor-not-allowed' : ''}
                              maxLength={17}
                            />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* Diagnóstico y Recomendaciones - Visible en Edit o si hay datos */}
                {(currentMode === 'edit' || (diagnostico && diagnostico.trim() !== '') || (recomendaciones && recomendaciones.trim() !== '')) && (
                  <div className="bg-white rounded-lg border shadow-sm p-4 space-y-4">
                    <div className="flex items-center gap-2 mb-2 text-violet-800 font-semibold border-b pb-2">
                      <Wrench className="h-5 w-5" />
                      <span>Diagnóstico Técnico</span>
                    </div>

                    <div>
                      <Label htmlFor="diagnostico" className="mb-1.5 block">Diagnóstico *</Label>
                      {currentMode === 'edit' ? (
                        <Textarea
                          id="diagnostico"
                          placeholder="Describa el diagnóstico técnico..."
                          value={diagnostico}
                          onChange={(e) => {
                            setDiagnostico(e.target.value)
                            setError('')
                          }}
                          rows={4}
                          disabled={orden.estado === 'entregado'}
                        />
                      ) : (
                        <div className="p-3 bg-gray-50 rounded-md border text-sm">{diagnostico}</div>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="recomendaciones" className="mb-1.5 block">Recomendaciones</Label>
                      {currentMode === 'edit' ? (
                        <Textarea
                          id="recomendaciones"
                          placeholder="Recomendaciones adicionales..."
                          value={recomendaciones}
                          onChange={(e) => setRecomendaciones(e.target.value)}
                          rows={3}
                          disabled={orden.estado === 'entregado'}
                        />
                      ) : (
                        <div className="p-3 bg-gray-50 rounded-md border text-sm">{recomendaciones || 'Ninguna'}</div>
                      )}
                    </div>

                    {/* Kilometraje y Fecha Prometida en grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="kilometrajeIngreso" className="mb-1.5 block">Kilometraje de Ingreso</Label>
                        {currentMode === 'edit' ? (
                          <Input
                            id="kilometrajeIngreso"
                            type="number"
                            placeholder="Ej: 50000"
                            value={kilometrajeIngreso}
                            onChange={(e) => setKilometrajeIngreso(e.target.value)}
                            disabled={orden.estado === 'entregado'}
                            min="0"
                          />
                        ) : (
                          <div className="p-3 bg-gray-50 rounded-md border text-sm">
                            {kilometrajeIngreso ? `${parseInt(kilometrajeIngreso).toLocaleString()} km` : 'No registrado'}
                          </div>
                        )}
                      </div>

                      <div>
                        <Label htmlFor="fechaPrometida" className="mb-1.5 block">Fecha Prometida de Entrega</Label>
                        {currentMode === 'edit' ? (
                          <Input
                            id="fechaPrometida"
                            type="date"
                            value={fechaPrometida}
                            onChange={(e) => setFechaPrometida(e.target.value)}
                            min={new Date().toISOString().split('T')[0]}
                            disabled={orden.estado === 'entregado'}
                          />
                        ) : (
                          <div className="p-3 bg-gray-50 rounded-md border text-sm">
                            {fechaPrometida ? new Date(fechaPrometida).toLocaleDateString('es-PE') : 'No establecida'}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Items / Cotización - Visible en Edit o si hay items */}
                {(currentMode === 'edit' || items.length > 0) && (
                  <div className="bg-white rounded-lg border shadow-sm p-4 space-y-4">
                    <div className="flex items-center justify-between mb-2 text-violet-800 font-semibold border-b pb-2">
                      <div className="flex items-center gap-2">
                        <Calculator className="h-5 w-5" />
                        <span>Items Sugeridos</span>
                      </div>
                    </div>

                    {currentMode === 'edit' && (
                      <div className="bg-gray-50 p-3 rounded-lg border space-y-3">
                        {/* Selector de Tipo */}
                        <Tabs
                          value={selectedTipo}
                          onValueChange={(val) => {
                            const tipo = val as 'repuesto' | 'servicio'
                            setSelectedTipo(tipo)
                            setNewItem(prev => ({ ...prev, tipo, repuesto_id: undefined, servicio_id: undefined, nombre: undefined, precio_unitario: 0 }))
                          }}
                          className="w-full"
                        >
                          <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="repuesto">Repuesto</TabsTrigger>
                            <TabsTrigger value="servicio">Servicio (Mano de Obra)</TabsTrigger>
                          </TabsList>
                        </Tabs>

                        {/* Selector de Item e Inputs - Grid Responsive */}
                        <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr_auto] gap-3 items-end">
                          <div className="flex flex-col gap-1.5">
                            <Label className="text-xs">
                              {selectedTipo === 'repuesto' ? 'Seleccionar Repuesto' : 'Seleccionar Servicio'}
                            </Label>
                            <Popover open={openCombobox} onOpenChange={setOpenCombobox}>
                              <PopoverTrigger asChild>
                                <Button
                                  variant="outline"
                                  role="combobox"
                                  aria-expanded={openCombobox}
                                  className="w-full justify-between font-normal bg-white"
                                >
                                  {newItem.repuesto_id || newItem.servicio_id
                                    ? (selectedTipo === 'repuesto'
                                      ? availableRepuestos.find((r) => r.id === newItem.repuesto_id)?.nombre
                                      : availableServicios.find((s) => s.id === newItem.servicio_id)?.nombre)
                                    : `Buscar ${selectedTipo}...`}
                                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-[400px] p-0" align="start">
                                <Command>
                                  <CommandInput placeholder={`Buscar ${selectedTipo}...`} />
                                  <CommandList>
                                    <CommandEmpty>No se encontró {selectedTipo}.</CommandEmpty>
                                    <CommandGroup>
                                      {selectedTipo === 'repuesto'
                                        ? availableRepuestos.map((r) => (
                                          <CommandItem
                                            key={r.id}
                                            value={r.nombre} // Usar nombre para el filtro por defecto de Command
                                            onSelect={() => {
                                              setNewItem(prev => ({
                                                ...prev,
                                                repuesto_id: r.id,
                                                nombre: r.nombre,
                                                precio_unitario: r.precio_venta || 0
                                              }))
                                              setOpenCombobox(false)
                                            }}
                                          >
                                            <Check
                                              className={cn(
                                                "mr-2 h-4 w-4",
                                                newItem.repuesto_id === r.id ? "opacity-100" : "opacity-0"
                                              )}
                                            />
                                            <div className="flex flex-col">
                                              <span>{r.nombre}</span>
                                              <span className="text-xs text-gray-500">Stock: {r.stock_actual} | Precio: S/ {r.precio_venta}</span>
                                            </div>
                                          </CommandItem>
                                        ))
                                        : availableServicios.map((s) => (
                                          <CommandItem
                                            key={s.id}
                                            value={s.nombre}
                                            onSelect={() => {
                                              setNewItem(prev => ({
                                                ...prev,
                                                servicio_id: s.id,
                                                nombre: s.nombre,
                                                precio_unitario: s.precio_estandar || 0
                                              }))
                                              setOpenCombobox(false)
                                            }}
                                          >
                                            <Check
                                              className={cn(
                                                "mr-2 h-4 w-4",
                                                newItem.servicio_id === s.id ? "opacity-100" : "opacity-0"
                                              )}
                                            />
                                            <div className="flex flex-col">
                                              <span>{s.nombre}</span>
                                              <span className="text-xs text-gray-500">Estimado: {s.tiempo_estimado_minutos || 60} min | Precio: S/ {s.precio_estandar}</span>
                                            </div>
                                          </CommandItem>
                                        ))
                                      }
                                    </CommandGroup>
                                  </CommandList>
                                </Command>
                              </PopoverContent>
                            </Popover>
                          </div>

                          <div>
                            <Label className="text-xs mb-1.5 block">Cant.</Label>
                            <Input
                              type="number"
                              className="bg-white"
                              value={newItem.cantidad}
                              onChange={(e) => setNewItem({ ...newItem, cantidad: parseInt(e.target.value) || 1 })}
                            />
                          </div>
                          <div>
                            <Label className="text-xs mb-1.5 block">Costo Unit.</Label>
                            <Input
                              type="number"
                              className="bg-white"
                              value={newItem.precio_unitario}
                              onChange={(e) => setNewItem({ ...newItem, precio_unitario: parseFloat(e.target.value) || 0 })}
                            />
                          </div>
                          <Button onClick={addItem} size="icon" className="bg-violet-600 hover:bg-violet-700 mb-0.5">
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}

                    {items.length > 0 && (
                      <div className="border rounded-md overflow-hidden text-sm">
                        <div className="bg-gray-100 p-2 font-bold grid grid-cols-[1fr_1fr_auto]">
                          <span>Detalle</span>
                          <span className="text-right px-4">Subtotal</span>
                          <span></span>
                        </div>
                        {items.map((item, idx) => (
                          <div key={idx} className="border-t p-2 grid grid-cols-[1fr_1fr_auto] items-center">
                            <div className="flex flex-col">
                              <span className="font-medium">{item.nombre || (item.tipo === 'repuesto' ? 'Repuesto' : 'Servicio')}</span>
                              <span className="text-xs text-gray-500">{item.cantidad} x S/ {item.precio_unitario} ({item.tipo})</span>
                            </div>
                            <span className="text-right px-4 font-medium">S/ {(item.cantidad * item.precio_unitario).toFixed(2)}</span>
                            <div>
                              {currentMode === 'edit' && (
                                <button onClick={() => removeItem(idx)} className="text-red-500 hover:bg-red-50 p-1 rounded">
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                        <div className="bg-gray-50 p-2 font-bold grid grid-cols-[1fr_1fr_auto] border-t">
                          <span>Total Estimado</span>
                          <span className="text-right px-4 text-violet-700">S/ {calculateTotal().toFixed(2)}</span>
                          <span></span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {currentMode === 'edit' && (
                  <div className="flex gap-3 pt-2">
                    <Button variant="outline" onClick={() => setCurrentMode('view')} className="flex-1">
                      Cancelar
                    </Button>
                    <Button
                      onClick={handleSaveDiagnostic}
                      disabled={saveLoading || !diagnostico.trim()}
                      className="flex-1 bg-violet-600 hover:bg-violet-700 text-white"
                    >
                      {saveLoading ? 'Guardando...' : <><Save className="h-4 w-4 mr-2" /> Guardar Diagnóstico</>}
                    </Button>
                  </div>
                )}
              </>
            )}

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
          </div>
        )}
      </DialogContent>

      {showCancelConfirm && (
        <Dialog open={showCancelConfirm} onOpenChange={setShowCancelConfirm}>
          <DialogContent><DialogTitle>¿Cancelar Orden?</DialogTitle>
            <p>Esta acción no se puede deshacer.</p>
            <div className="flex justify-end gap-2 mt-4">
              <Button variant="ghost" onClick={() => setShowCancelConfirm(false)}>Volver</Button>
              <Button variant="destructive" onClick={handleCancelOrder} disabled={cancelLoading}>
                {cancelLoading ? 'Cancelando...' : 'Confirmar Cancelación'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {showCompleteModal && (
        <CompleteOrderModal
          open={showCompleteModal}
          onOpenChange={setShowCompleteModal}
          orden={ordenCompleta || orden}
          onSuccess={handleCompleteOrderSuccess}
        />
      )}
    </Dialog>
  )
}