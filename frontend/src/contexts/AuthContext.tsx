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
  const [perfil, setPerfil] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)

  /* 
   * LOGIC OPTIMIZATION:
   * We use a ref to track the last fetched ID to prevent 
   * duplicate fetches from multiple effect firings.
   */
  const lastFetchedId = React.useRef<string | null>(null)

  const fetchProfile = async (userId: string) => {
    // If we already fetched this ID successfully, skip.
    if (lastFetchedId.current === userId && perfil) {
      return
    }

    try {
      const { data, error } = await supabase
        .from('perfiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (!error && data) {
        setPerfil(data)
        lastFetchedId.current = userId
      }
    } catch (err) {
      // Silent error in prod
    }
  }

  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (error) {
        return { error: error.message }
      }

      setUser(data.user)
      setSession(data.session)
      if (data.user) {
        fetchProfile(data.user.id).catch(() => { })
      }
      return {}
    } catch (err) {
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

      if (data.user && data.session) {
        setUser(data.user)
        setSession(data.session)
        fetchProfile(data.user.id).catch(() => { })
      }

      return {}
    } catch (err) {
      return { error: 'Error inesperado al registrar usuario' }
    }
  }

  const signOut = async () => {
    try {
      await supabase.auth.signOut()
      // Reset local state
      setUser(null)
      setSession(null)
      setPerfil(null)
      lastFetchedId.current = null
    } catch (err) {
      setUser(null)
      setSession(null)
      setPerfil(null)
      lastFetchedId.current = null
    }
  }

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession()

        if (error || !session) {
          setUser(null)
          setSession(null)
          setPerfil(null)
          lastFetchedId.current = null
        } else if (session.user) {
          setUser(session.user)
          setSession(session)
          fetchProfile(session.user.id).catch(() => { })
        }
      } catch (error) {
        setUser(null)
        setSession(null)
        setPerfil(null)
      } finally {
        setLoading(false)
      }
    }

    initializeAuth()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_OUT') {
          setUser(null)
          setSession(null)
          setPerfil(null)
          lastFetchedId.current = null
        } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          if (session?.user) {
            setUser(session.user)
            setSession(session)
            // Fetch if not already fetched
            if (lastFetchedId.current !== session.user.id) {
              fetchProfile(session.user.id).catch(() => { })
            }
          }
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
    perfil,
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