import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { Textarea } from '../ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card'
import { Badge } from '../ui/badge'
import {
  Search,
  User,
  IdCard,
  MapPin,
  Loader2,
  CheckCircle,
  AlertCircle,
  Plus
} from 'lucide-react'
import { Alert, AlertDescription } from '../ui/alert'
import { ClientesService } from '../../services/clientesService'
import { validateDNI, validateRequiredText, getValidationMessage } from '../../utils/validations'
import { useAuth } from '../../hooks/useAuth'
import { UsuariosService } from '../../services/usuariosService'
import type { Perfil } from '../../types/database'

interface ReniecData {
  numero_documento: string
  nombre_completo: string
  direccion?: string // Solo disponible cuando viene de la base de datos local
}

interface GenerateOrderModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onOrderCreated?: () => void
}

export const GenerateOrderModal: React.FC<GenerateOrderModalProps> = ({
  open,
  onOpenChange,
  onOrderCreated
}) => {
  const { user } = useAuth()
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [step, setStep] = useState<'search' | 'form'>('search')
  const [dni, setDni] = useState('')
  const [searchLoading, setSearchLoading] = useState(false)
  const [customerData, setCustomerData] = useState<ReniecData | null>(null)
  const [dataSource, setDataSource] = useState<'local' | 'reniec' | null>(null)
  const [problema, setProblema] = useState('')
  const [placa, setPlaca] = useState('')
  const [createLoading, setCreateLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  // Cargar perfil del usuario para obtener organizacion_id
  React.useEffect(() => {
    const loadPerfil = async () => {
      if (user?.id) {
        try {
          const profileData = await UsuariosService.getProfile(user.id)
          setPerfil(profileData)
        } catch (err) {
          console.error('Error al cargar perfil:', err)
        }
      }
    }
    loadPerfil()
  }, [user?.id])

  const resetForm = () => {
    setStep('search')
    setDni('')
    setCustomerData(null)
    setDataSource(null)
    setProblema('')
    setPlaca('')
    setError('')
    setSuccess(false)
  }

  const handleModalClose = (open: boolean) => {
    if (!open) {
      resetForm()
    }
    onOpenChange(open)
  }

  const searchCustomerByDni = async () => {
    if (!validateDNI(dni)) {
      setError(getValidationMessage('DNI', 'dni'))
      return
    }

    setSearchLoading(true)
    setError('')
    setCustomerData(null)
    setDataSource(null)

    try {
      // Paso 1: Buscar primero en la base de datos local
      console.log('Buscando cliente en base de datos local...')
      let supabaseError = false
      
      try {
        const localCustomer = await ClientesService.getByDni(dni)
        if (localCustomer) {
          console.log('Cliente encontrado en base de datos local:', localCustomer)
          setCustomerData({
            numero_documento: localCustomer.numero_documento,
            nombre_completo: localCustomer.nombre_completo,
            direccion: localCustomer.direccion || ''
          })
          setDataSource('local')
          setStep('form')
          return
        }
      } catch (localError: unknown) {
        console.log('Error al consultar base de datos local:', localError)
        
        // Verificar si es un error de Supabase (406, API key, etc.)
        const errorMessage = localError instanceof Error ? localError.message : String(localError)
        if (errorMessage.includes('406') || 
            errorMessage.includes('No API key') || 
            errorMessage.includes('Not Acceptable') ||
            errorMessage.includes('authentication')) {
          supabaseError = true
          console.error('Error de configuración de Supabase detectado. No se consultará RENIEC para evitar pérdida de créditos.')
          setError('Error de configuración de la base de datos. Por favor contacte al administrador del sistema.')
          return
        }
        
        console.log('Cliente no encontrado en base de datos local, consultando RENIEC...')
      }

      // Paso 2: Solo consultar RENIEC si no hay errores de Supabase
      if (!supabaseError) {
        console.log('Consultando RENIEC...')
        const reniecResponse = await fetch(`http://localhost:3001/api/reniec/dni/${dni}`)
        
        if (!reniecResponse.ok) {
          throw new Error('No se pudo consultar la información del DNI')
        }

        const reniecResponse_data = await reniecResponse.json()
        console.log('Cliente encontrado en RENIEC:', reniecResponse_data)
        
        // Extraer datos del objeto response
        const reniecData = reniecResponse_data.data || reniecResponse_data
        
        // Actualizar el estado con los datos de RENIEC
        setCustomerData({
          numero_documento: reniecData.dni,
          nombre_completo: reniecData.nombre_completo || 
                           `${reniecData.nombres || ''} ${reniecData.apellido_paterno || ''} ${reniecData.apellido_materno || ''}`.trim()
        })
        setDataSource('reniec')
        setStep('form')
        console.log('Datos de RENIEC cargados. Se guardará en la base de datos al crear la orden.')
      }
    } catch (error) {
      console.error('Error al buscar cliente:', error)
      setError('Error al consultar el DNI. Verifique la conexión e intente nuevamente.')
    } finally {
      setSearchLoading(false)
    }
  }

  const handleCreateOrder = async () => {
    if (!validateRequiredText(problema, 10)) {
      setError(getValidationMessage('descripción del problema', 'required') + ' (mínimo 10 caracteres)')
      return
    }

    if (!placa.trim()) {
      setError('La placa del vehículo es requerida')
      return
    }

    setCreateLoading(true)
    setError('')

    try {
      // Verificar que tenemos datos del cliente y perfil con organización
      if (!customerData) {
        throw new Error('No se puede crear la orden sin datos del cliente')
      }
      
      if (!perfil || !perfil.organizacion_id) {
        console.error('Perfil o ID de organización faltante:', perfil)
        throw new Error('No se pudo cargar la información de la organización. Su usuario podría no estar asociado a un taller.')
      }

      // Si los datos provienen de RENIEC, guardar el cliente en la base de datos primero
      if (dataSource === 'reniec') {
        try {
          console.log('Guardando cliente de RENIEC en base de datos local...')
          
          // Asegurarnos de que el organizacion_id sea un UUID válido
          const orgId = perfil.organizacion_id
          
          await ClientesService.create({
            numero_documento: customerData.numero_documento,
            nombre_completo: customerData.nombre_completo,
            organizacion_id: orgId,
            direccion: '', // RENIEC no proporciona dirección
            telefono: '',
            email: ''
          })
          console.log('Cliente de RENIEC guardado exitosamente.')
        } catch (saveError: any) {
          console.error('Error al guardar cliente:', saveError)
          throw new Error('Error al guardar cliente en la base de datos: ' + (saveError.message || 'Error desconocido'))
        }
      }

      console.log('Creando orden con reutilización de vehículo por placa')
      
      // Crear la orden de trabajo con placa para reutilizar vehículo existente
      const requestBody = {
        diagnostico_cliente: problema,
        recepcionista_id: user?.id || '',
        organizacion_id: perfil.organizacion_id || '',
        placa: placa.trim(),
        es_ticket_inicial: true,
        datos_reniec: {
          numero_documento: customerData.numero_documento,
          nombre_completo: customerData.nombre_completo,
          ...(dataSource === 'local' && customerData.direccion && { direccion: customerData.direccion })
        }
      }

      console.log('Request body:', requestBody)

      // Crear la orden de trabajo
      const orderResponse = await fetch('http://localhost:3001/api/ordenes-trabajo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      })

      if (!orderResponse.ok) {
        const errorData = await orderResponse.json()
        if (errorData.code === 'VEHICLE_NOT_FOUND') {
          setError(`No se encontró vehículo con placa ${placa}. Debe registrar el vehículo primero en el sistema.`)
          return
        }
        throw new Error(errorData.error || 'Error al crear la orden de trabajo')
      }

      const newOrder = await orderResponse.json()
      console.log('Orden creada:', newOrder)
      
      setSuccess(true)
      setTimeout(() => {
        handleModalClose(false)
        onOrderCreated?.()
      }, 2000)
    } catch (error) {
      console.error('Error al crear orden:', error)
      setError(error instanceof Error ? error.message : 'Error al crear la orden. Intente nuevamente.')
    } finally {
      setCreateLoading(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && step === 'search') {
      searchCustomerByDni()
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleModalClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-violet-800">
            Generar Nueva Orden de Trabajo
          </DialogTitle>
          <DialogDescription>
            Busque un cliente por DNI y genere una nueva orden de trabajo
          </DialogDescription>
        </DialogHeader>

        {success ? (
          <div className="text-center py-8">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-green-800 mb-2">
              ¡Orden creada exitosamente!
            </h3>
            <p className="text-gray-600">
              La orden de trabajo ha sido registrada en el sistema.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Paso 1: Búsqueda por DNI */}
            {step === 'search' && (
              <div className="space-y-4">
                <div className="text-center">
                  <h3 className="text-lg font-semibold mb-2">Buscar Cliente</h3>
                  <p className="text-gray-600 text-sm">
                    Ingrese el DNI para buscar en la base de datos local o consultar RENIEC si es necesario
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label htmlFor="dni">DNI del Cliente</Label>
                    <div className="flex gap-2 mt-1">
                      <Input
                        id="dni"
                        type="text"
                        placeholder="12345678"
                        value={dni}
                        onChange={(e) => {
                          const value = e.target.value.replace(/\D/g, '').slice(0, 8)
                          setDni(value)
                          setError('')
                        }}
                        onKeyPress={handleKeyPress}
                        maxLength={8}
                        className="flex-1"
                      />
                      <Button
                        onClick={searchCustomerByDni}
                        disabled={searchLoading || !validateDNI(dni)}
                        className="px-6"
                      >
                        {searchLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Search className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Paso 2: Formulario de orden */}
            {step === 'form' && (
              <div className="space-y-6">
                {/* Información del cliente */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-violet-800 flex items-center gap-2">
                      <User className="h-5 w-5" />
                      Información del Cliente
                      <Badge className={dataSource === 'local' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}>
                        {dataSource === 'local' ? 'Base de Datos Local' : 'Datos de RENIEC'}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex items-center gap-3">
                        <IdCard className="h-4 w-4 text-violet-600" />
                        <div>
                          <p className="text-sm font-medium text-gray-600">Documento</p>
                          <p className="text-gray-900">{customerData?.numero_documento}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <User className="h-4 w-4 text-violet-600" />
                        <div>
                          <p className="text-sm font-medium text-gray-600">Nombre Completo</p>
                          <p className="text-gray-900">
                            {customerData?.nombre_completo}
                          </p>
                        </div>
                      </div>
                      {/* Solo mostrar dirección si los datos vienen de la base de datos local */}
                      {customerData?.direccion && dataSource === 'local' && (
                        <div className="flex items-start gap-3 md:col-span-2">
                          <MapPin className="h-4 w-4 text-violet-600 mt-1" />
                          <div>
                            <p className="text-sm font-medium text-gray-600">Dirección</p>
                            <p className="text-gray-900">{customerData.direccion}</p>
                          </div>
                        </div>
                      )}
                      {/* Mensaje informativo para datos de RENIEC */}
                      {dataSource === 'reniec' && (
                        <div className="md:col-span-2 p-3 bg-blue-50 rounded-lg border border-blue-200 dark:border-0">
                          <p className="text-sm text-blue-800">
                            <strong>Datos básicos de RENIEC:</strong> Solo se muestran nombre y apellidos. 
                            Los datos adicionales (dirección, teléfono, etc.) se solicitarán al registrar al cliente.
                          </p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Formulario de orden */}
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="placa">Placa del Vehículo *</Label>
                    <Input
                      id="placa"
                      type="text"
                      placeholder="ABC-123"
                      value={placa}
                      onChange={(e) => {
                        setPlaca(e.target.value.toUpperCase())
                        setError('')
                      }}
                      className="mt-1"
                    />
                    <p className="text-sm text-gray-500 mt-1">
                      Si la placa ya existe, se reutilizará el vehículo existente
                    </p>
                  </div>
                  <div>
                    <Label htmlFor="problema">Descripción del Problema *</Label>
                    <Textarea
                      id="problema"
                      placeholder="Describa el problema o servicio requerido para el vehículo..."
                      value={problema}
                      onChange={(e) => {
                        setProblema(e.target.value)
                        setError('')
                      }}
                      rows={4}
                      className="mt-1"
                    />
                  </div>
                </div>

                {/* Botones de acción */}
                <div className="flex gap-3 pt-4">
                  <Button
                    variant="outline"
                    onClick={() => setStep('search')}
                    className="flex-1"
                  >
                    Volver
                  </Button>
                  <Button
                    onClick={handleCreateOrder}
                    disabled={createLoading || !problema.trim() || !placa.trim()}
                    className="flex-1"
                  >
                    {createLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Creando...
                      </>
                    ) : (
                      <>
                        <Plus className="mr-2 h-4 w-4" />
                        Crear Orden
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* Error Alert */}
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}