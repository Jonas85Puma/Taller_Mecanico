import type { Database } from '../../../types/database'

// Export types from database
export type Customer = Database['public']['Tables']['clientes']['Row']
export type CustomerInsert = Database['public']['Tables']['clientes']['Insert']
export type CustomerUpdate = Database['public']['Tables']['clientes']['Update']

// Additional types for the customer module
export interface CustomerFormData {
  nombre_completo: string
  tipo_documento?: string
  numero_documento: string
  telefono?: string
  email?: string
  direccion?: string
  notas?: string
}

export interface CustomerFilters {
  search?: string
  sortBy?: 'nombre_completo' | 'numero_documento' | 'email' | 'created_at'
  sortOrder?: 'asc' | 'desc'
}

export interface CustomerListResponse {
  data: Customer[]
  count: number
  page: number
  totalPages: number
}

// Helper function to get full name from customer data
export const getCustomerFullName = (customer: Customer): string => {
  return customer.nombre_completo;
};

// Extended customer type with computed full_name
export interface CustomerWithFullName extends Customer {
  full_name: string
}
