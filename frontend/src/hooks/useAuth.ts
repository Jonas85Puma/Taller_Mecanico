import { useContext } from 'react'
import type { User, AuthSession } from '@supabase/supabase-js'
import { AuthContext } from '@/contexts/AuthContextDefinition'

export interface AuthContextType {
  user: User | null
  session: AuthSession | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error?: string }>
  signUp: (email: string, password: string, userData: { nombre: string; apellido: string; rol: string }) => Promise<{ error?: string }>
  signOut: () => Promise<void>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}