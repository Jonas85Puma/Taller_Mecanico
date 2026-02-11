import { supabase } from '../lib/supabase';
import type { Database } from '../types/database';

type ItemOrdenTrabajoInsert = Database['public']['Tables']['ot_detalles']['Insert'];
type ItemOrdenTrabajoUpdate = Database['public']['Tables']['ot_detalles']['Update'];

export class ItemsOrdenTrabajoService {
  // Obtener todos los items de una orden de trabajo (repuestos)
  static async getByOrdenId(ordenId: string) {
    const { data, error } = await supabase
      .from('ot_detalles')
      .select(`
        *,
        repuestos (
          id,
          nombre,
          codigo_parte,
          precio_venta,
          stock_actual
        ),
        servicios (
          id,
          nombre,
          precio_estandar,
          tiempo_estimado_minutos
        )
      `)
      .eq('ot_id', ordenId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return data;
  }

  // Obtener item por ID
  static async getById(id: string) {
    const { data, error } = await supabase
      .from('ot_detalles')
      .select(`
        *,
        repuestos (
          id,
          nombre,
          codigo_parte,
          precio_venta,
          stock_actual
        ),
        ordenes_trabajo (
          id,
          numero_orden,
          estado
        )
      `)
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  }

  // Crear nuevo item
  static async create(item: ItemOrdenTrabajoInsert) {
    const { data, error } = await supabase
      .from('ot_detalles')
      .insert(item)
      .select(`
        *,
        repuestos (
          id,
          nombre,
          codigo_parte,
          precio_venta,
          stock_actual
        ),
        servicios (
          id,
          nombre,
          precio_estandar
        )
      `)
      .single();

    if (error) throw error;
    return data;
  }

  // Actualizar item
  static async update(id: string, updates: ItemOrdenTrabajoUpdate) {
    const { data, error } = await supabase
      .from('ot_detalles')
      .update(updates)
      .eq('id', id)
      .select(`
        *,
        repuestos (
          id,
          nombre,
          codigo_parte,
          precio_venta,
          stock_actual
        )
      `)
      .single();

    if (error) throw error;
    return data;
  }

  // Eliminar item
  static async delete(id: string) {
    const { error } = await supabase
      .from('ot_detalles')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return true;
  }

  // Calcular total de una orden
  static async getTotalOrden(ordenId: string) {
    const { data, error } = await supabase
      .from('ot_detalles')
      .select('subtotal')
      .eq('ot_id', ordenId);

    if (error) throw error;

    const total = (data || []).reduce((sum, item) => sum + (Number((item as any).subtotal) || 0), 0) || 0;
    return total;
  }

  // Crear múltiples items
  static async createMultiple(items: ItemOrdenTrabajoInsert[]) {
    const { data, error } = await supabase
      .from('ot_detalles')
      .insert(items)
      .select(`
        *,
        repuestos (
          id,
          nombre,
          codigo_parte,
          precio_venta,
          stock_actual
        ),
        servicios (
          id,
          nombre,
          precio_estandar
        )
      `);

    if (error) throw error;
    return data;
  }

  // Eliminar todos los items de una orden
  static async deleteByOrdenId(ordenId: string) {
    const { error } = await supabase
      .from('ot_detalles')
      .delete()
      .eq('ot_id', ordenId);

    if (error) throw error;
    return true;
  }
}
