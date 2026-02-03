import { supabase } from '../lib/supabase';
import type { Database, RolUsuario } from '../types/database';

type PerfilInsert = Database['public']['Tables']['perfiles']['Insert'];
type PerfilUpdate = Database['public']['Tables']['perfiles']['Update'];

export class UsuariosService {
  // Obtener todos los usuarios de la organización
  static async getAllUsers() {
    const { data, error } = await supabase
      .from('perfiles')
      .select('*')
      .order('nombre_completo', { ascending: true });
    
    if (error) throw error;
    return data;
  }

  // Obtener perfil por ID
  static async getProfile(id: string) {
    const { data, error } = await supabase
      .from('perfiles')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  }

  // Obtener perfil por DNI
  static async getByDni(dni: string) {
    const { data, error } = await supabase
      .from('perfiles')
      .select('*')
      .eq('dni', dni)
      .single();
    
    if (error) throw error;
    return data;
  }

  // Crear nuevo perfil
  static async create(perfil: PerfilInsert) {
    const { data, error } = await supabase
      .from('perfiles')
      .insert(perfil)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  // Actualizar perfil
  static async updateProfile(id: string, updates: PerfilUpdate) {
    const { data, error } = await supabase
      .from('perfiles')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  // Eliminar perfil
  static async delete(id: string) {
    const { error } = await supabase
      .from('perfiles')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
    return true;
  }

  // Obtener perfiles por rol
  static async getByRol(rol: RolUsuario) {
    const { data, error } = await supabase
      .from('perfiles')
      .select('*')
      .eq('rol', rol)
      .order('nombre_completo', { ascending: true });
    
    if (error) throw error;
    return data;
  }

  // Obtener usuarios activos
  static async getActiveUsers() {
    const { data, error } = await supabase
      .from('perfiles')
      .select('*')
      .eq('activo', true)
      .order('nombre_completo', { ascending: true });
    
    if (error) throw error;
    return data;
  }

  // Obtener mecánicos
  static async getMecanicos() {
    const { data, error } = await supabase
      .from('perfiles')
      .select('*')
      .eq('rol', 'mecanico')
      .eq('activo', true)
      .order('nombre_completo', { ascending: true });
    
    if (error) throw error;
    return data;
  }

  // Buscar perfiles por nombre
  static async searchByName(searchTerm: string) {
    const { data, error } = await supabase
      .from('perfiles')
      .select('*')
      .ilike('nombre_completo', `%${searchTerm}%`)
      .order('nombre_completo', { ascending: true });
    
    if (error) throw error;
    return data;
  }

  // Cambiar contraseña (usando Supabase Auth)
  static async updatePassword(newPassword: string) {
    const { data, error } = await supabase.auth.updateUser({
      password: newPassword
    });
    
    if (error) throw error;
    return data;
  }

  // Obtener perfil del usuario actual
  static async getCurrentUserProfile() {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('No hay usuario autenticado');
    }

    return this.getProfile(user.id);
  }

  // Actualizar perfil del usuario actual
  static async updateCurrentUserProfile(updates: PerfilUpdate) {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('No hay usuario autenticado');
    }

    return this.updateProfile(user.id, updates);
  }

  // Obtener estadísticas de usuarios
  static async getUserStats() {
    const { data, error } = await supabase
      .from('perfiles')
      .select('rol, activo');
    
    if (error) throw error;
    
    const stats = {
      totalUsuarios: data?.length || 0,
      usuariosActivos: (data || []).filter((u: any) => u.activo).length || 0,
      usuariosInactivos: (data || []).filter((u: any) => !u.activo).length || 0,
      administradores: (data || []).filter((u: any) => u.rol === 'admin').length || 0,
      mecanicos: (data || []).filter((u: any) => u.rol === 'mecanico').length || 0,
      recepcionistas: (data || []).filter((u: any) => u.rol === 'recepcionista').length || 0
    };
    
    return stats;
  }
}
