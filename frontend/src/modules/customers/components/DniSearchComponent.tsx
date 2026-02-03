import React, { useState } from 'react'
import { Button } from '../../../components/ui/button'
import { Input } from '../../../components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card'
import { Alert, AlertDescription } from '../../../components/ui/alert'
import { Search, Loader2, AlertCircle, UserCheck } from 'lucide-react'
import { ReniecService } from '../../../services/reniecService'
import type { Customer } from '../types/customer'
import type { ReniecResponse } from '../../../services/reniecService'

interface DniSearchComponentProps {
  onSearchResult: (customer: Customer | null, reniecData: ReniecResponse | null) => void
  searchCustomerByDni: (dni: string) => Promise<Customer | null>
}

export const DniSearchComponent: React.FC<DniSearchComponentProps> = ({
  onSearchResult,
  searchCustomerByDni
}) => {
  const [dni, setDni] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searchResult, setSearchResult] = useState<'none' | 'found-supabase' | 'found-reniec' | 'not-found'>('none')

  const handleSearch = async () => {
    if (!dni.trim()) {
      setError('Por favor ingresa un número de DNI')
      return
    }

    // Validar formato de DNI
    if (!/^\d{8}$/.test(dni.trim())) {
      setError('El DNI debe tener exactamente 8 dígitos')
      return
    }

    setLoading(true)
    setError('')
    setSearchResult('none')

    try {
      // Paso 1: Buscar en Supabase primero
      const existingCustomer = await searchCustomerByDni(dni.trim())
      
      if (existingCustomer) {
        setSearchResult('found-supabase')
        onSearchResult(existingCustomer, null)
        return
      }

      // Paso 2: Si no existe en Supabase, consultar RENIEC
      const reniecResult = await ReniecService.validateDni(dni.trim())
      
      if (reniecResult.success && reniecResult.data) {
        setSearchResult('found-reniec')
        onSearchResult(null, reniecResult)
      } else {
        setSearchResult('not-found')
        // Mostrar mensaje específico según el tipo de error
        if (reniecResult.error?.includes('429') || reniecResult.error?.includes('Too Many Requests')) {
          setError('Demasiadas consultas. Por favor espera unos minutos antes de intentar nuevamente.')
        } else if (reniecResult.error?.includes('CORS') || reniecResult.error?.includes('Failed to fetch')) {
          setError('Error de conexión con el servicio de validación. Verificando configuración...')
        } else if (reniecResult.error?.includes('No API key')) {
          setError('Error de configuración del servicio. Contacta al administrador.')
        } else {
          setError(reniecResult.error || 'DNI no encontrado en RENIEC')
        }
        onSearchResult(null, null)
      }
    } catch (error) {
      console.error('Error en búsqueda:', error)
      
      // Manejo específico de errores
      if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
        setError('Error de conexión. Verifica tu conexión a internet e inténtalo nuevamente.')
      } else if (error instanceof Error) {
        if (error.message.includes('406')) {
          setError('Error de permisos en la base de datos. Contacta al administrador.')
        } else if (error.message.includes('CORS')) {
          setError('Error de configuración del servidor. Contacta al administrador.')
        } else {
          setError(`Error inesperado: ${error.message}`)
        }
      } else {
        setError('Error desconocido al realizar la búsqueda. Inténtalo nuevamente.')
      }
      
      setSearchResult('not-found')
    } finally {
      setLoading(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  const resetSearch = () => {
    setDni('')
    setError('')
    setSearchResult('none')
  }

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="text-violet-800 flex items-center gap-2">
          <Search className="h-5 w-5" />
          Búsqueda por DNI
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Campo de búsqueda */}
          <div className="flex gap-3">
            <div className="flex-1">
              <Input
                placeholder="Ingresa el número de DNI (8 dígitos)"
                value={dni}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, '').slice(0, 8)
                  setDni(value)
                  if (error) setError('')
                }}
                onKeyPress={handleKeyPress}
                maxLength={8}
                className="text-center text-lg font-mono"
                disabled={loading}
              />
            </div>
            <Button
              onClick={handleSearch}
              disabled={loading || !dni.trim()}
              className="bg-violet-600 hover:bg-violet-700 text-white min-w-[120px]"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Buscando...
                </>
              ) : (
                <>
                  <Search className="h-4 w-4 mr-2" />
                  Buscar
                </>
              )}
            </Button>
          </div>

          {/* Mensajes de error */}
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Resultado de búsqueda en Supabase */}
          {searchResult === 'found-supabase' && (
            <Alert className="border-green-200 bg-green-50 dark:border-0">
              <UserCheck className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">
                ✅ Cliente encontrado en la base de datos. Se mostrarán sus datos registrados.
              </AlertDescription>
            </Alert>
          )}

          {/* Resultado de búsqueda en RENIEC */}
          {searchResult === 'found-reniec' && (
            <Alert className="border-blue-200 bg-blue-50 dark:border-0">
              <UserCheck className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800">
                ✅ DNI válido encontrado en RENIEC. Se mostrarán los datos para confirmar el registro.
              </AlertDescription>
            </Alert>
          )}

          {/* No encontrado */}
          {searchResult === 'not-found' && !error && (
            <Alert className="border-orange-200 bg-orange-50 dark:border-0">
              <AlertCircle className="h-4 w-4 text-orange-600" />
              <AlertDescription className="text-orange-800">
                ⚠️ No se encontraron datos para este DNI en ninguna fuente.
              </AlertDescription>
            </Alert>
          )}

          {/* Botón para nueva búsqueda */}
          {searchResult !== 'none' && (
            <div className="flex justify-center">
              <Button
                variant="outline"
                onClick={resetSearch}
                className="text-violet-600 border-violet-300 hover:bg-violet-50 dark:border-0"
              >
                Nueva Búsqueda
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}