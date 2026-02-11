import { supabase } from '../lib/supabase';
import type { Database } from '../types/database';

type VehiculoInsert = Database['public']['Tables']['vehiculos']['Insert'];
type VehiculoUpdate = Database['public']['Tables']['vehiculos']['Update'];

export class VehiculosService {
  // Obtener vehículos con paginación y filtros
  static async getVehiculos(
    page: number = 1,
    limit: number = 10,
    filters: { search?: string; sortBy?: string; sortOrder?: 'asc' | 'desc' } = {}
  ) {
    let query = supabase
      .from('vehiculos')
      .select(`
        *,
        vehiculo_clientes!inner (
          es_actual,
          cliente:clientes (
            id,
            nombre_completo,
            numero_documento,
            tipo_documento
          )
        )
      `, { count: 'exact' });

    // Filtrar por búsqueda global (placa, marca, modelo o cliente)
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      // Nota: La búsqueda en relaciones anidadas es compleja en Supabase plano.
      // Aquí buscamos por campos directos del vehículo. Si se requiere buscar por cliente,
      // se necesitaría un enfoque diferente o una función RPC.
      query = query.or(`placa.ilike.%${searchTerm}%,marca.ilike.%${searchTerm}%,modelo.ilike.%${searchTerm}%`);
    }

    // Ordenamiento
    const sortBy = filters.sortBy || 'created_at';
    const sortOrder = filters.sortOrder || 'desc';
    query = query.order(sortBy, { ascending: sortOrder === 'asc' });

    // Paginación
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;

    if (error) throw error;

    // Transformar datos
    const vehiculos = (data || []).map(v => ({
      ...v,
      // Extraer el cliente actual de la relación
      cliente: (v.vehiculo_clientes as any[])?.[0]?.cliente || null
    }));

    return {
      data: vehiculos,
      count: count || 0,
      page,
      totalPages: Math.ceil((count || 0) / limit)
    };
  }

  // Obtener todos los vehículos (legacy/dropdowns)
  static async getAll() {
    const { data, error } = await supabase
      .from('vehiculos')
      .select(`
        *,
        vehiculo_clientes (
          es_actual,
          relacion,
          clientes (
            id,
            nombre_completo,
            numero_documento,
            tipo_documento
          )
        )
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Transformar datos para aplanar la relación si es necesario para el frontend
    return (data || []).map(v => ({
      ...v,
      cliente: (v.vehiculo_clientes as any[])?.find((vc: any) => vc.es_actual)?.clientes || null
    }));
  }

  // Obtener vehículo por ID
  static async getById(id: string) {
    const { data, error } = await supabase
      .from('vehiculos')
      .select(`
        *,
        vehiculo_clientes (
          es_actual,
          relacion,
          clientes (
            id,
            nombre_completo,
            numero_documento,
            tipo_documento
          )
        )
      `)
      .eq('id', id)
      .single();

    if (error) throw error;

    // Extraer cliente actual
    const vehiculo = {
      ...data,
      cliente: (data.vehiculo_clientes as any[])?.find((vc: any) => vc.es_actual)?.clientes || null
    };

    return vehiculo;
  }

  // Obtener vehículos de un cliente
  static async getByClienteId(clienteId: string) {
    const { data, error } = await supabase
      .from('vehiculo_clientes')
      .select(`
        vehiculos (*)
      `)
      .eq('cliente_id', clienteId)
      .eq('es_actual', true);

    if (error) throw error;

    // Mapear para devolver solo los vehículos
    return (data || []).map((item: any) => item.vehiculos);
  }


  // Obtener vehículo por placa
  static async getByPlaca(placa: string) {
    const { data, error } = await supabase
      .from('vehiculos')
      .select(`
  *,
  vehiculo_clientes(
    es_actual,
    clientes(
      id,
      nombre_completo,
      numero_documento,
      tipo_documento
    )
  )
    `)
      .eq('placa', placa)
      .single();

    if (error) throw error;
    if (!data) return null;

    return {
      ...data,
      cliente: (data.vehiculo_clientes as any[])?.find((vc: any) => vc.es_actual)?.clientes || null
    };
  }

  // Crear nuevo vehículo
  static async create(vehiculo: VehiculoInsert) {
    const { data, error } = await supabase
      .from('vehiculos')
      .insert(vehiculo)
      .select(`
  *,
  vehiculo_clientes(
    clientes(
      id,
      nombre_completo,
      numero_documento,
      tipo_documento
    )
  )
    `)
      .single();

    if (error) throw error;
    if (!data) return null;

    return {
      ...data,
      cliente: (data.vehiculo_clientes as any[])?.find((vc: any) => vc.es_actual)?.clientes || null
    };
  }

  // Actualizar vehículo
  static async update(id: string, updates: VehiculoUpdate) {
    const { data, error } = await supabase
      .from('vehiculos')
      .update(updates)
      .eq('id', id)
      .select(`
  *,
  vehiculo_clientes(
    clientes(
      id,
      nombre_completo,
      numero_documento,
      tipo_documento
    )
  )
    `)
      .single();

    if (error) throw error;
    if (!data) return null;

    return {
      ...data,
      cliente: (data.vehiculo_clientes as any[])?.find((vc: any) => vc.es_actual)?.clientes || null
    };
  }

  // Eliminar vehículo
  static async delete(id: string) {
    const { error } = await supabase
      .from('vehiculos')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return true;
  }

  // Buscar vehículos por marca o modelo
  static async searchByMarcaModelo(searchTerm: string) {
    const { data, error } = await supabase
      .from('vehiculos')
      .select(`
  *,
  vehiculo_clientes(
    es_actual,
    clientes(
      id,
      nombre_completo,
      numero_documento,
      tipo_documento
    )
  )
    `)
      .or(`marca.ilike.% ${searchTerm}%, modelo.ilike.% ${searchTerm}%, placa.ilike.% ${searchTerm}% `)
      .order('marca', { ascending: true });

    if (error) throw error;

    return (data || []).map(v => ({
      ...v,
      cliente: (v.vehiculo_clientes as any[])?.find((vc: any) => vc.es_actual)?.clientes || null
    }));
  }
}