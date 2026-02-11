import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/database'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Supabase client configuration (production - no logs)
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Configurar persistencia de sesión en sessionStorage (se borra al cerrar navegador)
    storage: window.sessionStorage,
    // Configurar auto-refresh de tokens
    autoRefreshToken: true,
    // Detectar cambios de sesión
    detectSessionInUrl: true,
    // HABILITAR persistencia de sesión (pero solo mientras dure la sesión del navegador)
    persistSession: true,
    // Configurar storage key personalizada
    storageKey: 'taller-mecanico-auth',
    // Configurar flow type para mejor manejo de sesiones
    flowType: 'pkce'
  }
})

// Función auxiliar para verificar conectividad
export async function testSupabaseConnection() {
  try {
    const { error } = await supabase
      .from('clientes')
      .select('id')
      .limit(1)

    return !error
  } catch (err) {
    return false
  }
}