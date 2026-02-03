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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table'
import {
  User,
  FileText,
  Calendar,
  Plus,
  Trash2,
  Save,
  CheckCircle,
  AlertCircle,
  Wrench,
  Calculator,
  X
} from 'lucide-react'
import { Alert, AlertDescription } from '../ui/alert'
import { type OrdenTrabajoConCliente, ordenesTrabajoService } from '../../services/ordenesTrabajoService'
import { ItemsOrdenTrabajoService } from '../../services/itemsOrdenTrabajoService'
import { CompleteOrderModal } from './CompleteOrderModal'
import { validateNumber } from '../../utils/validations'

type DiagnosticItem = {
  id?: string
  cantidad: number
  precio_unitario: number
  repuesto_id?: string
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

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('es-PE', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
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
  const [items, setItems] = useState<DiagnosticItem[]>([])
  const [newItem, setNewItem] = useState<DiagnosticItem>({
    cantidad: 1,
    precio_unitario: 0
  })
  const [loading, setLoading] = useState(false)
  const [saveLoading, setSaveLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [errors, setErrors] = useState<{[key: string]: string}>({})
  const [currentMode, setCurrentMode] = useState<'view' | 'edit'>('view')
  const [showCompleteModal, setShowCompleteModal] = useState(false)
  
  // Log para monitorear cambios en showCompleteModal
  useEffect(() => {
    console.log('🔄 showCompleteModal cambió a:', showCompleteModal);
  }, [showCompleteModal]);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)
  const [cancelLoading, setCancelLoading] = useState(false)
  const [ordenCompleta, setOrdenCompleta] = useState<OrdenTrabajoConCliente | null>(null)

  const loadExistingData = useCallback(async (loadItems = false) => {
    if (!orden) return
    
    setLoading(true)
    try {
      setDiagnostico(orden.diagnostico_tecnico || '')
      setRecomendaciones('') // recommendations not in schema, keep empty or use notes

      // Solo cargar items si se especifica (modo edit)
      if (loadItems) {
        const existingItems = await ItemsOrdenTrabajoService.getByOrdenId(orden.id)
        if (existingItems) {
          const formattedItems: DiagnosticItem[] = existingItems.map(item => ({
            id: item.id,
            cantidad: item.cantidad,
            precio_unitario: item.precio_unitario,
            repuesto_id: item.repuesto_id || undefined
          }))
          setItems(formattedItems)
        }
      } else {
        // En modo view, limpiar items para evitar mostrar datos obsoletos
        setItems([])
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
      
      // Solo cargar items si está en modo edit
      const shouldLoadItems = initialMode === 'edit'
      loadExistingData(shouldLoadItems)
    }
  }, [open, orden, loadExistingData, mode])

  const resetForm = () => {
    setDiagnostico('')
    setRecomendaciones('')
    setItems([])
    setNewItem({
      cantidad: 1,
      precio_unitario: 0
    })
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
    const newErrors: {[key: string]: string} = {}
    
    // Validar cantidad
    if (!validateNumber(String(newItem.cantidad)) || newItem.cantidad <= 0) {
      newErrors.newItemCantidad = 'La cantidad debe ser un número mayor a 0'
    }
    
    // Validar precio
    if (!validateNumber(String(newItem.precio_unitario)) || newItem.precio_unitario <= 0) {
      newErrors.newItemPrecio = 'El precio debe ser un número mayor a 0'
    }
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      setError('Complete correctamente todos los campos del item')
      return
    }

    const item: DiagnosticItem = {
      ...newItem
    }

    setItems(prev => [...prev, item])
    setNewItem({
      cantidad: 1,
      precio_unitario: 0
    })
    setErrors({})
    setError('')
  }

  const removeItem = (index: number) => {
    setItems(prev => prev.filter((_, i) => i !== index))
  }

  const updateItemQuantity = (index: number, cantidad: number) => {
    // Validar que sea un número válido y mayor a 0
    if (!validateNumber(String(cantidad)) || cantidad <= 0) {
      setErrors(prev => ({ ...prev, [`itemCantidad${index}`]: 'La cantidad debe ser un número mayor a 0' }))
      return
    }
    
    // Limpiar error si la validación pasa
    setErrors(prev => {
      const newErrors = { ...prev }
      delete newErrors[`itemCantidad${index}`]
      return newErrors
    })
    
    setItems(prev => prev.map((item, i) => 
      i === index 
        ? { ...item, cantidad }
        : item
    ))
  }

  const updateItemPrice = (index: number, precio: number) => {
    // Validar que sea un número válido y mayor a 0
    if (!validateNumber(String(precio)) || precio <= 0) {
      setErrors(prev => ({ ...prev, [`itemPrecio${index}`]: 'El precio debe ser un número mayor a 0' }))
      return
    }
    
    // Limpiar error si la validación pasa
    setErrors(prev => {
      const newErrors = { ...prev }
      delete newErrors[`itemPrecio${index}`]
      return newErrors
    })
    
    setItems(prev => prev.map((item, i) => 
      i === index 
        ? { ...item, precio_unitario: precio }
        : item
    ))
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

    if (!diagnostico.trim()) {
      setError('El diagnóstico es obligatorio')
      return
    }

    setSaveLoading(true)
    setError('')

    try {
      const total = calculateTotal()

      // Actualizar orden
      await ordenesTrabajoService.actualizarOrden(orden.id, {
        diagnostico_tecnico: diagnostico.trim(),
        total_estimado: total,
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
          repuesto_id: item.repuesto_id || null,
          tipo: 'repuesto',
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
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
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
            {/* Información de la orden */}
            <Card>
              <CardHeader>
                <CardTitle className="text-violet-800 flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Información de la Orden
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex items-center gap-3">
                    <User className="h-4 w-4 text-violet-600" />
                    <div>
                      <p className="text-sm font-medium text-gray-600">Cliente</p>
                      <p className="text-gray-900">{getCustomerFullName(orden)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <FileText className="h-4 w-4 text-violet-600" />
                    <div>
                      <p className="text-sm font-medium text-gray-600">Documento</p>
                      <p className="text-gray-900">{orden.clientes?.numero_documento || 'No especificado'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <FileText className="h-4 w-4 text-violet-600" />
                    <div>
                      <p className="text-sm font-medium text-gray-600">Número de Orden</p>
                      <p className="text-gray-900">{orden.numero_orden}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Calendar className="h-4 w-4 text-violet-600 dark:text-white" />
                    <div>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Fecha de Ingreso</p>
                      <p className="text-gray-900 dark:text-white">{formatDate(orden.created_at)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <AlertCircle className="h-4 w-4 text-violet-600" />
                    <div>
                      <p className="text-sm font-medium text-gray-600">Estado</p>
                      <p className="text-gray-900 capitalize">{orden.estado.replace('_', ' ')}</p>
                    </div>
                  </div>
                  <div className="md:col-span-3">
                    <p className="text-sm font-medium text-gray-600 mb-1">Problema Reportado</p>
                    <p className="text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-transparent p-3 rounded-md">
                      {orden.diagnostico_cliente || 'Sin descripción'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Botones de acción en modo view */}
            {currentMode === 'view' && (
              <div className="flex gap-3 justify-center">
                <Button 
                  variant="outline"
                  onClick={() => handleModalClose(false)}
                  className="flex-1 max-w-xs"
                >
                  Cerrar
                </Button>
                {(['ticket_inicial', 'recibida', 'en_diagnostico', 'cotizada', 'aprobada', 'en_progreso'].includes(orden.estado)) && (
                  <>
                    <Button 
                      variant="outline"
                      onClick={() => setShowCancelConfirm(true)}
                      className="flex-1 max-w-xs text-red-600 border-red-300 hover:bg-red-50 dark:border-0"
                    >
                      <X className="h-4 w-4 mr-2" />
                      Cancelar Orden
                    </Button>
                    <Button 
                      onClick={async () => {
                        console.log('🔄 Botón Completar Orden clickeado');
                        console.log('📋 Estado actual de showCompleteModal:', showCompleteModal);
                        console.log('📋 Orden actual:', orden);
                        try {
                          await loadOrdenCompleta();
                          console.log('✅ loadOrdenCompleta completado');
                          setShowCompleteModal(true);
                          console.log('✅ setShowCompleteModal(true) ejecutado');
                        } catch (error) {
                          console.error('❌ Error en onClick del botón Completar Orden:', error);
                        }
                      }}
                      className="bg-violet-600 hover:bg-violet-700 text-white flex-1 max-w-xs"
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Completar Orden
                    </Button>
                  </>
                )}
                {(['ticket_inicial', 'recibida', 'en_diagnostico', 'cotizada', 'aprobada', 'en_progreso'].includes(orden.estado)) && (
                  <Button 
                    onClick={async () => {
                      setCurrentMode('edit')
                      // Cargar items existentes cuando se cambia a modo edit
                      await loadExistingData(true)
                    }}
                    variant="outline"
                    className="flex-1 max-w-xs"
                  >
                    <Wrench className="h-4 w-4 mr-2" />
                    Completar Diagnóstico
                  </Button>
                )}
              </div>
            )}

            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 dark:border-b-0 border-violet-600 mx-auto"></div>
                <p className="text-gray-600 mt-2">Cargando datos...</p>
              </div>
            ) : (
              <>
                {/* Mostrar diagnóstico y recomendaciones solo en modo edit o si ya tienen datos */}
                {(currentMode === 'edit' || (diagnostico && diagnostico.trim() !== '') || (recomendaciones && recomendaciones.trim() !== '')) && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-violet-800 flex items-center gap-2">
                        <Wrench className="h-5 w-5" />
                        Diagnóstico Técnico
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <Label htmlFor="diagnostico">Diagnóstico *</Label>
                        {currentMode === 'edit' ? (
                          <Textarea
                            id="diagnostico"
                            placeholder="Describa el diagnóstico técnico del problema..."
                            value={diagnostico}
                            onChange={(e) => {
                              setDiagnostico(e.target.value)
                              setError('')
                            }}
                            rows={4}
                            className="mt-1"
                            disabled={orden.estado === 'entregado' || orden.estado === 'cancelado'}
                          />
                        ) : (
                          <p className="text-gray-700 bg-gray-50 p-3 rounded-md mt-1">{diagnostico || 'No especificado'}</p>
                        )}
                      </div>
                      <div>
                        <Label htmlFor="recomendaciones">Recomendaciones</Label>
                        {currentMode === 'edit' ? (
                          <Textarea
                            id="recomendaciones"
                            placeholder="Recomendaciones adicionales para el cliente..."
                            value={recomendaciones}
                            onChange={(e) => setRecomendaciones(e.target.value)}
                            rows={3}
                            className="mt-1"
                            disabled={orden.estado === 'entregado' || orden.estado === 'cancelado'}
                          />
                        ) : (
                          <p className="text-gray-700 bg-gray-50 p-3 rounded-md mt-1">{recomendaciones || 'No especificado'}</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Cotización - Solo mostrar en modo edit o si ya tiene items */}
                {(currentMode === 'edit' || items.length > 0) && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-violet-800 flex items-center gap-2">
                        <Calculator className="h-5 w-5" />
                        Cotización
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                    {/* Agregar nuevo item */}
                    {(orden.estado === 'pendiente' || orden.estado === 'diagnostico' || orden.estado === 'en_progreso') && (
                      <Card className="bg-gray-50">
                        <CardHeader>
                          <CardTitle className="text-sm font-medium">Agregar Item</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                            {/* Campo descripción removido - no existe en la base de datos */}
                            <div>
                              <Label htmlFor="cantidad">Cantidad</Label>
                              <Input
                                id="cantidad"
                                type="number"
                                min="1"
                                value={newItem.cantidad}
                                onChange={(e) => {
                                  const value = parseInt(e.target.value) || 1
                                  setNewItem(prev => ({ ...prev, cantidad: value }))
                                  // Limpiar error al escribir
                                  if (errors.newItemCantidad) {
                                    setErrors(prev => {
                                      const newErrors = { ...prev }
                                      delete newErrors.newItemCantidad
                                      return newErrors
                                    })
                                  }
                                }}
                                className={errors.newItemCantidad ? 'border-red-500' : ''}
                              />
                              {errors.newItemCantidad && (
                                <p className="text-red-500 text-sm mt-1">{errors.newItemCantidad}</p>
                              )}
                            </div>
                            <div>
                              <Label htmlFor="precio">Precio Unit.</Label>
                              <Input
                                id="precio"
                                type="number"
                                min="0"
                                step="0.01"
                                value={newItem.precio_unitario}
                                onChange={(e) => {
                                  const value = parseFloat(e.target.value) || 0
                                  setNewItem(prev => ({ ...prev, precio_unitario: value }))
                                  // Limpiar error al escribir
                                  if (errors.newItemPrecio) {
                                    setErrors(prev => {
                                      const newErrors = { ...prev }
                                      delete newErrors.newItemPrecio
                                      return newErrors
                                    })
                                  }
                                }}
                                className={errors.newItemPrecio ? 'border-red-500' : ''}
                              />
                              {errors.newItemPrecio && (
                                <p className="text-red-500 text-sm mt-1">{errors.newItemPrecio}</p>
                              )}
                            </div>
                            <div className="flex items-end">
                              <Button onClick={addItem} className="w-full">
                                <Plus className="h-4 w-4 mr-1" />
                                Agregar
                              </Button>
                            </div>
                          </div>
                          <div className="mt-2 text-sm text-gray-600">
                            Subtotal: S/ {(newItem.cantidad * newItem.precio_unitario).toFixed(2)}
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* Lista de items */}
                    {items.length > 0 && (
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Repuesto ID</TableHead>
                              <TableHead>Cantidad</TableHead>
                              <TableHead>Precio Unit.</TableHead>
                              <TableHead>Subtotal</TableHead>
                              {(orden.estado === 'pendiente' || orden.estado === 'diagnostico' || orden.estado === 'en_progreso') && (
                                <TableHead>Acciones</TableHead>
                              )}
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {items.map((item, index) => (
                              <TableRow key={index}>
                                <TableCell>{item.repuesto_id || 'N/A'}</TableCell>
                                <TableCell>
                                  {(orden.estado === 'pendiente' || orden.estado === 'diagnostico' || orden.estado === 'en_progreso') ? (
                                    <div>
                                      <Input
                                        type="number"
                                        min="1"
                                        value={item.cantidad}
                                        onChange={(e) => updateItemQuantity(index, parseInt(e.target.value) || 1)}
                                        className={`w-20 ${errors[`itemCantidad${index}`] ? 'border-red-500' : ''}`}
                                      />
                                      {errors[`itemCantidad${index}`] && (
                                        <p className="text-red-500 text-xs mt-1">{errors[`itemCantidad${index}`]}</p>
                                      )}
                                    </div>
                                  ) : (
                                    item.cantidad
                                  )}
                                </TableCell>
                                <TableCell>
                                  {(orden.estado === 'pendiente' || orden.estado === 'diagnostico' || orden.estado === 'en_progreso') ? (
                                    <div>
                                      <Input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={item.precio_unitario}
                                        onChange={(e) => updateItemPrice(index, parseFloat(e.target.value) || 0)}
                                        className={`w-24 ${errors[`itemPrecio${index}`] ? 'border-red-500' : ''}`}
                                      />
                                      {errors[`itemPrecio${index}`] && (
                                        <p className="text-red-500 text-xs mt-1">{errors[`itemPrecio${index}`]}</p>
                                      )}
                                    </div>
                                  ) : (
                                    `S/ ${item.precio_unitario.toFixed(2)}`
                                  )}
                                </TableCell>
                                <TableCell className="font-medium">
                                  S/ {(item.cantidad * item.precio_unitario).toFixed(2)}
                                </TableCell>
                                {(orden.estado === 'pendiente' || orden.estado === 'diagnostico' || orden.estado === 'en_progreso') && (
                                  <TableCell>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => removeItem(index)}
                                      className="text-red-600"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </TableCell>
                                )}
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}

                    {/* Total */}
                    <Separator />
                    <div className="flex justify-between items-center text-lg font-semibold">
                      <span>Total:</span>
                      <span className="text-violet-800">S/ {calculateTotal().toFixed(2)}</span>
                    </div>
                  </CardContent>
                </Card>
                )}

                {/* Botones de acción - Solo en modo edit */}
                {currentMode === 'edit' && (orden.estado === 'pendiente' || orden.estado === 'en_progreso') && (
                  <div className="flex gap-3 pt-4">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setCurrentMode('view')
                        setError('')
                      }}
                      className="flex-1"
                    >
                      Cancelar
                    </Button>
                    <Button
                      onClick={handleSaveDiagnostic}
                      disabled={saveLoading || !diagnostico.trim()}
                      className="flex-1"
                    >
                      {saveLoading ? (
                        <>
                          <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                          Guardando...
                        </>
                      ) : (
                        <>
                          <Save className="mr-2 h-4 w-4" />
                          Guardar Diagnóstico
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </>
            )}

            {/* Error Alert */}
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
          </div>
        )}
      </DialogContent>

      {/* Modal de confirmación para cancelar orden */}
      {showCancelConfirm && (
        <Dialog open={showCancelConfirm} onOpenChange={setShowCancelConfirm}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-red-800">Cancelar Orden de Trabajo</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p className="text-gray-600">
                ¿Está seguro que desea cancelar esta orden de trabajo? Esta acción no se puede deshacer.
              </p>
              <div className="flex gap-3 justify-end">
                <Button 
                  variant="outline" 
                  onClick={() => setShowCancelConfirm(false)}
                  disabled={cancelLoading}
                >
                  No, mantener
                </Button>
                <Button 
                  onClick={handleCancelOrder}
                  disabled={cancelLoading}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  {cancelLoading ? (
                    <>
                      <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Cancelando...
                    </>
                  ) : (
                    'Sí, cancelar orden'
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Modal para completar orden */}
      {(() => {
        console.log('🔄 Renderizando CompleteOrderModal con props:', {
          open: showCompleteModal,
          orden: ordenCompleta || orden,
          ordenCompleta: ordenCompleta,
          ordenOriginal: orden
        });
        return (
          <CompleteOrderModal
            open={showCompleteModal}
            onOpenChange={setShowCompleteModal}
            orden={ordenCompleta || orden}
            onSuccess={handleCompleteOrderSuccess}
          />
        );
      })()}
    </Dialog>
  )
}