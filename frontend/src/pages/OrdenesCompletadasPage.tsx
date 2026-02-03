import { useState, useEffect, useCallback, useRef } from 'react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Search,
  FileText,
  User,
  Car,
  Wrench,
  Package,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle,
  AlertTriangle,
  Calendar,
  Eye
} from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { ordenesTrabajoService } from '@/services/ordenesTrabajoService'
import type { OrdenTrabajoConCliente } from '@/types/database'

const getStatusBadge = (estado: string) => {
  const statusConfig = {
    ticket_inicial: { label: 'Ticket Inicial', variant: 'secondary' as const, icon: Clock },
    recibida: { label: 'Recibida', variant: 'default' as const, icon: FileText },
    en_diagnostico: { label: 'En Diagnóstico', variant: 'default' as const, icon: Search },
    cotizada: { label: 'Cotizada', variant: 'default' as const, icon: FileText },
    aprobada: { label: 'Aprobada', variant: 'default' as const, icon: CheckCircle },
    en_progreso: { label: 'En Progreso', variant: 'default' as const, icon: AlertTriangle },
    completada: { label: 'Completada', variant: 'default' as const, icon: CheckCircle },
    entregada: { label: 'Entregada', variant: 'default' as const, icon: CheckCircle },
    cancelada: { label: 'Cancelada', variant: 'destructive' as const, icon: AlertTriangle }
  }

  const config = statusConfig[estado as keyof typeof statusConfig] || { label: 'Desconocido', variant: 'secondary' as const, icon: Clock }
  const Icon = config.icon

  return (
    <Badge variant={config.variant} className="flex items-center gap-1">
      <Icon className="h-3 w-3" />
      {config.label}
    </Badge>
  )
}

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('es-PE', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

const formatCurrency = (amount: number | null) => {
  if (amount === null) return 'S/ 0.00'
  return `S/ ${amount.toFixed(2)}`
}

export default function OrdenesCompletadasPage() {
  const [ordenes, setOrdenes] = useState<OrdenTrabajoConCliente[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedOrden, setSelectedOrden] = useState<OrdenTrabajoConCliente | null>(null)
  const [detailsModalOpen, setDetailsModalOpen] = useState(false)
  
  // Estados para paginación
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize] = useState(10)
  const [totalCount, setTotalCount] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [hasNextPage, setHasNextPage] = useState(false)
  const [hasPreviousPage, setHasPreviousPage] = useState(false)

  const cargarOrdenesCompletadas = useCallback(async (pagina: number = 1) => {
    setLoading(true)
    setError('')
    try {
      const data = await ordenesTrabajoService.getOrdenesCompletadas(pagina, pageSize)
      console.log('Órdenes completadas cargadas:', data)
      setOrdenes(data.ordenes)
      setTotalCount(data.total)
      setTotalPages(Math.ceil(data.total / pageSize))
      setHasNextPage(pagina < Math.ceil(data.total / pageSize))
      setHasPreviousPage(pagina > 1)
    } catch (error) {
      console.error('Error al cargar órdenes completadas:', error)
      setError('Error al cargar las órdenes completadas')
    } finally {
      setLoading(false)
    }
  }, [pageSize])

  // Control para evitar múltiples cargas iniciales
  const hasLoadedInitially = useRef(false)

  // Carga inicial - solo una vez al montar el componente
  useEffect(() => {
    if (!hasLoadedInitially.current) {
      hasLoadedInitially.current = true
      cargarOrdenesCompletadas(1)
    }
  }, [])

  // Efecto para búsqueda con debounce
  useEffect(() => {
    if (searchTerm.trim() === '') return
    
    const timeoutId = setTimeout(() => {
      console.log('🔍 OrdenesCompletadasPage: Ejecutando búsqueda:', searchTerm)
      setCurrentPage(1)
      cargarOrdenesCompletadas(1)
    }, 500)

    return () => clearTimeout(timeoutId)
  }, [searchTerm, cargarOrdenesCompletadas])

  // Funciones de paginación
  const handleNextPage = () => {
    if (hasNextPage) {
      const nextPage = currentPage + 1
      setCurrentPage(nextPage)
      cargarOrdenesCompletadas(nextPage)
    }
  }

  const handlePreviousPage = () => {
    if (hasPreviousPage) {
      const prevPage = currentPage - 1
      setCurrentPage(prevPage)
      cargarOrdenesCompletadas(prevPage)
    }
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    cargarOrdenesCompletadas(page)
  }

  const handleVerDetalles = (orden: OrdenTrabajoConCliente) => {
    console.log('🔍 Abriendo modal de detalles para orden:', orden.id)
    setSelectedOrden(orden)
    setDetailsModalOpen(true)
    
    console.log('📋 Detalles cargados desde consulta principal:', { 
      detalles: orden.ot_detalles 
    })
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-violet-800 dark:text-violet-300">Órdenes Completadas</h1>
            <p className="text-gray-600 dark:text-gray-300 mt-1">
              Historial de órdenes de trabajo completadas y entregadas
            </p>
          </div>
        </div>

        {/* Search */}
        <Card>
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Buscar por cliente, DNI, problema o ID de orden..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Error Alert */}
        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Orders Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-violet-600" />
              Lista de Órdenes Completadas
              <Badge variant="secondary" className="ml-2">
                {totalCount}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 dark:border-b-0 border-violet-600 mx-auto"></div>
                <p className="text-gray-600 dark:text-gray-300 mt-2">Cargando órdenes...</p>
              </div>
            ) : ordenes.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 dark:text-gray-300">
                  {searchTerm ? 'No se encontraron órdenes completadas que coincidan con la búsqueda' : 'No hay órdenes completadas registradas'}
                </p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Orden</TableHead>
                        <TableHead>Cliente</TableHead>
                        <TableHead>Vehículo</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead>Fecha Creación</TableHead>
                        <TableHead>Fecha Completado</TableHead>
                        <TableHead>Costo Total</TableHead>
                        <TableHead>Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ordenes.map((orden) => (
                        <TableRow key={orden.id}>
                          <TableCell className="font-medium">
                            <div className="flex flex-col">
                              <span className="text-sm font-semibold text-violet-600 dark:text-violet-400">
                                #{orden.numero_orden}
                              </span>
                              <span className="text-xs text-gray-500 dark:text-gray-400">
                                ID: {orden.id.slice(0, 8)}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-gray-400" />
                              <div className="flex flex-col">
                                <span className="font-medium text-sm">{orden.clientes?.nombre_completo || 'No disponible'}</span>
                                <span className="text-xs text-gray-500 dark:text-gray-400">{orden.clientes?.numero_documento || 'No disponible'}</span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Car className="h-4 w-4 text-gray-400" />
                              <div className="flex flex-col">
                                <span className="font-medium text-sm">{orden.vehiculos?.placa || 'No disponible'}</span>
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                  {orden.vehiculos?.marca || 'No disponible'} {orden.vehiculos?.modelo || ''}
                                </span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(orden.estado)}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-300">
                              <Calendar className="h-3 w-3" />
                              {formatDate(orden.created_at)}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-300">
                              <CheckCircle className="h-3 w-3" />
                              {formatDate(orden.updated_at)}
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="font-semibold text-green-600 dark:text-green-400">
                              {formatCurrency(orden.total_estimado)}
                            </span>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleVerDetalles(orden)}
                                className="flex items-center gap-1"
                              >
                                <Eye className="h-3 w-3" />
                                Ver Detalles
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between mt-6">
                    <div className="text-sm text-gray-600 dark:text-gray-300">
                      Mostrando {((currentPage - 1) * pageSize) + 1} a {Math.min(currentPage * pageSize, totalCount)} de {totalCount} órdenes
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handlePreviousPage}
                        disabled={!hasPreviousPage}
                        className="flex items-center gap-1"
                      >
                        <ChevronLeft className="h-4 w-4" />
                        Anterior
                      </Button>
                      
                      <div className="flex items-center gap-1">
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                          const pageNumber = i + 1
                          return (
                            <Button
                              key={pageNumber}
                              variant={currentPage === pageNumber ? "default" : "outline"}
                              size="sm"
                              onClick={() => handlePageChange(pageNumber)}
                              className="w-8 h-8 p-0"
                            >
                              {pageNumber}
                            </Button>
                          )
                        })}
                      </div>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleNextPage}
                        disabled={!hasNextPage}
                        className="flex items-center gap-1"
                      >
                        Siguiente
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Modal de Detalles */}
        <Dialog open={detailsModalOpen} onOpenChange={setDetailsModalOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-violet-600" />
                Detalles de la Orden #{selectedOrden?.numero_orden}
              </DialogTitle>
            </DialogHeader>
            
            {selectedOrden && (
              <div className="space-y-6">
                {/* Información General */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <User className="h-4 w-4" />
                        Información del Cliente
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div>
                        <span className="font-medium">Nombre:</span>
                        <p className="text-gray-600 dark:text-gray-300">{selectedOrden.clientes?.nombre_completo || 'No disponible'}</p>
                      </div>
                      <div>
                        <span className="font-medium">Número de Documento:</span>
                        <p className="text-gray-600 dark:text-gray-300">{selectedOrden.clientes?.numero_documento || 'No disponible'}</p>
                      </div>
                      <div>
                        <span className="font-medium">Teléfono:</span>
                        <p className="text-gray-600 dark:text-gray-300">{selectedOrden.clientes?.telefono || 'No disponible'}</p>
                      </div>
                      <div>
                          <span className="font-medium">Email:</span>
                          <p className="text-gray-600 dark:text-gray-300">{selectedOrden.clientes?.email || 'No disponible'}</p>
                        </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Car className="h-4 w-4" />
                        Información del Vehículo
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div>
                        <span className="font-medium">Placa:</span>
                        <p className="text-gray-600 dark:text-gray-300">{selectedOrden.vehiculos?.placa || 'No disponible'}</p>
                      </div>
                      <div>
                        <span className="font-medium">Marca:</span>
                        <p className="text-gray-600 dark:text-gray-300">{selectedOrden.vehiculos?.marca || 'No disponible'}</p>
                      </div>
                      <div>
                        <span className="font-medium">Modelo:</span>
                        <p className="text-gray-600 dark:text-gray-300">{selectedOrden.vehiculos?.modelo || 'No disponible'}</p>
                      </div>
                      <div>
                        <span className="font-medium">Año:</span>
                        <p className="text-gray-600 dark:text-gray-300">{selectedOrden.vehiculos?.anio || 'No disponible'}</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Información de la Orden */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      Información de la Orden
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <span className="font-medium">Diagnóstico Cliente:</span>
                      <p className="text-gray-600 dark:text-gray-300 mt-1">{selectedOrden.diagnostico_cliente || 'Sin descripción'}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div>
                        <span className="font-medium">Estado:</span>
                        <div className="mt-1">{getStatusBadge(selectedOrden.estado)}</div>
                      </div>
                      <div>
                        <span className="font-medium">Fecha de Creación:</span>
                        <p className="text-gray-600 dark:text-gray-300">{formatDate(selectedOrden.created_at)}</p>
                      </div>
                      <div>
                        <span className="font-medium">Fecha de Completado:</span>
                        <p className="text-gray-600 dark:text-gray-300">{formatDate(selectedOrden.updated_at)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Servicios Realizados */}
                {selectedOrden.ot_detalles && selectedOrden.ot_detalles.filter(d => d.tipo === 'servicio').length > 0 && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Wrench className="h-4 w-4" />
                        Servicios Realizados
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {selectedOrden.ot_detalles.filter(d => d.tipo === 'servicio').map((detalle, index) => (
                          <div key={index} className="border rounded-lg p-3 bg-gray-50 dark:bg-gray-800">
                            <div className="flex justify-between items-start">
                              <div className="flex-1">
                                <h4 className="font-medium text-sm">{detalle.servicios?.nombre || 'Servicio'}</h4>
                              </div>
                              <div className="text-right ml-4">
                                <p className="font-semibold text-sm">{formatCurrency(detalle.precio_unitario)}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Repuestos Utilizados */}
                {selectedOrden.ot_detalles && selectedOrden.ot_detalles.filter(d => d.tipo === 'repuesto').length > 0 && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Package className="h-4 w-4" />
                        Repuestos Utilizados
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {selectedOrden.ot_detalles.filter(d => d.tipo === 'repuesto').map((detalle, index) => (
                          <div key={index} className="border rounded-lg p-3 bg-gray-50 dark:bg-gray-800">
                            <div className="flex justify-between items-start">
                              <div className="flex-1">
                                <h4 className="font-medium text-sm">{detalle.repuestos?.nombre || `Repuesto ID: ${detalle.repuesto_id}`}</h4>
                                <p className="text-xs text-gray-600 dark:text-gray-300">Cantidad: {detalle.cantidad}</p>
                                <p className="text-xs text-gray-600 dark:text-gray-300">Precio unitario: {formatCurrency(detalle.precio_unitario)}</p>
                                {detalle.repuestos?.codigo_parte && (
                                  <p className="text-xs text-gray-600 dark:text-gray-300">Código de parte: {detalle.repuestos.codigo_parte}</p>
                                )}
                              </div>
                              <div className="text-right ml-4">
                                <p className="text-sm text-gray-600 dark:text-gray-300">Total: {formatCurrency(detalle.subtotal)}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Resumen de Costos */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      Resumen de Costos
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center py-2 border-t">
                        <span className="font-semibold text-lg">Total:</span>
                        <span className="font-bold text-lg text-green-600 dark:text-green-400">
                          {formatCurrency(selectedOrden.total_estimado)}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  )
}