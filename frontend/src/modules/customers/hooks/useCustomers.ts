import { useState, useCallback } from 'react'
import { CustomerService } from '../services/customerService'
import type { Customer, CustomerInsert, CustomerUpdate, CustomerFilters } from '../types/customer'

export const useCustomers = () => {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [totalCount, setTotalCount] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)

  const fetchCustomers = useCallback(async (page: number = 1, filters: CustomerFilters = {}) => {
    try {
      setLoading(true)
      setError(null)
      const response = await CustomerService.getCustomers(page, filters)
      setCustomers(response.data)
      setTotalCount(response.count)
      setCurrentPage(response.page)
      setTotalPages(response.totalPages)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error fetching customers')
    } finally {
      setLoading(false)
    }
  }, [])

  const createCustomer = useCallback(async (customerData: CustomerInsert): Promise<Customer | null> => {
    try {
      setLoading(true)
      setError(null)
      const newCustomer = await CustomerService.createCustomer(customerData)
      // Refresh the list
      await fetchCustomers(currentPage)
      return newCustomer
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error creating customer')
      return null
    } finally {
      setLoading(false)
    }
  }, [currentPage, fetchCustomers])

  const updateCustomer = useCallback(async (id: string, customerData: CustomerUpdate): Promise<Customer | null> => {
    try {
      setLoading(true)
      setError(null)
      const updatedCustomer = await CustomerService.updateCustomer(id, customerData)
      // Update the local state
      setCustomers(prev =>
        prev.map(customer =>
          customer.id === id ? updatedCustomer : customer
        )
      )
      return updatedCustomer
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error updating customer')
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const deleteCustomer = useCallback(async (id: string): Promise<boolean> => {
    try {
      setLoading(true)
      setError(null)
      await CustomerService.deleteCustomer(id)
      // Remove from local state
      setCustomers(prev => prev.filter(customer => customer.id !== id))
      // If current page becomes empty, go to previous page
      if (customers.length === 1 && currentPage > 1) {
        await fetchCustomers(currentPage - 1)
      } else {
        await fetchCustomers(currentPage)
      }
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error deleting customer')
      return false
    } finally {
      setLoading(false)
    }
  }, [customers.length, currentPage, fetchCustomers])

  const checkDniExists = useCallback(async (dni: string, excludeId?: string): Promise<boolean> => {
    try {
      return await CustomerService.checkDniExists(dni, excludeId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error checking DNI')
      return false
    }
  }, [])

  const searchCustomerByDni = useCallback(async (dni: string): Promise<Customer | null> => {
    try {
      setLoading(true)
      setError(null)
      const customer = await CustomerService.getCustomerByDni(dni)
      return customer
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error searching customer by DNI')
      return null
    } finally {
      setLoading(false)
    }
  }, [])
  return {
    customers,
    loading,
    error,
    totalCount,
    currentPage,
    totalPages,
    fetchCustomers,
    createCustomer,
    updateCustomer,
    deleteCustomer,
    checkDniExists,
    searchCustomerByDni,
    clearError: () => setError(null)
  }
}

export const useCustomer = (id: string) => {
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchCustomer = async () => {
    if (!id) return

    try {
      setLoading(true)
      setError(null)
      const customerData = await CustomerService.getCustomerById(id)
      setCustomer(customerData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error fetching customer')
    } finally {
      setLoading(false)
    }
  }

  return {
    customer,
    loading,
    error,
    fetchCustomer,
    clearError: () => setError(null)
  }
}