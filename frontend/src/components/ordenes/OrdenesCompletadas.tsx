import React, { useState, useEffect, useCallback, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Search, Eye, User, Car, Wrench, Calendar, FileText, Package, CheckCircle, AlertTriangle } from 'lucide-react'
import type { OrdenTrabajoConCliente } from '../../types/database'
import { ordenesTrabajoService } from '../../services/ordenesTrabajoService'
// Removed unused imports
// import { ServiciosOrdenTrabajoService } from '../../services/serviciosOrdenTrabajoService'
// import { ItemsOrdenTrabajoService } from '../../services/itemsOrdenTrabajoService'
// Removed unused toast import
import { Alert, AlertDescription } from '@/components/ui/alert'

const getStatusBadge = (estado: string) => {
  const statusConfig = {
    completada: { label: 'Completada', variant: 'default' as const, icon: CheckCircle },
    entregada: { label: 'Entregada', variant: 'secondary' as const, icon: CheckCircle },
  }

  const config = statusConfig[estado as keyof typeof statusConfig] || { label: 'Completada', variant: 'default' as const, icon: CheckCircle }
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

export const OrdenesCompletadas: React.FC = () => {
  const [ordenes, setOrdenes] = useState<OrdenTrabajoConCliente[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedOrden, setSelectedOrden] = useState<OrdenTrabajoConCliente | null>(null)
  const [detailsModalOpen, setDetailsModalOpen] = useState(false)
  const [loadingDetalles, setLoadingDetalles] = useState(false)
  
  // Estados para paginación
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize] = useState(10)
  const [totalCount, setTotalCount] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [hasNextPage, setHasNextPage] = useState(false)
  const [hasPreviousPage, setHasPreviousPage] = useState(false)

  const cargarOrdenesCompletadas = useCallback(async (pagina: number = 1, termino: string = '') => {
    try {
      setLoading(true)
      setError('')
      
      let data;
      if (termino) {
        data = await ordenesTrabajoService.buscarOrdenes(termino, pagina, pageSize)
      } else {
        data = await ordenesTrabajoService.getOrdenesCompletadas(pagina, pageSize)
      }
      
      console.log('Órdenes completadas cargadas:', data)
      setOrdenes(data.ordenes as OrdenTrabajoConCliente[])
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
      cargarOrdenesCompletadas(1, '')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // Sin dependencias para evitar re-ejecuciones

  // Efecto para búsqueda con debounce - separado de la carga inicial
  useEffect(() => {
    // Solo ejecutar búsqueda si hay un término de búsqueda
    if (searchTerm.trim() === '') return
    
    const timeoutId = setTimeout(() => {
      console.log('🔍 OrdenesCompletadas: Ejecutando búsqueda:', searchTerm)
      setCurrentPage(1) // Resetear a la primera página en búsquedas
      cargarOrdenesCompletadas(1, searchTerm)
    }, 500)

    return () => clearTimeout(timeoutId)
  }, [searchTerm, cargarOrdenesCompletadas])

  // Funciones de paginación
  const handleNextPage = () => {
    if (hasNextPage) {
      const nextPage = currentPage + 1
      setCurrentPage(nextPage)
      cargarOrdenesCompletadas(nextPage, searchTerm)
    }
  }

  const handlePreviousPage = () => {
    if (hasPreviousPage) {
      const prevPage = currentPage - 1
      setCurrentPage(prevPage)
      cargarOrdenesCompletadas(prevPage, searchTerm)
    }
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    cargarOrdenesCompletadas(page, searchTerm)
  }

  const handleVerDetalles = async (orden: OrdenTrabajoConCliente) => {
    console.log('Abriendo modal de detalles para orden:', orden.numero_orden)
    setSelectedOrden(orden)
    setDetailsModalOpen(true)
    setLoadingDetalles(true)
    
    try {
      // Obtener información completa de la orden con datos del cliente y detalles
      const ordenCompleta = await ordenesTrabajoService.getById(orden.id)
      console.log('Orden completa obtenida:', ordenCompleta)
      setSelectedOrden(ordenCompleta)
    } catch (error) {
      console.error('Error al cargar detalles completos:', error)
      // Fallback a los datos básicos si falla
      setSelectedOrden(orden)
    } finally {
      setLoadingDetalles(false)
    }
  }

  return (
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
            <CheckCircle className="h-5 w-5 text-violet-600" />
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
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Número de Orden</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Problema Reportado</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Fecha de Creación</TableHead>
                    <TableHead>Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ordenes.map((orden) => (
                    <TableRow key={orden.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-violet-600" />
                          {orden.numero_orden || orden.id.slice(0, 8)}...
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-gray-500" />
                          <span className="font-medium">{orden.clientes?.nombre_completo || orden.cliente_nombre}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="max-w-xs">
                          <p className="text-sm text-gray-900 dark:text-gray-100 truncate" title={orden.diagnostico_cliente || ''}>
                            {orden.diagnostico_cliente || 'Sin descripción'}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(orden.estado)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                          <Calendar className="h-4 w-4" />
                          {formatDate(orden.created_at)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleVerDetalles(orden)}
                            className="bg-violet-600 hover:bg-violet-700"
                          >
                            <Eye className="h-3 w-3 mr-1" />
                            Ver Detalles
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          
          {/* Paginación */}
          {!loading && ordenes.length > 0 && (
            <div className="flex items-center justify-between px-2 py-4 border-t dark:border-gray-700">
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                <span>Mostrando {((currentPage - 1) * pageSize) + 1} - {Math.min(currentPage * pageSize, totalCount)} de {totalCount} órdenes</span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePreviousPage}
                  disabled={!hasPreviousPage}
                >
                  Anterior
                </Button>
                
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const pageNumber = Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + i
                    if (pageNumber > totalPages) return null
                    
                    return (
                      <Button
                        key={pageNumber}
                        variant={pageNumber === currentPage ? "default" : "outline"}
                        size="sm"
                        onClick={() => handlePageChange(pageNumber)}
                        className={pageNumber === currentPage ? "bg-violet-600 hover:bg-violet-700" : ""}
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
                >
                  Siguiente
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Details Modal */}
      <Dialog open={detailsModalOpen} onOpenChange={setDetailsModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-violet-600" />
              Detalles de la Orden {selectedOrden?.numero_orden}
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
                      <p className="text-gray-600 dark:text-gray-300">{selectedOrden.clientes?.nombre_completo || selectedOrden.cliente_nombre}</p>
                    </div>
                    <div>
                      <span className="font-medium">Documento:</span>
                      <p className="text-gray-600 dark:text-gray-300">{selectedOrden.clientes?.numero_documento || 'No disponible'}</p>
                    </div>
                    <div>
                      <span className="font-medium">Teléfono:</span>
                      <p className="text-gray-600 dark:text-gray-300">{selectedOrden.clientes?.telefono || 'No disponible'}</p>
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
                  </CardContent>
                </Card>
              </div>

              {/* Problema y Estado */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Detalles de la Orden
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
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
                      <p className="text-gray-600 dark:text-gray-300 mt-1">{formatDate(selectedOrden.created_at)}</p>
                    </div>
                  </div>
                  {selectedOrden.total_estimado && (
                    <div>
                      <span className="font-medium">Total Estimado:</span>
                      <p className="text-2xl font-bold text-green-600 mt-1">{formatCurrency(selectedOrden.total_estimado)}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Detalles */}
              {loadingDetalles ? (
                <div className="text-center py-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-violet-600 mx-auto"></div>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">Cargando detalles...</p>
                </div>
              ) : (
                <>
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
                            <div key={index} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                              <div>
                                <p className="font-medium">{detalle.servicios?.nombre || 'Servicio'}</p>
                                <p className="text-sm text-gray-600 dark:text-gray-300">Cantidad: {detalle.cantidad}</p>
                              </div>
                              <div className="text-right">
                                <p className="font-medium">{formatCurrency(detalle.precio_unitario)}</p>
                                <p className="text-sm text-gray-600 dark:text-gray-300">Total: {formatCurrency(detalle.subtotal)}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}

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
                            <div key={index} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                              <div>
                                <p className="font-medium">{detalle.repuestos?.nombre || 'Repuesto no disponible'}</p>
                                <p className="text-sm text-gray-600 dark:text-gray-300">Cantidad: {detalle.cantidad}</p>
                                {detalle.repuestos?.codigo_parte && (
                                  <p className="text-xs text-gray-500">Parte: {detalle.repuestos.codigo_parte}</p>
                                )}
                              </div>
                              <div className="text-right">
                                <p className="font-medium">{formatCurrency(detalle.precio_unitario)}</p>
                                <p className="text-sm text-gray-600 dark:text-gray-300">Total: {formatCurrency(detalle.subtotal)}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default OrdenesCompletadas