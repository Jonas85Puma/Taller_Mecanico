import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/database'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

console.log('🔧 Supabase Configuration:', {
  status: supabaseUrl && supabaseAnonKey ? 'SET' : 'MISSING',
  url: supabaseUrl ? '✅ Configured' : '❌ Missing',
  key: supabaseAnonKey ? '✅ Configured' : '❌ Missing'
})

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing Supabase environment variables:', { supabaseUrl, supabaseAnonKey })
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Configurar persistencia de sesión en localStorage
    storage: window.localStorage,
    // Configurar auto-refresh de tokens
    autoRefreshToken: true,
    // Detectar cambios de sesión
    detectSessionInUrl: true,
    // HABILITAR persistencia de sesión para mantener login después de recargar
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
    
    if (error) {
      console.error('❌ Supabase connection test failed:', error)
      return false
    }
    
    console.log('✅ Supabase connection successful')
    return true
  } catch (err) {
    console.error('❌ Supabase connection error:', err)
    return false
  }
}