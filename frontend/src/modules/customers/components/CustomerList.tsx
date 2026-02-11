import React, { useState } from 'react'
import { Button } from '../../../components/ui/button'
import { Input } from '../../../components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table'

import {
  Search,
  Eye,
  ChevronLeft,
  ChevronRight,
  Loader2,
  User
} from 'lucide-react'
import type { Customer, CustomerFilters } from '../types/customer'
import { getCustomerFullName } from '../types/customer'
import { ClienteDetalleModal } from '../../../components/modals/ClienteDetalleModal'

interface CustomerListProps {
  customers: Customer[]
  loading: boolean
  totalCount: number
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  onSearch: (filters: CustomerFilters) => void
}

export const CustomerList: React.FC<CustomerListProps> = ({
  customers,
  loading,
  totalCount,
  currentPage,
  totalPages,
  onPageChange,
  onSearch
}) => {
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  const handleViewCustomer = (customer: Customer) => {
    setSelectedCustomer(customer)
    setModalOpen(true)
  }
  const [searchTerm, setSearchTerm] = useState('')

  const handleSearch = () => {
    onSearch({
      search: searchTerm,
      sortBy: 'created_at',
      sortOrder: 'desc'
    })
  }



  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  return (
    <>
      <div className="space-y-6">
        {/* Search and Filters Card */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Buscar por nombre, documento..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  className="pl-9"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Table Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-violet-800 flex items-center gap-2">
                <User className="h-5 w-5" />
                Lista de Clientes
                <span className="ml-2 inline-flex items-center justify-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-800">
                  {totalCount}
                </span>
              </CardTitle>
            </div>
          </CardHeader>

          <CardContent>
            {/* Table */}
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nombre Completo</TableHead>
                    <TableHead>Documento</TableHead>
                    <TableHead>Teléfono</TableHead>
                    <TableHead>Correo</TableHead>
                    <TableHead>Fecha Registro</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin mx-auto text-violet-600" />
                        <p className="mt-2 text-gray-500">Cargando clientes...</p>
                      </TableCell>
                    </TableRow>
                  ) : customers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8">
                        <User className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                        <p className="text-gray-500 font-medium">No se encontraron clientes</p>
                        <p className="text-gray-400 text-sm">Intenta con otros términos de búsqueda</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    customers.map((customer) => (
                      <TableRow key={customer.id} className="hover:bg-violet-50/50 transition-colors">
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <div className="h-8 w-8 rounded-full bg-violet-100 flex items-center justify-center text-violet-700 font-bold text-xs">
                              {customer.nombre_completo.charAt(0)}
                            </div>
                            {getCustomerFullName(customer)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="inline-flex items-center px-2 py-1 rounded-md bg-slate-100 text-xs font-medium text-slate-700 font-mono">
                            {customer.numero_documento || '-'}
                          </span>
                        </TableCell>
                        <TableCell className="text-gray-600">{customer.telefono || '-'}</TableCell>
                        <TableCell className="text-gray-600 max-w-xs truncate">{customer.email || '-'}</TableCell>
                        <TableCell className="text-gray-500 text-sm">{formatDate(customer.created_at)}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewCustomer(customer)}
                            className="text-violet-600 hover:text-violet-700 hover:bg-violet-50 border-violet-200"
                          >
                            <Eye className="h-3 w-3 mr-1" />
                            Detalles
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-4 pt-4 border-t">
                <div className="text-sm text-gray-500">
                  Página <span className="font-medium text-gray-900">{currentPage}</span> de <span className="font-medium text-gray-900">{totalPages}</span>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={currentPage === 1 || loading}
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Anterior
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={currentPage === totalPages || loading}
                  >
                    Siguiente
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <ClienteDetalleModal
        cliente={selectedCustomer}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </>
  )
}