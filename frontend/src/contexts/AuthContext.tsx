import React, { useEffect, useState } from 'react'
import type { User, Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { AuthContext } from './AuthContextDefinition'

interface AuthProviderProps {
  children: React.ReactNode
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (error) {
        return { error: error.message }
      }

      console.log('✅ Usuario autenticado exitosamente')
      setUser(data.user)
      setSession(data.session)
      return {}
    } catch (err) {
      console.error('Error en signIn:', err)
      return { error: 'Error inesperado al iniciar sesión' }
    }
  }

  const signUp = async (email: string, password: string, userData: { nombre: string; apellido: string; rol: string }) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: userData
        }
      })

      if (error) {
        return { error: error.message }
      }

      // Si el registro es exitoso, el usuario se autentica automáticamente
      if (data.user && data.session) {
        console.log('✅ Usuario registrado exitosamente')
        setUser(data.user)
        setSession(data.session)
      }

      return {}
    } catch (err) {
      console.error('Error en signUp:', err)
      return { error: 'Error inesperado al registrar usuario' }
    }
  }

  const signOut = async () => {
    try {
      console.log('🔄 Cerrando sesión...')
      const { error } = await supabase.auth.signOut()
      
      if (error) {
        console.error('Error al cerrar sesión:', error.message)
        // No lanzar error, continuar con limpieza local
      }
      
      // Limpiar estado local
      setUser(null)
      setSession(null)
      
      console.log('✅ Sesión cerrada exitosamente')
    } catch (err) {
      console.error('Error inesperado al cerrar sesión:', err)
      // Limpiar estado local incluso si hay error
      setUser(null)
      setSession(null)
    }
  }

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        console.log('🔄 Inicializando autenticación...')
        
        // Obtener sesión actual de Supabase
        const { data: { session }, error } = await supabase.auth.getSession()
        
        if (error) {
          console.error('❌ Error al obtener sesión:', error)
          setUser(null)
          setSession(null)
        } else if (session?.user) {
          console.log('✅ Sesión activa encontrada')
          setUser(session.user)
          setSession(session)
        } else {
          console.log('❌ No hay sesión activa')
          setUser(null)
          setSession(null)
        }
      } catch (error) {
        console.error('❌ Error en inicialización de autenticación:', error)
        setUser(null)
        setSession(null)
      } finally {
        setLoading(false)
      }
    }

    initializeAuth()

    // Configurar listeners para cambios en el estado de autenticación
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('🔄 Cambio en estado de autenticación:', event)
        
        if (event === 'SIGNED_OUT') {
          console.log('👋 Usuario cerró sesión')
          setUser(null)
          setSession(null)
        } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          if (session?.user) {
            console.log('🔑 Usuario inició sesión')
            setUser(session.user)
            setSession(session)
          }
        } else if (event === 'INITIAL_SESSION') {
          console.log('🔄 Sesión inicial detectada')
        }
      }
    )

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const value = {
    user,
    session,
    loading,
    signIn,
    signUp,
    signOut
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export default AuthProvider