import React, { useState, useEffect, useCallback } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog'
import { Button } from '../../../components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card'
import { Badge } from '../../../components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table'
import { Input } from '../../../components/ui/input'
import { Label } from '../../../components/ui/label'
import { Textarea } from '../../../components/ui/textarea'
import {
  User,
  IdCard,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Car,
  FileText,
  Loader2,
  Eye,
  Edit,
  X
} from 'lucide-react'
import type { Customer } from '../types/customer'
import { getCustomerFullName } from '../types/customer'
import { type OrdenTrabajoConCliente, ordenesTrabajoService } from '../../../services/ordenesTrabajoService'

interface CustomerDetailModalProps {
  customer: Customer | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export const CustomerDetailModal: React.FC<CustomerDetailModalProps> = ({
  customer,
  open,
  onOpenChange
}) => {
  const [ordenes, setOrdenes] = useState<OrdenTrabajoConCliente[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedOrden, setSelectedOrden] = useState<OrdenTrabajoConCliente | null>(null)
  const [showDetalleModal, setShowDetalleModal] = useState(false)
  const [showCompletarModal, setShowCompletarModal] = useState(false)
  const [completarLoading, setCompletarLoading] = useState(false)
  const [formData, setFormData] = useState({
    placa: '',
    marca: '',
    modelo: '',
    anio: '',
    diagnostico: '',
    trabajos_realizados: '',
    observaciones: '',
    recomendaciones: '',
    costo_total: '',
    mecanico_asignado: ''
  })

  const loadOrdenes = useCallback(async () => {
    if (!customer) return
    
    setLoading(true)
    try {
      const data = await ordenesTrabajoService.buscarOrdenesPorCliente(customer.id)
      setOrdenes(data || [])
    } catch (error) {
      console.error('Error al cargar órdenes:', error)
      setOrdenes([])
    } finally {
      setLoading(false)
    }
  }, [customer])

  useEffect(() => {
    if (customer && open) {
      loadOrdenes()
    }
  }, [customer, open, loadOrdenes])

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'No disponible'
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }



  const handleVerDetalle = (orden: OrdenTrabajoConCliente) => {
    setSelectedOrden(orden)
    setShowDetalleModal(true)
  }

  const handleCompletarOrden = () => {
    if (selectedOrden) {
      // Pre-llenar datos existentes del vehículo si existen
      setFormData({
        placa: selectedOrden.vehiculos?.placa || '',
        marca: selectedOrden.vehiculos?.marca || '',
        modelo: selectedOrden.vehiculos?.modelo || '',
        anio: selectedOrden.vehiculos?.anio?.toString() || '',
        diagnostico: '',
        trabajos_realizados: '',
        observaciones: '',
        recomendaciones: '',
        costo_total: selectedOrden.total_estimado?.toString() || '',
        mecanico_asignado: ''
      })
      setShowCompletarModal(true)
    }
  }

  const handleCompletarSubmit = async () => {
    if (!selectedOrden) return;
    
    // Validaciones básicas
    if (!formData.placa?.trim()) {
      alert('La placa del vehículo es requerida');
      return;
    }
    
    if (!formData.marca?.trim()) {
      alert('La marca del vehículo es requerida');
      return;
    }
    
    if (!formData.modelo?.trim()) {
      alert('El modelo del vehículo es requerido');
      return;
    }
    
    if (!formData.diagnostico?.trim()) {
      alert('El diagnóstico es requerido');
      return;
    }
    
    if (!formData.trabajos_realizados?.trim()) {
      alert('Los trabajos realizados son requeridos');
      return;
    }
    
    setCompletarLoading(true);
    try {
      // Actualizar la orden usando el servicio
      await ordenesTrabajoService.actualizarOrden(selectedOrden.id, {
        diagnostico_tecnico: formData.diagnostico,
        total_estimado: formData.costo_total ? parseFloat(formData.costo_total) : 0,
        estado: 'entregado'
      });
      
      console.log('✅ Orden completada exitosamente');
      
      // Recargar órdenes
      await loadOrdenes();
      
      // Cerrar modales
      setShowCompletarModal(false);
      setShowDetalleModal(false);
      setSelectedOrden(null);
      
      // Limpiar formulario
      setFormData({
        placa: '',
        marca: '',
        modelo: '',
        anio: '',
        diagnostico: '',
        trabajos_realizados: '',
        observaciones: '',
        recomendaciones: '',
        costo_total: '',
        mecanico_asignado: ''
      });
    } catch (error) {
      console.error('💥 Error al completar orden:', error);
      alert('Error al completar la orden. Por favor, inténtelo de nuevo.');
    } finally {
      setCompletarLoading(false);
    }
  }

