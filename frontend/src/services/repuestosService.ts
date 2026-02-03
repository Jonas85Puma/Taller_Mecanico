import { supabase } from '../lib/supabase';
import type { Database } from '../types/database';

// type Repuesto = Database['public']['Tables']['repuestos']['Row'];
type RepuestoInsert = Database['public']['Tables']['repuestos']['Insert'];
type RepuestoUpdate = Database['public']['Tables']['repuestos']['Update'];

export class RepuestosService {
  // Obtener todos los repuestos
  static async getAll() {
    const { data, error } = await supabase
      .from('repuestos')
      .select('*')
      .order('nombre', { ascending: true });
    
    if (error) throw error;
    return data;
  }

  // Obtener repuesto por ID
  static async getById(id: string) {
    const { data, error } = await supabase
      .from('repuestos')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  }

  // Obtener repuesto por número de parte
  static async getByNumeroParte(codigoParte: string) {
    const { data, error } = await supabase
      .from('repuestos')
      .select('*')
      .eq('codigo_parte', codigoParte)
      .single();
    
    if (error) throw error;
    return data;
  }

  // Crear nuevo repuesto
  static async create(repuesto: RepuestoInsert) {
    const { data, error } = await supabase
      .from('repuestos')
      .insert(repuesto)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  // Actualizar repuesto
  static async update(id: string, updates: RepuestoUpdate) {
    const { data, error } = await supabase
      .from('repuestos')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  // Eliminar repuesto
  static async delete(id: string) {
    const { error } = await supabase
      .from('repuestos')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
    return true;
  }

  // Buscar repuestos por nombre o número de parte
  static async search(searchTerm: string) {
    const { data, error } = await supabase
      .from('repuestos')
      .select('*')
      .or(`nombre.ilike.%${searchTerm}%,codigo_parte.ilike.%${searchTerm}%,descripcion.ilike.%${searchTerm}%`)
      .order('nombre', { ascending: true });
    
    if (error) throw error;
    return data;
  }

  // Obtener repuestos con stock bajo
  static async getStockBajo(limite: number = 10) {
    const { data, error } = await supabase
      .from('repuestos')
      .select('*')
      .lte('stock_actual', limite)
      .order('stock_actual', { ascending: true });
    
    if (error) throw error;
    return data;
  }

  // Obtener repuestos por categoría (Nota: 'categoria' no existe en el schema actual, se deja como placeholder o se comenta)
  static async getByCategoria(_categoria: string) {
    // Si necesitas categorías, deberías agregarlas al schema SQL primero
    return [];
  }

  // Actualizar stock
  static async updateStock(id: string, nuevoStock: number) {
    const { data, error } = await supabase
      .from('repuestos')
      .update({ stock_actual: nuevoStock })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  // Obtener repuestos activos (eliminando método ya que no existe campo 'activo')
  // static async getActivos() {
  //   const { data, error } = await supabase
  //     .from('repuestos')
  //     .select('*')
  //     .eq('activo', true)
  //     .order('nombre', { ascending: true });
  //   
  //   if (error) throw error;
  //   return data;
  // }
}