import { supabase } from '../lib/supabase';
import type { Database } from '../types/database';

type ServicioRow = Database['public']['Tables']['servicios']['Row'];
type ServicioInsert = Database['public']['Tables']['servicios']['Insert'];
type ServicioUpdate = Database['public']['Tables']['servicios']['Update'];

export class ServiciosService {
    // Obtener servicios con paginación y filtros
    static async getServicios(
        page: number = 1,
        limit: number = 10,
        filters: { search?: string; sortBy?: string; sortOrder?: 'asc' | 'desc' } = {}
    ): Promise<{ data: ServicioRow[]; count: number; page: number; totalPages: number }> {
        let query = supabase
            .from('servicios')
            .select('*', { count: 'exact' })
            .eq('activo', true);

        // Filtros de búsqueda
        if (filters.search) {
            const searchTerm = filters.search.toLowerCase();
            query = query.or(`nombre.ilike.%${searchTerm}%,descripcion.ilike.%${searchTerm}%`);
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

    // Obtener todos los servicios activos (para dropdowns/selectores)
    static async getAll(): Promise<ServicioRow[]> {
        const { data, error } = await supabase
            .from('servicios')
            .select('*')
            .eq('activo', true)
            .order('nombre', { ascending: true });

        if (error) throw error;
        return data || [];
    }

    // Buscar servicios por nombre (para autocompletado)
    static async search(searchTerm: string): Promise<ServicioRow[]> {
        const { data, error } = await supabase
            .from('servicios')
            .select('*')
            .eq('activo', true)
            .ilike('nombre', `%${searchTerm}%`)
            .order('nombre', { ascending: true });

        if (error) throw error;
        return data || [];
    }

    // Obtener servicio por ID
    static async getById(id: string): Promise<ServicioRow | null> {
        const { data, error } = await supabase
            .from('servicios')
            .select('*')
            .eq('id', id)
            .single();

        if (error) {
            if (error.code === 'PGRST116') return null; // Not found
            throw error;
        }
        return data;
    }

    // Crear nuevo servicio
    static async create(servicio: Omit<ServicioInsert, 'id' | 'created_at'>): Promise<ServicioRow> {
        const { data, error } = await supabase
            .from('servicios')
            .insert(servicio)
            .select()
            .single();

        if (error) throw error;
        return data;
    }

    // Actualizar servicio existente
    static async update(id: string, updates: ServicioUpdate): Promise<ServicioRow> {
        const { data, error } = await supabase
            .from('servicios')
            .update(updates)
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;
        return data;
    }

    // Eliminar servicio (soft delete)
    static async delete(id: string): Promise<boolean> {
        const { error } = await supabase
            .from('servicios')
            .update({ activo: false })
            .eq('id', id);

        if (error) throw error;
        return true;
    }

    // Restaurar servicio eliminado
    static async restore(id: string): Promise<ServicioRow> {
        const { data, error } = await supabase
            .from('servicios')
            .update({ activo: true })
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;
        return data;
    }

    // Obtener servicios inactivos (para administración)
    static async getInactive(): Promise<ServicioRow[]> {
        const { data, error } = await supabase
            .from('servicios')
            .select('*')
            .eq('activo', false)
            .order('nombre', { ascending: true });

        if (error) throw error;
        return data || [];
    }

    // Obtener estadísticas de servicios
    static async getStats(): Promise<{ total: number; activos: number; inactivos: number }> {
        const { count: total, error: totalError } = await supabase
            .from('servicios')
            .select('*', { count: 'exact', head: true });

        if (totalError) throw totalError;

        const { count: activos, error: activosError } = await supabase
            .from('servicios')
            .select('*', { count: 'exact', head: true })
            .eq('activo', true);

        if (activosError) throw activosError;

        return {
            total: total || 0,
            activos: activos || 0,
            inactivos: (total || 0) - (activos || 0)
        };
    }
}