  const getEstadoBadge = (estado: string) => {
    const variants: Record<string, string> = {
      'pendiente': 'bg-yellow-100 text-yellow-800',
      'diagnostico': 'bg-blue-100 text-blue-800',
      'presupuestado': 'bg-indigo-100 text-indigo-800',
      'aprobado': 'bg-cyan-100 text-cyan-800',
      'en_progreso': 'bg-orange-100 text-orange-800',
      'control_calidad': 'bg-teal-100 text-teal-800',
      'listo': 'bg-emerald-100 text-emerald-800',
      'entregado': 'bg-green-100 text-green-800',
      'cancelado': 'bg-red-100 text-red-800'
    }
    
    const labels: Record<string, string> = {
      'pendiente': 'Pendiente',
      'diagnostico': 'En Diagnóstico',
      'presupuestado': 'Presupuestado',
      'aprobado': 'Aprobado',
      'en_progreso': 'En Progreso',
      'control_calidad': 'Control de Calidad',
      'listo': 'Listo para Entrega',
      'entregado': 'Entregado',
      'cancelado': 'Cancelado'
    }

    return (
      <Badge className={variants[estado] || 'bg-gray-100 text-gray-800'}>
        {labels[estado] || estado}
      </Badge>
    )
  }

  const InfoItem: React.FC<{
    icon: React.ReactNode
    label: string
    value: string | null
    fallback?: string
  }> = ({ icon, label, value, fallback = 'No especificado' }) => (
    <div className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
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

  if (!customer) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-violet-800">
            Detalles del Cliente
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Información Personal */}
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
                  icon={<User className="h-4 w-4" />}
                  label="Nombre Completo"
                  value={getCustomerFullName(customer)}
                />
                <InfoItem
                  icon={<IdCard className="h-4 w-4" />}
                  label="DNI"
                  value={customer.numero_documento}
                />
                <InfoItem
                  icon={<Phone className="h-4 w-4" />}
                  label="Teléfono"
                  value={customer.telefono}
                />
                <InfoItem
                  icon={<Mail className="h-4 w-4" />}
                  label="Correo"
                  value={customer.email}
                />
              </div>
              
