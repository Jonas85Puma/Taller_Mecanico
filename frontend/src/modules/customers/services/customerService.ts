import { supabase } from '../../../lib/supabase'
import type { Customer, CustomerInsert, CustomerUpdate, CustomerFilters, CustomerListResponse } from '../types/customer'

const ITEMS_PER_PAGE = 10

export class CustomerService {
  // Get all customers with pagination and filters
  static async getCustomers(
    page: number = 1,
    filters: CustomerFilters = {}
  ): Promise<CustomerListResponse> {
    let query = supabase
      .from('clientes')
      .select('*', { count: 'exact' })

    // Apply search filter
    if (filters.search) {
      query = query.or(
        `nombre_completo.ilike.%${filters.search}%,numero_documento.ilike.%${filters.search}%,email.ilike.%${filters.search}%,telefono.ilike.%${filters.search}%`
      )
    }

    // Apply sorting
    const sortBy = filters.sortBy || 'created_at'
    const sortOrder = filters.sortOrder || 'desc'
    query = query.order(sortBy, { ascending: sortOrder === 'asc' })

    // Apply pagination
    const from = (page - 1) * ITEMS_PER_PAGE
    const to = from + ITEMS_PER_PAGE - 1
    query = query.range(from, to)

    const { data, error, count } = await query

    if (error) {
      throw new Error(`Error fetching customers: ${error.message}`)
    }

    const totalPages = Math.ceil((count || 0) / ITEMS_PER_PAGE)

    return {
      data: data || [],
      count: count || 0,
      page,
      totalPages
    }
  }

  // Get customer by ID
  static async getCustomerById(id: string): Promise<Customer> {
    const { data, error } = await supabase
      .from('clientes')
      .select('*')
      .eq('id', id)
      .single()

    if (error) {
      throw new Error(`Error fetching customer: ${error.message}`)
    }

    return data
  }

  // Create new customer
  static async createCustomer(customerData: CustomerInsert): Promise<Customer> {
    const { data, error } = await supabase
      .from('clientes')
      .insert(customerData)
      .select()
      .single()

    if (error) {
      throw new Error(`Error creating customer: ${error.message}`)
    }

    return data
  }

  // Update customer
  static async updateCustomer(id: string, customerData: CustomerUpdate): Promise<Customer> {
    const { data, error } = await supabase
      .from('clientes')
      .update(customerData)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      throw new Error(`Error updating customer: ${error.message}`)
    }

    return data
  }

  // Delete customer
  static async deleteCustomer(id: string): Promise<void> {
    const { error } = await supabase
      .from('clientes')
      .delete()
      .eq('id', id)

    if (error) {
      throw new Error(`Error deleting customer: ${error.message}`)
    }
  }

  // Check if DNI already exists
  static async checkDniExists(dni: string, excludeId?: string): Promise<boolean> {
    let query = supabase
      .from('clientes')
      .select('id')
      .eq('numero_documento', dni)

    if (excludeId) {
      query = query.neq('id', excludeId)
    }

    const { data, error } = await query

    if (error) {
      throw new Error(`Error checking DNI: ${error.message}`)
    }

    return (data?.length || 0) > 0
  }

  // Search customer by DNI
  static async getCustomerByDni(dni: string): Promise<Customer | null> {
    const { data, error } = await supabase
      .from('clientes')
      .select('*')
      .eq('numero_documento', dni)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        // No rows returned
        return null
      }
      throw new Error(`Error fetching customer by DNI: ${error.message}`)
    }

    return data
  }
}
