import { supabase } from '../lib/supabase';
import type { Database } from '../types/database';

type FacturaInsert = Database['public']['Tables']['facturas']['Insert'];
type FacturaUpdate = Database['public']['Tables']['facturas']['Update'];

export class FacturasService {
  // Obtener todas las facturas
  static async getAll() {
    const { data, error } = await supabase
      .from('facturas')
      .select(`
        *,
        ordenes_trabajo (
          id,
          numero_orden,
          diagnostico_cliente,
          vehiculos (
            id,
            placa,
            marca,
            modelo,
            vehiculo_clientes (
              es_actual,
              clientes (
                id,
                nombre_completo,
                numero_documento,
                tipo_documento
              )
            )
          )
        )
      `)
      .order('fecha_emision', { ascending: false });
    
    if (error) throw error;
    return data;
  }

  // Obtener factura por ID
  static async getById(id: string) {
    const { data, error } = await supabase
      .from('facturas')
      .select(`
        *,
        ordenes_trabajo (
          id,
          numero_orden,
          diagnostico_cliente,
          diagnostico_tecnico,
          vehiculos (
            id,
            placa,
            marca,
            modelo,
            anio,
            color,
            vehiculo_clientes (
              es_actual,
              clientes (
                id,
                nombre_completo,
                numero_documento,
                tipo_documento,
                telefono,
                email,
                direccion
              )
            )
          ),
          ot_detalles (
            id,
            tipo,
            cantidad,
            precio_unitario,
            subtotal,
            repuestos (
              id,
              nombre,
              codigo_parte
            ),
            servicios (
              id,
              nombre
            )
          )
        )
      `)
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  }

  // Obtener facturas por orden de trabajo
  static async getByOrdenTrabajoId(otId: string) {
    const { data, error } = await supabase
      .from('facturas')
      .select('*')
      .eq('ot_id', otId)
      .order('fecha_emision', { ascending: false });
    
    if (error) throw error;
    return data;
  }

  // Crear nueva factura
  static async create(factura: FacturaInsert) {
    const { data, error } = await supabase
      .from('facturas')
      .insert(factura)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  // Actualizar factura
  static async update(id: string, updates: FacturaUpdate) {
    const { data, error } = await supabase
      .from('facturas')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  // Eliminar factura
  static async delete(id: string) {
    const { error } = await supabase
      .from('facturas')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
    return true;
  }

  // Obtener resumen de ventas
  static async getResumenVentas(fechaInicio?: string, fechaFin?: string) {
    let query = supabase
      .from('facturas')
      .select('total, estado_pago, fecha_emision');
    
    if (fechaInicio && fechaFin) {
      query = query.gte('fecha_emision', fechaInicio).lte('fecha_emision', fechaFin);
    }
    
    const { data, error } = await query;
    
    if (error) throw error;
    
    const resumen = {
      totalFacturas: (data || []).length || 0,
      totalVentas: (data || []).reduce((sum, factura) => sum + (Number((factura as any).total) || 0), 0) || 0,
      facturasPagadas: (data || []).filter((f: any) => f.estado_pago === 'pagada').length || 0,
      facturasPendientes: (data || []).filter((f: any) => f.estado_pago === 'pendiente').length || 0,
      montoFacturasPagadas: (data || []).filter((f: any) => f.estado_pago === 'pagada').reduce((sum, f) => sum + (Number((f as any).total) || 0), 0) || 0,
      montoFacturasPendientes: (data || []).filter((f: any) => f.estado_pago === 'pendiente').reduce((sum, f) => sum + (Number((f as any).total) || 0), 0) || 0
    };
    
    return resumen;
  }
}
