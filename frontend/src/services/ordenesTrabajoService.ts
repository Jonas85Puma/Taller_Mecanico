import { supabase } from '../lib/supabase'
import type { Database, OrdenTrabajo, OrdenTrabajoConCliente } from '../types/database'

export type { OrdenTrabajo, OrdenTrabajoConCliente }

export class OrdenesTrabajoService {
  // Función para buscar vehículo existente por placa
  async buscarVehiculoPorPlaca(placa: string): Promise<{ id: string } | null> {
    const { data, error } = await supabase
      .from('vehiculos')
      .select('id')
      .eq('placa', placa)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }
    return data;
  }

  async getOrdenes(pagina: number = 1, limite: number = 10): Promise<{ ordenes: OrdenTrabajoConCliente[], total: number }> {
    const { data, error, count } = await supabase
      .from('ordenes_trabajo')
      .select(`
        *,
        clientes (*),
        vehiculos (*)
      `, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range((pagina - 1) * limite, pagina * limite - 1);

    if (error) throw error;
    
    const ordenesTransformadas = (data || []).map(orden => ({
      ...(orden as any),
      cliente_nombre: (orden as any).clientes?.nombre_completo || 'Sin nombre'
    })) as OrdenTrabajoConCliente[];
    
    return {
      ordenes: ordenesTransformadas,
      total: count || 0
    };
  }

  async getOrdenesActivas(pagina: number = 1, limite: number = 10): Promise<{ ordenes: OrdenTrabajoConCliente[], total: number }> {
    const { data, error, count } = await supabase
      .from('ordenes_trabajo')
      .select(`
        *,
        clientes (*),
        vehiculos (*)
      `, { count: 'exact' })
      .not('estado', 'in', '("entregado", "cancelado")')
      .order('created_at', { ascending: false })
      .range((pagina - 1) * limite, pagina * limite - 1);

    if (error) throw error;

    const ordenesTransformadas = (data || []).map(orden => ({
      ...(orden as any),
      cliente_nombre: (orden as any).clientes?.nombre_completo || 'Sin nombre'
    })) as OrdenTrabajoConCliente[];
    
    return {
      ordenes: ordenesTransformadas,
      total: count || 0
    };
  }

  async getOrdenesCompletadas(pagina: number = 1, limite: number = 10): Promise<{ ordenes: OrdenTrabajoConCliente[], total: number }> {
    const { data, error, count } = await supabase
      .from('ordenes_trabajo')
      .select(`
        *,
        clientes (*),
        vehiculos (*),
        ot_detalles (
          *,
          repuestos (id, nombre, codigo_parte),
          servicios (id, nombre)
        )
      `, { count: 'exact' })
      .in('estado', ['entregado'])
      .order('updated_at', { ascending: false })
      .range((pagina - 1) * limite, pagina * limite - 1);

    if (error) throw error;

    const ordenesTransformadas = (data || []).map(orden => ({
      ...(orden as any),
      cliente_nombre: (orden as any).clientes?.nombre_completo || 'Sin nombre'
    })) as OrdenTrabajoConCliente[];
    
    return {
      ordenes: ordenesTransformadas,
      total: count || 0
    };
  }

  async buscarOrdenes(termino: string = '', pagina: number = 1, limite: number = 10): Promise<{ ordenes: OrdenTrabajoConCliente[], total: number }> {
    let query = supabase
      .from('ordenes_trabajo')
      .select(`
        *,
        clientes!inner (*),
        vehiculos!inner (*)
      `, { count: 'exact' });

    if (termino) {
      query = query.or(`numero_orden.cast.text.ilike.%${termino}%,clientes.nombre_completo.ilike.%${termino}%,vehiculos.placa.ilike.%${termino}%`);
    }

    const { data, error, count } = await query
      .order('created_at', { ascending: false })
      .range((pagina - 1) * limite, pagina * limite - 1);

    if (error) throw error;

    const ordenesTransformadas = (data || []).map(orden => ({
      ...(orden as any),
      cliente_nombre: (orden as any).clientes?.nombre_completo || 'Sin nombre'
    })) as OrdenTrabajoConCliente[];
    
    return {
      ordenes: ordenesTransformadas,
      total: count || 0
    };
  }

  async getById(ordenId: string): Promise<OrdenTrabajoConCliente | null> {
    const { data, error } = await supabase
      .from('ordenes_trabajo')
      .select(`
        *,
        clientes (*),
        vehiculos (*),
        ot_detalles (
          *,
          repuestos (id, nombre, codigo_parte),
          servicios (id, nombre)
        )
      `)
      .eq('id', ordenId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }

    return data as any as OrdenTrabajoConCliente;
  }

  async buscarOrdenesPorCliente(clienteId: string): Promise<OrdenTrabajoConCliente[]> {
    const { data, error } = await supabase
      .from('ordenes_trabajo')
      .select(`
        *,
        clientes (*),
        vehiculos (*)
      `)
      .eq('cliente_id', clienteId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    
    return (data || []).map(orden => ({
      ...(orden as any),
      cliente_nombre: (orden as any).clientes?.nombre_completo || 'Sin nombre'
    })) as OrdenTrabajoConCliente[];
  }

  async actualizarOrden(ordenId: string, updates: Partial<Database['public']['Tables']['ordenes_trabajo']['Update']>): Promise<void> {
    const { error } = await supabase
      .from('ordenes_trabajo')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', ordenId);

    if (error) throw error;
  }

  async cancelarOrden(ordenId: string): Promise<void> {
    const { error } = await supabase
      .from('ordenes_trabajo')
      .update({
        estado: 'cancelado',
        updated_at: new Date().toISOString()
      })
      .eq('id', ordenId);

    if (error) throw error;
  }

  async completarOrden(ordenId: string, datosCompletos: any): Promise<void> {
    const { error } = await supabase
      .rpc('completar_orden_con_pago', {
        p_orden_id: ordenId,
        p_datos_completos: datosCompletos
      });
    
    if (error) throw error;
  }
}

export const ordenesTrabajoService = new OrdenesTrabajoService();

export const getOrdenesActivas = ordenesTrabajoService.getOrdenesActivas.bind(ordenesTrabajoService);
export const getOrdenesCompletadas = ordenesTrabajoService.getOrdenesCompletadas.bind(ordenesTrabajoService);
export const buscarOrdenes = ordenesTrabajoService.buscarOrdenes.bind(ordenesTrabajoService);
export const getOrdenes = ordenesTrabajoService.getOrdenes.bind(ordenesTrabajoService);
