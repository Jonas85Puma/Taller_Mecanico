import { supabase } from '../lib/supabase';
import type { Database } from '../types/database';

type VehiculoInsert = Database['public']['Tables']['vehiculos']['Insert'];
type VehiculoUpdate = Database['public']['Tables']['vehiculos']['Update'];

export class VehiculosService {
  // Obtener todos los vehículos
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
            tipo_documento,
            telefono,
            email
          )
        )
      `)
      .eq('id', id)
      .single();
    
    if (error) throw error;
    if (!data) return null;
    
    return {
      ...data,
      cliente: (data.vehiculo_clientes as any[])?.find((vc: any) => vc.es_actual)?.clientes || null
    };
  }

  // Obtener vehículos por cliente
  static async getByClienteId(clienteId: string) {
    const { data, error } = await supabase
      .from('vehiculo_clientes')
      .select(`
        vehiculo_id,
        vehiculos (*)
      `)
      .eq('cliente_id', clienteId)
      .eq('es_actual', true);
    
    if (error) throw error;
    return (data || []).map((d: any) => d.vehiculos);
  }

  // Obtener vehículo por placa
  static async getByPlaca(placa: string) {
    const { data, error } = await supabase
      .from('vehiculos')
      .select(`
        *,
        vehiculo_clientes (
          es_actual,
          clientes (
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
        vehiculo_clientes (
          clientes (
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
        vehiculo_clientes (
          clientes (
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
        vehiculo_clientes (
          es_actual,
          clientes (
            id,
            nombre_completo,
            numero_documento,
            tipo_documento
          )
        )
      `)
      .or(`marca.ilike.%${searchTerm}%,modelo.ilike.%${searchTerm}%,placa.ilike.%${searchTerm}%`)
      .order('marca', { ascending: true });
    
    if (error) throw error;
    
    return (data || []).map(v => ({
      ...v,
      cliente: (v.vehiculo_clientes as any[])?.find((vc: any) => vc.es_actual)?.clientes || null
    }));
  }
}