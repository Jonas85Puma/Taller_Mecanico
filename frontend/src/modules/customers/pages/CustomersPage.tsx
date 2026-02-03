import { useState, useEffect } from 'react'
import { DashboardLayout } from '../../../components/layout/DashboardLayout'
import { Alert, AlertDescription } from '../../../components/ui/alert'
import { AlertCircle } from 'lucide-react'
import { CustomerList } from '../components/CustomerList'
import { useCustomers } from '../hooks/useCustomers'
import type { CustomerFilters } from '../types/customer'

export const CustomersPage = () => {
  const {
    customers,
    loading,
    error,
    totalCount,
    currentPage,
    totalPages,
    fetchCustomers,
    clearError
  } = useCustomers()

  const [filters, setFilters] = useState<CustomerFilters>({})

  // Load customers on component mount
  useEffect(() => {
    fetchCustomers(1, {})
  }, [fetchCustomers])

  // Handle filters change
  const handleFiltersChange = (newFilters: CustomerFilters) => {
    setFilters(newFilters)
    fetchCustomers(1, newFilters)
  }

  // Handle page change
  const handlePageChange = (page: number) => {
    fetchCustomers(page, filters)
  }

  // Clear error when changing views
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        clearError()
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [error, clearError])

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Gestión de Clientes</h1>
            <p className="text-gray-600 mt-1">
              Consulta y visualiza la información de tus clientes registrados
            </p>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {error}
            </AlertDescription>
          </Alert>
        )}

        {/* Main Content */}
        <div className="min-h-[600px]">
          <CustomerList
            customers={customers}
            loading={loading}
            totalCount={totalCount}
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            onSearch={handleFiltersChange}
          />
        </div>
      </div>
    </DashboardLayout>
  )
}