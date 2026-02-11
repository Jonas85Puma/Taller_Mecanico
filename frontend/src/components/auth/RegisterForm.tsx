import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Loader2, Eye, EyeOff } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useTheme } from '@/hooks/useTheme'
import { cn } from '@/lib/utils'
import { sanitizeInput, validateNoXSS } from '@/utils/validations'

interface RegisterFormData {
  email: string
  password: string
  confirmPassword: string
  nombre: string
  apellido: string
  dni: string
  telefono: string
  rol: string
  organizacion_id: string // Campo para vincular al taller
}

interface RegisterFormProps {
  onSuccess?: () => void
  onSwitchToLogin?: () => void
  showCard?: boolean
  onCancel?: () => void
}

export const RegisterForm: React.FC<RegisterFormProps> = ({ onSuccess, showCard = true, onCancel }) => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [selectedRole, setSelectedRole] = useState<string>('mecanico')
  const [organizaciones, setOrganizaciones] = useState<Array<{ id: string, nombre: string }>>([])
  const { theme } = useTheme()

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue
  } = useForm<RegisterFormData>({
    defaultValues: {
      rol: 'mecanico'
    }
  })

  // Cargar organizaciones disponibles
  useEffect(() => {
    const fetchOrgs = async () => {
      const { data, error } = await supabase.from('organizaciones').select('id, nombre')
      if (!error && data) setOrganizaciones(data)
    }
    fetchOrgs()
  }, [])

  const password = watch('password')

  const onSubmit = async (data: RegisterFormData) => {
    try {
      setLoading(true)
      setError(null)

      if (data.password !== data.confirmPassword) {
        setError('Las contraseñas no coinciden')
        return
      }

      // Validar seguridad
      if (!validateNoXSS(data.nombre) || !validateNoXSS(data.apellido)) {
        setError('El nombre o apellido contienen caracteres no permitidos')
        return
      }

      // Sanitizar datos
      const cleanedData = {
        nombre: sanitizeInput(data.nombre),
        apellido: sanitizeInput(data.apellido),
        dni: sanitizeInput(data.dni),
        telefono: sanitizeInput(data.telefono)
      }

      const { error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            nombre: cleanedData.nombre,
            apellido: cleanedData.apellido,
            dni: cleanedData.dni,
            telefono: cleanedData.telefono,
            rol: data.rol,
            organizacion_id: data.organizacion_id // Vinculación explícita
          }
        }
      })

      if (error) {
        setError(error.message)
        return
      }

      onSuccess?.()
    } catch (err) {
      setError('Error inesperado al registrar usuario')
      console.error('Error en registro:', err)
    } finally {
      setLoading(false)
    }
  }

  const FormContent = (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="nombre" className={theme === 'dark' ? "text-slate-200" : "text-slate-700"}>Nombre</Label>
          <Input
            id="nombre"
            type="text"
            placeholder="Juan"
            {...register('nombre', { required: 'Requerido' })}
            className={cn(
              "transition-colors",
              theme === 'dark' ? "bg-slate-700/50 border-slate-600 text-white" : "bg-slate-50 border-slate-200 text-slate-900"
            )}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="apellido" className={theme === 'dark' ? "text-slate-200" : "text-slate-700"}>Apellido</Label>
          <Input
            id="apellido"
            type="text"
            placeholder="Pérez"
            {...register('apellido', { required: 'Requerido' })}
            className={cn(
              "transition-colors",
              theme === 'dark' ? "bg-slate-700/50 border-slate-600 text-white" : "bg-slate-50 border-slate-200 text-slate-900"
            )}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="dni" className={theme === 'dark' ? "text-slate-200" : "text-slate-700"}>DNI</Label>
          <Input
            id="dni"
            type="text"
            placeholder="12345678"
            {...register('dni', { required: 'Requerido', pattern: /^\d{8}$/ })}
            className={cn(
              "transition-colors",
              theme === 'dark' ? "bg-slate-700/50 border-slate-600 text-white" : "bg-slate-50 border-slate-200 text-slate-900"
            )}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="telefono" className={theme === 'dark' ? "text-slate-200" : "text-slate-700"}>Teléfono</Label>
          <Input
            id="telefono"
            type="tel"
            placeholder="987654321"
            {...register('telefono', { required: 'Requerido', pattern: /^\d{9}$/ })}
            className={cn(
              "transition-colors",
              theme === 'dark' ? "bg-slate-700/50 border-slate-600 text-white" : "bg-slate-50 border-slate-200 text-slate-900"
            )}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="organizacion_id" className={theme === 'dark' ? "text-slate-200" : "text-slate-700"}>Taller / Organización</Label>
        <Select onValueChange={(v) => setValue('organizacion_id', v)}>
          <SelectTrigger className={cn(
            "transition-colors",
            theme === 'dark' ? "bg-slate-700/50 border-slate-600 text-white" : "bg-slate-50 border-slate-200 text-slate-900"
          )}>
            <SelectValue placeholder="Selecciona tu taller" />
          </SelectTrigger>
          <SelectContent>
            {organizaciones.map(org => (
              <SelectItem key={org.id} value={org.id}>{org.nombre}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <input type="hidden" {...register('organizacion_id', { required: 'Selecciona un taller' })} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="rol" className={theme === 'dark' ? "text-slate-200" : "text-slate-700"}>Cargo</Label>
        <Select value={selectedRole} onValueChange={(v) => { setSelectedRole(v); setValue('rol', v); }}>
          <SelectTrigger className={cn(
            "transition-colors",
            theme === 'dark' ? "bg-slate-700/50 border-slate-600 text-white" : "bg-slate-50 border-slate-200 text-slate-900"
          )}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="admin">Administrador de Taller</SelectItem>
            <SelectItem value="recepcionista">Recepcionista</SelectItem>
            <SelectItem value="mecanico">Mecánico</SelectItem>
            <SelectItem value="almacenero">Almacenero</SelectItem>
          </SelectContent>
        </Select>
        <input type="hidden" {...register('rol')} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="email" className={theme === 'dark' ? "text-slate-200" : "text-slate-700"}>Email de Acceso</Label>
        <Input
          id="email"
          type="email"
          placeholder="correo@taller.com"
          {...register('email', { required: 'Requerido' })}
          className={cn(
            "transition-colors",
            theme === 'dark' ? "bg-slate-700/50 border-slate-600 text-white" : "bg-slate-50 border-slate-200 text-slate-900"
          )}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password" className={theme === 'dark' ? "text-slate-200" : "text-slate-700"}>Contraseña</Label>
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? 'text' : 'password'}
            placeholder="••••••••"
            {...register('password', {
              required: 'La contraseña es requerida',
              minLength: {
                value: 6,
                message: 'La contraseña debe tener al menos 6 caracteres'
              }
            })}
            className={cn(
              "transition-colors pr-10",
              theme === 'dark' ? "bg-slate-700/50 border-slate-600 text-white" : "bg-slate-50 border-slate-200 text-slate-900"
            )}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn(
              "absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent transition-colors",
              theme === 'dark' ? "text-slate-400 hover:text-slate-200" : "text-slate-500 hover:text-slate-700"
            )}
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </Button>
        </div>
        {errors.password && (
          <p className="text-sm text-red-500">{errors.password.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirmPassword" className={theme === 'dark' ? "text-slate-200" : "text-slate-700"}>Confirmar Contraseña</Label>
        <div className="relative">
          <Input
            id="confirmPassword"
            type={showConfirmPassword ? 'text' : 'password'}
            placeholder="••••••••"
            {...register('confirmPassword', {
              required: 'Confirma tu contraseña',
              validate: (value) => value === password || 'Las contraseñas no coinciden'
            })}
            className={cn(
              "transition-colors pr-10",
              theme === 'dark' ? "bg-slate-700/50 border-slate-600 text-white" : "bg-slate-50 border-slate-200 text-slate-900"
            )}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn(
              "absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent transition-colors",
              theme === 'dark' ? "text-slate-400 hover:text-slate-200" : "text-slate-500 hover:text-slate-700"
            )}
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
          >
            {showConfirmPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </Button>
        </div>
        {errors.confirmPassword && (
          <p className="text-sm text-red-500">{errors.confirmPassword.message}</p>
        )}
      </div>

      <div className="flex gap-4 pt-4">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={onCancel}
          >
            Cancelar
          </Button>
        )}
        <Button
          type="submit"
          className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-bold h-11 transition-all active:scale-[0.98]"
        >
          {loading ? (
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Creando...</span>
            </div>
          ) : (
            'Registrar Personal'
          )}
        </Button>
      </div>
    </form>
  )

  if (!showCard) {
    return FormContent
  }

  return (
    <Card className={cn(
      "w-full max-w-md mx-auto backdrop-blur-sm border transition-colors",
      theme === 'dark' ? "bg-slate-800/50 border-slate-700" : "bg-white border-slate-200 shadow-lg"
    )}>
      <CardHeader className="space-y-1">
        <CardTitle className={cn(
          "text-2xl font-bold text-center",
          theme === 'dark' ? "text-white" : "text-slate-900"
        )}>Crear Cuenta</CardTitle>
        <CardDescription className="text-center text-slate-500">
          Completa todos los campos del perfil profesional
        </CardDescription>
      </CardHeader>
      <CardContent>
        {FormContent}
      </CardContent>
    </Card>
  )
}

export default RegisterForm