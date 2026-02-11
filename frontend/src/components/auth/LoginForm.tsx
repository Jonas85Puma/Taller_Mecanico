import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, Eye, EyeOff, Mail, Lock, ShieldCheck, AlertTriangle } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { sanitizeInput, validateNoXSS } from '@/utils/validations'
import { ForgotPasswordModal } from './ForgotPasswordModal'

interface LoginFormData {
  email: string
  password: string
  honeypot?: string // Campo trampa para bots
}

interface LoginFormProps {
  onSuccess?: () => void
}

// Constantes de seguridad
const MAX_LOGIN_ATTEMPTS = 5
const LOCKOUT_DURATION_MS = 5 * 60 * 1000 // 5 minutos
const STORAGE_KEY = 'login_attempts'

interface LoginAttemptData {
  count: number
  lastAttempt: number
  lockedUntil: number | null
}

export const LoginForm: React.FC<LoginFormProps> = ({ onSuccess }) => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [showForgotModal, setShowForgotModal] = useState(false)
  const [attemptData, setAttemptData] = useState<LoginAttemptData>({
    count: 0,
    lastAttempt: 0,
    lockedUntil: null
  })
  const [remainingLockTime, setRemainingLockTime] = useState<number>(0)

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<LoginFormData>()

  // Cargar datos de intentos de login al montar
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      try {
        const data: LoginAttemptData = JSON.parse(stored)
        // Verificar si el lockout ya expiró
        if (data.lockedUntil && Date.now() > data.lockedUntil) {
          // Reiniciar si el lockout expiró
          const resetData = { count: 0, lastAttempt: 0, lockedUntil: null }
          localStorage.setItem(STORAGE_KEY, JSON.stringify(resetData))
          setAttemptData(resetData)
        } else {
          setAttemptData(data)
        }
      } catch {
        localStorage.removeItem(STORAGE_KEY)
      }
    }
  }, [])

  // Actualizar contador de tiempo restante
  useEffect(() => {
    if (attemptData.lockedUntil && Date.now() < attemptData.lockedUntil) {
      const interval = setInterval(() => {
        const remaining = Math.max(0, attemptData.lockedUntil! - Date.now())
        setRemainingLockTime(remaining)

        if (remaining === 0) {
          const resetData = { count: 0, lastAttempt: 0, lockedUntil: null }
          localStorage.setItem(STORAGE_KEY, JSON.stringify(resetData))
          setAttemptData(resetData)
          clearInterval(interval)
        }
      }, 1000)

      return () => clearInterval(interval)
    }
  }, [attemptData.lockedUntil])

  const recordFailedAttempt = () => {
    const newCount = attemptData.count + 1
    const newData: LoginAttemptData = {
      count: newCount,
      lastAttempt: Date.now(),
      lockedUntil: newCount >= MAX_LOGIN_ATTEMPTS ? Date.now() + LOCKOUT_DURATION_MS : null
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newData))
    setAttemptData(newData)
  }

  const resetAttempts = () => {
    const resetData = { count: 0, lastAttempt: 0, lockedUntil: null }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(resetData))
    setAttemptData(resetData)
  }

  const isLocked = Boolean(attemptData.lockedUntil && Date.now() < attemptData.lockedUntil)

  const formatRemainingTime = (ms: number): string => {
    const minutes = Math.floor(ms / 60000)
    const seconds = Math.floor((ms % 60000) / 1000)
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  const onSubmit = async (data: LoginFormData) => {
    // Verificar si hay honeypot (campo trampa para bots)
    if (data.honeypot) {
      // Bot detectado - simular proceso pero no hacer nada
      setLoading(true)
      await new Promise(resolve => setTimeout(resolve, 2000))
      setLoading(false)
      setError('Error de autenticación')
      return
    }

    // Verificar lockout
    if (isLocked) {
      setError(`Demasiados intentos. Por favor espera ${formatRemainingTime(remainingLockTime)}`)
      return
    }

    // Sanitizar inputs
    const sanitizedEmail = sanitizeInput(data.email).toLowerCase()

    // Validar que no haya XSS
    if (!validateNoXSS(data.email) || !validateNoXSS(data.password)) {
      setError('Entrada no válida')
      recordFailedAttempt()
      return
    }

    try {
      setLoading(true)
      setError(null)

      const { error } = await supabase.auth.signInWithPassword({
        email: sanitizedEmail,
        password: data.password
      })

      if (error) {
        recordFailedAttempt()

        // Mensajes genéricos para no revelar información
        if (error.message === 'Invalid login credentials') {
          setError('Correo o contraseña incorrectos')
        } else if (error.message === 'Email not confirmed') {
          setError('Por favor verifica tu correo electrónico')
        } else {
          setError('Error de autenticación')
        }

        // Mostrar advertencia si quedan pocos intentos
        const remaining = MAX_LOGIN_ATTEMPTS - (attemptData.count + 1)
        if (remaining > 0 && remaining <= 2) {
          setError(prev => `${prev}. Te quedan ${remaining} intento(s)`)
        }
        return
      }

      // Login exitoso - resetear intentos
      resetAttempts()
      onSuccess?.()
    } catch (err) {
      recordFailedAttempt()
      setError('Error inesperado al iniciar sesión')
      console.error('Error en login:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="w-full border-none bg-neutral-950/40 backdrop-blur-xl shadow-2xl">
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
          {/* Alerta de bloqueo */}
          {isLocked && (
            <Alert variant="destructive" className="bg-red-500/10 border-red-500/20 text-red-400 py-3">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="text-sm font-medium">
                Cuenta bloqueada por seguridad. Espera {formatRemainingTime(remainingLockTime)} para intentar de nuevo.
              </AlertDescription>
            </Alert>
          )}

          {error && !isLocked && (
            <Alert variant="destructive" className="bg-red-500/10 border-red-500/20 text-red-400 py-3">
              <AlertDescription className="text-sm font-medium">{error}</AlertDescription>
            </Alert>
          )}

          {/* Honeypot - Campo oculto para detectar bots */}
          <input
            type="text"
            {...register('honeypot')}
            autoComplete="off"
            tabIndex={-1}
            style={{ position: 'absolute', left: '-9999px', opacity: 0 }}
            aria-hidden="true"
          />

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
                disabled={isLocked || loading}
                maxLength={100}
                {...register('email', {
                  required: 'El email es requerido',
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: 'Formato de email inválido'
                  },
                  maxLength: {
                    value: 100,
                    message: 'Email muy largo'
                  }
                })}
                className={`bg-slate-950/50 border-neutral-900 pl-11 text-white h-12 placeholder:text-slate-600 focus:border-blue-500/50 focus:ring-blue-500/20 transition-all duration-200 ${errors.email ? 'border-red-500/50' : ''} ${isLocked ? 'opacity-50' : ''}`}
              />
            </div>
            {errors.email && (
              <p className="text-xs text-red-400 ml-1 mt-1">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <Label htmlFor="password" className="text-slate-300 font-medium">Contraseña</Label>
              <Button
                type="button"
                variant="link"
                className="text-xs text-blue-400 hover:text-blue-300 h-auto p-0 font-normal"
                onClick={() => setShowForgotModal(true)}
              >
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
                disabled={isLocked || loading}
                maxLength={128}
                {...register('password', {
                  required: 'La contraseña es requerida',
                  minLength: {
                    value: 6,
                    message: 'Mínimo 6 caracteres'
                  },
                  maxLength: {
                    value: 128,
                    message: 'Contraseña muy larga'
                  }
                })}
                className={`bg-slate-950/50 border-neutral-900 pl-11 pr-11 text-white h-12 placeholder:text-slate-600 focus:border-blue-500/50 focus:ring-blue-500/20 transition-all duration-200 ${errors.password ? 'border-red-500/50' : ''} ${isLocked ? 'opacity-50' : ''}`}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent text-slate-500 hover:text-slate-300 transition-colors"
                onClick={() => setShowPassword(!showPassword)}
                disabled={isLocked}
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
              disabled={isLocked}
              className="rounded border-neutral-900 bg-slate-950/50 text-blue-600 focus:ring-blue-500/20 h-4 w-4 transition-colors cursor-pointer"
            />
            <label htmlFor="remember" className="text-sm text-slate-400 cursor-pointer select-none">
              Mantener sesión iniciada
            </label>
          </div>

          <Button
            type="submit"
            className="w-full h-12 bg-blue-600 hover:bg-blue-500 text-white font-bold text-base shadow-lg shadow-blue-600/20 transition-all duration-200 active:scale-[0.98] mt-2 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={loading || isLocked}
          >
            {loading ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Verificando...</span>
              </div>
            ) : isLocked ? (
              <span>Cuenta bloqueada temporalmente</span>
            ) : (
              'Ingresar al Sistema'
            )}
          </Button>

          {/* Indicador de intentos restantes */}
          {attemptData.count > 0 && !isLocked && (
            <p className="text-xs text-center text-slate-500">
              Intentos: {attemptData.count}/{MAX_LOGIN_ATTEMPTS}
            </p>
          )}
        </form>
      </CardContent>
      <ForgotPasswordModal isOpen={showForgotModal} onClose={() => setShowForgotModal(false)} />
    </Card>
  )
}

export default LoginForm

