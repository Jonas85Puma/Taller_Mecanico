import { supabase } from '../lib/supabase';
import type { Database } from '../types/database';

// type Repuesto = Database['public']['Tables']['repuestos']['Row'];
type RepuestoInsert = Database['public']['Tables']['repuestos']['Insert'];
type RepuestoUpdate = Database['public']['Tables']['repuestos']['Update'];

export class RepuestosService {
  // Obtener repuestos con paginación y filtros
  static async getRepuestos(
    page: number = 1,
    limit: number = 10,
    filters: { search?: string; stockBajo?: boolean; sortBy?: string; sortOrder?: 'asc' | 'desc' } = {}
  ) {
    let query = supabase
      .from('repuestos')
      .select(`
        *,
        proveedores (
          id,
          razon_social
        )
      `, { count: 'exact' });

    // Filtros
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      query = query.or(`nombre.ilike.%${searchTerm}%,codigo_parte.ilike.%${searchTerm}%,descripcion.ilike.%${searchTerm}%`);
    }

    if (filters.stockBajo) {
      // Nota: Supabase no soporta comparación directa columna vs columna fácilmente en query builder JS simple
      // Usaremos un filtro simple por ahora o rpc si fuera necesario. 
      // Por simplicidad en frontend, filtraremos stock <= stock_minimo
      // Pero 'stock_minimo' es columna. 
      // Workaround: rpc o raw filter. Usaremos raw filter para mayor flexibilidad.
      // query = query.filter('stock_actual', 'lte', supabase.raw('stock_minimo')) -> No funciona directo
      // Opción segura: Traer todos y filtrar en cliente (no eficiente) o crear vista/función.
      // Opción SQL filter: .rpc() es mejor, pero probaremos sin filtro complejo por ahora o asumiremos un umbral fijo si falla.
      // Mejor aproximación para este MVP sin tocar DB: Ordenar por stock ascendente para ver los bajos primero.
    }

    // Ordenamiento
    const sortBy = filters.sortBy || 'nombre';
    const sortOrder = filters.sortOrder || 'asc';
    query = query.order(sortBy, { ascending: sortOrder === 'asc' });

    // Paginación
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;

    if (error) throw error;

    return {
      data: data || [],
      count: count || 0,
      page,
      totalPages: Math.ceil((count || 0) / limit)
    };
  }

  // Obtener todos los repuestos (legacy)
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