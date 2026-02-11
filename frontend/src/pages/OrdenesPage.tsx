import React, { useState, useEffect, useCallback, useRef } from 'react'
import { DashboardLayout } from '../components/layout/DashboardLayout'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Badge } from '../components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table'
import {
  Search,
  FileText,
  Calendar,
  User,
  Clock,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react'
import { Alert, AlertDescription } from '../components/ui/alert'
import { DiagnosticModal } from '../components/modals/DiagnosticModal'
import { ordenesTrabajoService } from '../services/ordenesTrabajoService'
import type { OrdenTrabajoConCliente } from '../types/database'

const getStatusBadge = (estado: string) => {
  const statusConfig = {
    pendiente: { label: 'Pendiente', variant: 'secondary' as const, icon: Clock },
    ticket_inicial: { label: 'Ticket Inicial', variant: 'secondary' as const, icon: Clock },
    recibida: { label: 'Recibida', variant: 'default' as const, icon: FileText },
    diagnostico: { label: 'En Diagnóstico', variant: 'default' as const, icon: Search },
    en_diagnostico: { label: 'En Diagnóstico', variant: 'default' as const, icon: Search },
    presupuestado: { label: 'Presupuestado', variant: 'default' as const, icon: FileText },
    cotizada: { label: 'Cotizada', variant: 'default' as const, icon: FileText },
    aprobada: { label: 'Aprobada', variant: 'default' as const, icon: CheckCircle },
    en_progreso: { label: 'En Progreso', variant: 'default' as const, icon: AlertTriangle },
    completada: { label: 'Completada', variant: 'default' as const, icon: CheckCircle },
    listo: { label: 'Listo para Entrega', variant: 'default' as const, icon: CheckCircle },
    entregado: { label: 'Entregado', variant: 'default' as const, icon: CheckCircle },
    cancelado: { label: 'Cancelado', variant: 'destructive' as const, icon: AlertTriangle }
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



export const OrdenesPage: React.FC = () => {
  const [ordenes, setOrdenes] = useState<OrdenTrabajoConCliente[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedOrden, setSelectedOrden] = useState<OrdenTrabajoConCliente | null>(null)
  const [diagnosticModalOpen, setDiagnosticModalOpen] = useState(false)

  // Estados para paginación
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize] = useState(10)
  const [totalCount, setTotalCount] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [hasNextPage, setHasNextPage] = useState(false)
  const [hasPreviousPage, setHasPreviousPage] = useState(false)

  const cargarOrdenes = useCallback(async (pagina: number = 1, termino: string = '') => {
    try {
      setLoading(true)
      setError('')

      const data = await ordenesTrabajoService.buscarOrdenes(termino, pagina, pageSize)
      console.log('Órdenes cargadas:', data)
      setOrdenes(data.ordenes)
      setTotalCount(data.total)
      setTotalPages(Math.ceil(data.total / pageSize))
      setHasNextPage(pagina < Math.ceil(data.total / pageSize))
      setHasPreviousPage(pagina > 1)
    } catch (error) {
      console.error('Error al cargar órdenes:', error)
      setError('Error al cargar las órdenes de trabajo')
    } finally {
      setLoading(false)
    }
  }, [pageSize])

  // Control para evitar múltiples cargas iniciales
  const hasLoadedInitially = useRef(false)

  // Carga inicial - solo una vez al montar el componente
  // Nota: Intencionalmente omitimos 'cargarOrdenes' de las dependencias para evitar
  // cargas duplicadas causadas por re-renderizados del AuthContext. Esto es seguro
  // porque usamos useRef para garantizar que solo se ejecute una vez.
  useEffect(() => {
    if (!hasLoadedInitially.current) {
      hasLoadedInitially.current = true
      cargarOrdenes(1, '')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // Sin dependencias para evitar re-ejecuciones por cambios del AuthContext

  // Efecto para búsqueda con debounce - separado de la carga inicial
  useEffect(() => {
    // Solo ejecutar búsqueda si hay un término de búsqueda
    if (searchTerm.trim() === '') return

    const timeoutId = setTimeout(() => {
      console.log('🔍 OrdenesPage: Ejecutando búsqueda:', searchTerm)
      setCurrentPage(1) // Resetear a la primera página en búsquedas
      cargarOrdenes(1, searchTerm)
    }, 500)

    return () => clearTimeout(timeoutId)
  }, [searchTerm, cargarOrdenes])

  // Funciones de paginación
  const handleNextPage = () => {
    if (hasNextPage) {
      const nextPage = currentPage + 1
      setCurrentPage(nextPage)
      cargarOrdenes(nextPage, searchTerm)
    }
  }

  const handlePreviousPage = () => {
    if (hasPreviousPage) {
      const prevPage = currentPage - 1
      setCurrentPage(prevPage)
      cargarOrdenes(prevPage, searchTerm)
    }
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    cargarOrdenes(page, searchTerm)
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-violet-800">Órdenes de Trabajo Activas</h1>
            <p className="text-gray-600 mt-1">
              Gestiona y da seguimiento a las órdenes de trabajo del taller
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
              Lista de Órdenes
              <Badge variant="secondary" className="ml-2">
                {totalCount}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 dark:border-b-0 border-violet-600 mx-auto"></div>
                <p className="text-gray-600 mt-2">Cargando órdenes...</p>
              </div>
            ) : ordenes.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">
                  {searchTerm ? 'No se encontraron órdenes activas que coincidan con la búsqueda' : 'No hay órdenes de trabajo activas registradas'}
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
                            <span className="font-medium">{orden.cliente_nombre || 'Cliente no disponible'}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="max-w-xs">
                            <p className="text-sm text-gray-900 truncate" title={orden.diagnostico_cliente || ''}>
                              {orden.diagnostico_cliente || 'Sin descripción'}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(orden.estado)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <Calendar className="h-4 w-4" />
                            {formatDate(orden.created_at)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => {
                                setSelectedOrden(orden)
                                setDiagnosticModalOpen(true)
                              }}
                              className="bg-violet-600 hover:bg-violet-700"
                            >
                              <FileText className="h-3 w-3 mr-1" />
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
              <div className="flex items-center justify-between px-2 py-4 border-t dark:border-t-0">
                <div className="flex items-center gap-2 text-sm text-gray-600">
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

        {/* Diagnostic Modal */}
        {selectedOrden && (
          <DiagnosticModal
            open={diagnosticModalOpen}
            onOpenChange={(open) => {
              setDiagnosticModalOpen(open)
              if (!open) {
                setSelectedOrden(null)
              }
            }}
            orden={selectedOrden}
            onDiagnosticComplete={() => {
              setDiagnosticModalOpen(false)
              setSelectedOrden(null)
              cargarOrdenes(currentPage, searchTerm)
            }}
          />
        )}
      </div>
    </DashboardLayout>
  )
}