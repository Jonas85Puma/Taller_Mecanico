import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, Eye, EyeOff, Mail, Lock, ShieldCheck } from 'lucide-react'
import { supabase } from '@/lib/supabase'

interface LoginFormData {
  email: string
  password: string
}

interface LoginFormProps {
  onSuccess?: () => void
}

export const LoginForm: React.FC<LoginFormProps> = ({ onSuccess }) => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<LoginFormData>()

  const onSubmit = async (data: LoginFormData) => {
    try {
      setLoading(true)
      setError(null)

      const { error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password
      })

      if (error) {
        let message = error.message
        if (message === 'Invalid login credentials') message = 'Correo o contraseña incorrectos'
        if (message === 'Email not confirmed') message = 'Por favor verifica tu correo electrónico'
        setError(message)
        return
      }

      onSuccess?.()
    } catch (err) {
      setError('Error inesperado al iniciar sesión')
      console.error('Error en login:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="w-full border-none bg-slate-900/40 backdrop-blur-xl shadow-2xl">
      <CardHeader className="space-y-2 pb-8">
        <div className="flex justify-center mb-2">
          <div className="p-3 rounded-2xl bg-blue-500/10 border border-blue-500/20">
            <ShieldCheck className="h-8 w-8 text-blue-400" />
          </div>
        </div>
        <CardTitle className="text-3xl font-bold text-center text-white tracking-tight">
          Acceso al Sistema
        </CardTitle>
        <CardDescription className="text-center text-slate-400 text-base">
          Ingresa tus credenciales para continuar
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {error && (
            <Alert variant="destructive" className="bg-red-500/10 border-red-500/20 text-red-400 py-3">
              <AlertDescription className="text-sm font-medium">{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="email" className="text-slate-300 font-medium ml-1">Correo Electrónico</Label>
            <div className="relative group">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-400 transition-colors">
                <Mail className="h-5 w-5" />
              </div>
              <Input
                id="email"
                type="email"
                placeholder="usuario@taller.com"
                {...register('email', {
                  required: 'El email es requerido',
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: 'Formato de email inválido'
                  }
                })}
                className={`bg-slate-950/50 border-slate-800 pl-11 text-white h-12 placeholder:text-slate-600 focus:border-blue-500/50 focus:ring-blue-500/20 transition-all duration-200 ${errors.email ? 'border-red-500/50' : ''}`}
              />
            </div>
            {errors.email && (
              <p className="text-xs text-red-400 ml-1 mt-1">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <Label htmlFor="password" className="text-slate-300 font-medium">Contraseña</Label>
              <Button type="button" variant="link" className="text-xs text-blue-400 hover:text-blue-300 h-auto p-0 font-normal">
                ¿Olvidaste tu contraseña?
              </Button>
            </div>
            <div className="relative group">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-400 transition-colors">
                <Lock className="h-5 w-5" />
              </div>
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                {...register('password', {
                  required: 'La contraseña es requerida',
                  minLength: {
                    value: 6,
                    message: 'Mínimo 6 caracteres'
                  }
                })}
                className={`bg-slate-950/50 border-slate-800 pl-11 pr-11 text-white h-12 placeholder:text-slate-600 focus:border-blue-500/50 focus:ring-blue-500/20 transition-all duration-200 ${errors.password ? 'border-red-500/50' : ''}`}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent text-slate-500 hover:text-slate-300 transition-colors"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </Button>
            </div>
            {errors.password && (
              <p className="text-xs text-red-400 ml-1 mt-1">{errors.password.message}</p>
            )}
          </div>

          <div className="flex items-center space-x-2 px-1">
            <input 
              type="checkbox" 
              id="remember" 
              className="rounded border-slate-800 bg-slate-950/50 text-blue-600 focus:ring-blue-500/20 h-4 w-4 transition-colors cursor-pointer"
            />
            <label htmlFor="remember" className="text-sm text-slate-400 cursor-pointer select-none">
              Mantener sesión iniciada
            </label>
          </div>

          <Button 
            type="submit" 
            className="w-full h-12 bg-blue-600 hover:bg-blue-500 text-white font-bold text-base shadow-lg shadow-blue-600/20 transition-all duration-200 active:scale-[0.98] mt-2" 
            disabled={loading}
          >
            {loading ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Verificando...</span>
              </div>
            ) : (
              'Ingresar al Sistema'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

export default LoginForm