              {customer.direccion && (
                <div className="mt-4">
                  <InfoItem
                    icon={<MapPin className="h-4 w-4" />}
                    label="Dirección"
                    value={customer.direccion}
                  />
                </div>
              )}

              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <InfoItem
                  icon={<Calendar className="h-4 w-4" />}
                  label="Fecha de Registro"
                  value={formatDate(customer.created_at)}
                />
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-gray-600">Estado:</span>
                  <Badge className="bg-green-100 text-green-800">
                    Activo
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Historial de Órdenes */}
          <Card>
            <CardHeader>
              <CardTitle className="text-violet-800 flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Historial de Órdenes de Trabajo
                <Badge variant="secondary" className="ml-2">
                  {ordenes.length}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-violet-600" />
                  <span className="ml-2 text-gray-600">Cargando órdenes...</span>
                </div>
              ) : ordenes.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No hay órdenes de trabajo registradas</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>N° Orden</TableHead>
                        <TableHead>Problema</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead>Fecha Ingreso</TableHead>
                        <TableHead>Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ordenes.map((orden) => (
                        <TableRow key={orden.id}>
                          <TableCell className="font-medium">
                            {orden.numero_orden}
                          </TableCell>
                          <TableCell>
                            <p className="max-w-xs truncate" title={orden.diagnostico_cliente || ''}>
                              {orden.diagnostico_cliente || 'Sin descripción'}
                            </p>
                          </TableCell>
                          <TableCell>
                            {getEstadoBadge(orden.estado)}
                          </TableCell>
                          <TableCell>
                            {formatDate(orden.created_at)}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-blue-600 hover:text-blue-800"
                              onClick={() => handleVerDetalle(orden)}
                            >
                              <Eye className="h-4 w-4" />
                              Ver
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </DialogContent>
      
      {/* Modal de Detalles de Orden */}
      <Dialog open={showDetalleModal} onOpenChange={setShowDetalleModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-violet-800 flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Detalles de la Orden #{selectedOrden?.numero_orden}
            </DialogTitle>
          </DialogHeader>
          
          {selectedOrden && (
            <div className="space-y-6">
              {/* Información del Cliente */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-violet-800 flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Información del Cliente
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <InfoItem
                      icon={<User className="h-4 w-4" />}
                      label="Nombre Completo"
                      value={customer?.nombre_completo || ''}
                    />
                    <InfoItem
                      icon={<IdCard className="h-4 w-4" />}
                      label="Documento"
                      value={customer?.numero_documento || ''}
                    />
                    <InfoItem
                      icon={<Phone className="h-4 w-4" />}
                      label="Teléfono"
                      value={customer?.telefono || ''}
                    />
                    <InfoItem
                      icon={<Mail className="h-4 w-4" />}
                      label="Correo"
                      value={customer?.email || ''}
                    />
                  </div>
                </CardContent>
              </Card>
              
              {/* Detalles de la Orden */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-violet-800 flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Detalles de la Orden
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <InfoItem
                      icon={<FileText className="h-4 w-4" />}
                      label="Número de Orden"
                      value={selectedOrden.numero_orden.toString()}
                    />
                    <InfoItem
                      icon={<Calendar className="h-4 w-4" />}
                      label="Fecha de Creación"
                      value={formatDate(selectedOrden.created_at)}
                    />
                  </div>
                  <div className="mt-4">
                    <InfoItem
                      icon={<FileText className="h-4 w-4" />}
                      label="Diagnóstico Cliente"
                      value={selectedOrden.diagnostico_cliente}
                    />
                  </div>
                  <div className="mt-4 flex items-center gap-4">
                    <span className="text-sm font-medium text-gray-600">Estado:</span>
                    {getEstadoBadge(selectedOrden.estado)}
                  </div>
                </CardContent>
              </Card>
              
              {/* Botón Completar */}
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setShowDetalleModal(false)}
                >
                  Cerrar
                </Button>
                <Button
                  onClick={handleCompletarOrden}
                  className="bg-violet-600 hover:bg-violet-700"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Completar Orden
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      
      {/* Modal de Completar Orden */}
      <Dialog open={showCompletarModal} onOpenChange={setShowCompletarModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-violet-800 flex items-center gap-2">
              <Edit className="h-5 w-5" />
              Completar Orden #{selectedOrden?.numero_orden}
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6">
            {/* Información del Vehículo */}
            <Card>
              <CardHeader>
                <CardTitle className="text-violet-800 flex items-center gap-2">
                  <Car className="h-5 w-5" />
                  Información del Vehículo
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="placa">Placa</Label>
                    <Input
                      id="placa"
                      value={formData.placa}
                      onChange={(e) => setFormData({...formData, placa: e.target.value})}
                      placeholder="ABC-123"
                    />
                  </div>
                  <div>
                    <Label htmlFor="marca">Marca</Label>
                    <Input
                      id="marca"
                      value={formData.marca}
                      onChange={(e) => setFormData({...formData, marca: e.target.value})}
                      placeholder="Toyota"
                    />
                  </div>
                  <div>
                    <Label htmlFor="modelo">Modelo</Label>
                    <Input
                      id="modelo"
                      value={formData.modelo}
                      onChange={(e) => setFormData({...formData, modelo: e.target.value})}
                      placeholder="Corolla"
                    />
                  </div>
                  <div>
                    <Label htmlFor="anio">Año</Label>
                    <Input
                      id="anio"
                      type="number"
                      value={formData.anio}
                      onChange={(e) => setFormData({...formData, anio: e.target.value})}
                      placeholder="2020"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            {/* Diagnóstico y Trabajos */}
            <Card>
              <CardHeader>
                <CardTitle className="text-violet-800 flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Diagnóstico y Trabajos
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="diagnostico">Diagnóstico</Label>
                    <Textarea
                      id="diagnostico"
                      value={formData.diagnostico}
                      onChange={(e) => setFormData({...formData, diagnostico: e.target.value})}
                      placeholder="Descripción del diagnóstico realizado..."
                      rows={3}
                    />
                  </div>
                  <div>
                    <Label htmlFor="trabajos_realizados">Trabajos Realizados</Label>
                    <Textarea
                      id="trabajos_realizados"
                      value={formData.trabajos_realizados}
                      onChange={(e) => setFormData({...formData, trabajos_realizados: e.target.value})}
                      placeholder="Detalle de los trabajos realizados..."
                      rows={3}
                    />
                  </div>
                  <div>
                    <Label htmlFor="observaciones">Observaciones</Label>
                    <Textarea
                      id="observaciones"
                      value={formData.observaciones}
                      onChange={(e) => setFormData({...formData, observaciones: e.target.value})}
                      placeholder="Observaciones adicionales..."
                      rows={2}
                    />
                  </div>
                  <div>
                    <Label htmlFor="recomendaciones">Recomendaciones</Label>
                    <Textarea
                      id="recomendaciones"
                      value={formData.recomendaciones}
                      onChange={(e) => setFormData({...formData, recomendaciones: e.target.value})}
                      placeholder="Recomendaciones para el cliente..."
                      rows={2}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            {/* Información Adicional */}
            <Card>
              <CardHeader>
                <CardTitle className="text-violet-800 flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Información Adicional
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="costo_total">Costo Total (S/)</Label>
                    <Input
                      id="costo_total"
                      type="number"
                      step="0.01"
                      value={formData.costo_total}
                      onChange={(e) => setFormData({...formData, costo_total: e.target.value})}
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <Label htmlFor="mecanico_asignado">Mecánico Asignado</Label>
                    <Input
                      id="mecanico_asignado"
                      value={formData.mecanico_asignado}
                      onChange={(e) => setFormData({...formData, mecanico_asignado: e.target.value})}
                      placeholder="Nombre del mecánico"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            {/* Botones de Acción */}
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setShowCompletarModal(false)}
                disabled={completarLoading}
              >
                <X className="h-4 w-4 mr-2" />
                Cancelar
              </Button>
              <Button
                onClick={handleCompletarSubmit}
                disabled={completarLoading}
                className="bg-violet-600 hover:bg-violet-700"
              >
                {completarLoading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Edit className="h-4 w-4 mr-2" />
                )}
                {completarLoading ? 'Guardando...' : 'Completar Orden'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  )
}