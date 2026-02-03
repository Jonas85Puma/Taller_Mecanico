import { supabase } from '../lib/supabase';

export interface ServicioOrdenTrabajo {
  id: string;
  ot_id: string;
  servicio_id: string | null;
  precio_unitario: number;
  cantidad: number;
  subtotal: number;
}

export class ServiciosOrdenTrabajoService {
  // Obtener todos los servicios de una orden de trabajo
  static async getByOrdenId(ordenId: string): Promise<ServicioOrdenTrabajo[]> {
    const { data, error } = await supabase
      .from('ot_detalles')
      .select('*')
      .eq('ot_id', ordenId)
      .eq('tipo', 'servicio')
      .order('created_at', { ascending: true });
    
    if (error) {
      console.error('Error al obtener servicios de la orden:', error);
      throw error;
    }
    
    return data || [];
  }

  // Crear un nuevo servicio para una orden
  static async create(ordenId: string, servicioId: string, precio: number): Promise<ServicioOrdenTrabajo> {
    const { data, error } = await supabase
      .from('ot_detalles')
      .insert({
        ot_id: ordenId,
        servicio_id: servicioId,
        tipo: 'servicio',
        precio_unitario: precio,
        cantidad: 1,
        subtotal: precio
      })
      .select()
      .single();
    
    if (error) {
      console.error('Error al crear servicio:', error);
      throw error;
    }
    
    return data;
  }

  // Eliminar un servicio
  static async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('ot_detalles')
      .delete()
      .eq('id', id);
    
    if (error) {
      console.error('Error al eliminar servicio:', error);
      throw error;
    }
  }
}

export const serviciosOrdenTrabajoService = ServiciosOrdenTrabajoService;
