import { supabase } from '../lib/supabase';

export class OrganizacionesService {

    // Obtener detalles de la organización por ID
    static async getById(id: string) {
        const { data, error } = await supabase
            .from('organizaciones')
            .select('*')
            .eq('id', id)
            .single();

        if (error) throw error;
        return data;
    }

    // Obtener la organización del usuario actual (Helper)
    static async getMyOrganization() {
        // 1. Obtener usuario auth
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("No autenticado");

        // 2. Obtener perfil para sacar el organizacion_id
        const { data: perfil, error: perfilError } = await supabase
            .from('perfiles')
            .select('organizacion_id')
            .eq('id', user.id)
            .single();

        if (perfilError) throw perfilError;
        if (!perfil?.organizacion_id) throw new Error("Usuario sin organización asignada");

        // 3. Obtener organizacion
        return this.getById(perfil.organizacion_id);
    }
}
