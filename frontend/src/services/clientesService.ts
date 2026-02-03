import { supabase } from '../lib/supabase';
import type { Database } from '../types/database';

type ClienteInsert = Database['public']['Tables']['clientes']['Insert'];
type ClienteUpdate = Database['public']['Tables']['clientes']['Update'];

export class ClientesService {
  // Obtener todos los clientes
  static async getAll() {
    const { data, error } = await supabase
      .from('clientes')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data;
  }

  // Obtener cliente por ID
  static async getById(id: string) {
    const { data, error } = await supabase
      .from('clientes')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  }

  // Obtener cliente por DNI
  static async getByDni(dni: string) {
    console.log('ClientesService.getByDni - Iniciando búsqueda para DNI:', dni);
    
    try {
      const { data, error } = await supabase
        .from('clientes')
        .select('*')
        .eq('numero_documento', dni)
        .single();
      
      if (error) {
        if (error.code === 'PGRST116') {
          return null;
        }
        throw error;
      }
      
      return data;
    } catch (catchError: unknown) {
      if (catchError && typeof catchError === 'object' && 'code' in catchError && (catchError as any).code === 'PGRST116') {
        return null;
      }
      throw catchError;
    }
  }

  // Crear nuevo cliente
  static async create(cliente: ClienteInsert) {
    const { data, error } = await supabase
      .from('clientes')
      .insert(cliente)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  // Actualizar cliente
  static async update(id: string, updates: ClienteUpdate) {
    const { data, error } = await supabase
      .from('clientes')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  // Eliminar cliente
  static async delete(id: string) {
    const { error } = await supabase
      .from('clientes')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
    return true;
  }

  // Buscar clientes por nombre
  static async searchByName(searchTerm: string) {
    const { data, error } = await supabase
      .from('clientes')
      .select('*')
      .ilike('nombre_completo', `%${searchTerm}%`)
      .order('nombre_completo', { ascending: true });
    
    if (error) throw error;
    return data;
  }
}
