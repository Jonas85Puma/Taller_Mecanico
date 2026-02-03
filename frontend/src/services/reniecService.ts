// Servicio para validación de DNI con RENIEC

// Tipos para la respuesta de RENIEC
export interface ReniecResponse {
  success: boolean;
  data?: {
    dni: string;
    nombres: string;
    apellido_paterno: string;
    apellido_materno: string;
    nombre_completo?: string;
    fecha_nacimiento?: string;
    ubigeo?: string;
    direccion?: string;
  };
  message?: string;
  error?: string;
}

// Interfaz para los datos mock de RENIEC
interface MockReniecData {
  dni: string;
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string;
  nombre_completo: string;
}

// Configuración del proxy local para RENIEC
const BACKEND_API_URL = import.meta.env.VITE_BACKEND_API_URL || 'http://localhost:3001';

export class ReniecService {
  // Validar DNI con RENIEC
  static async validateDni(dni: string): Promise<ReniecResponse> {
    try {
      // Validar formato de DNI
      if (!this.isValidDniFormat(dni)) {
        return {
          success: false,
          error: 'Formato de DNI inválido. Debe tener 8 dígitos.'
        };
      }

      // Realizar petición al proxy local
      const response = await fetch(`${BACKEND_API_URL}/api/reniec/dni/${dni}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        if (response.status === 429) {
          const errorData = await response.json();
          return {
            success: false,
            error: errorData.error || 'Demasiadas solicitudes. Intente nuevamente en unos minutos.'
          };
        }
        
        if (response.status === 503) {
          const errorData = await response.json();
          return {
            success: false,
            error: 'Servicio RENIEC no configurado',
            message: errorData.message || 'El servicio de validación RENIEC requiere configuración adicional'
          };
        }
        
        throw new Error(`Error HTTP: ${response.status}`);
      }

      const result = await response.json();

      // El proxy devuelve una estructura normalizada
      if (result.success && result.data) {
        return {
          success: true,
          data: {
            dni: result.data.dni,
            nombres: result.data.nombres || '',
            apellido_paterno: result.data.apellido_paterno || '',
            apellido_materno: result.data.apellido_materno || '',
            nombre_completo: result.data.nombre_completo || `${result.data.apellido_paterno} ${result.data.apellido_materno} ${result.data.nombres}`.trim(),
            fecha_nacimiento: result.data.fecha_nacimiento || '',
            ubigeo: result.data.ubigeo,
            direccion: result.data.direccion
          }
        };
      } else {
        return {
          success: false,
          error: result.error || 'DNI no encontrado en RENIEC'
        };
      }

    } catch (error) {
      console.error('Error al validar DNI con RENIEC:', error);
      
      // En caso de error, usar validación mock para desarrollo
      console.warn('Usando validación mock debido a error en API RENIEC');
      return this.mockValidation(dni);
    }
  }

  // Validar formato de DNI
  static isValidDniFormat(dni: string): boolean {
    const dniRegex = /^\d{8}$/;
    return dniRegex.test(dni);
  }

  // Validación mock para desarrollo (cuando no hay acceso a RENIEC)
  private static mockValidation(dni: string): ReniecResponse {
    // Lista de DNIs mock para pruebas
    const mockData: { [key: string]: MockReniecData } = {
      '12345678': {
        dni: '12345678',
        nombres: 'JUAN CARLOS',
        apellido_paterno: 'GARCIA',
        apellido_materno: 'LOPEZ',
        nombre_completo: 'GARCIA LOPEZ JUAN CARLOS'
      },
      '87654321': {
        dni: '87654321',
        nombres: 'MARIA ELENA',
        apellido_paterno: 'RODRIGUEZ',
        apellido_materno: 'MARTINEZ',
        nombre_completo: 'RODRIGUEZ MARTINEZ MARIA ELENA'
      },
      '11111111': {
        dni: '11111111',
        nombres: 'CARLOS ALBERTO',
        apellido_paterno: 'FERNANDEZ',
        apellido_materno: 'SILVA',
        nombre_completo: 'FERNANDEZ SILVA CARLOS ALBERTO'
      },
      '22222222': {
        dni: '22222222',
        nombres: 'ANA LUCIA',
        apellido_paterno: 'TORRES',
        apellido_materno: 'VARGAS',
        nombre_completo: 'TORRES VARGAS ANA LUCIA'
      }
    };

    if (mockData[dni]) {
      return {
        success: true,
        data: mockData[dni]
      };
    } else {
      return {
        success: false,
        error: 'DNI no encontrado (datos mock)'
      };
    }
  }

  // Formatear nombre completo
  static formatFullName(nombres: string, apellidoPaterno: string, apellidoMaterno: string): string {
    return `${nombres} ${apellidoPaterno} ${apellidoMaterno}`.trim();
  }

  // Validar y obtener datos de DNI (método principal)
  static async getDniData(dni: string): Promise<ReniecResponse> {
    return this.validateDni(dni);
  }

  // Verificar si un DNI es válido (solo formato)
  static isDniValid(dni: string): boolean {
    return this.isValidDniFormat(dni);
  }

  // Limpiar DNI (remover espacios y caracteres no numéricos)
  static cleanDni(dni: string): string {
    return dni.replace(/\D/g, '');
  }

  // Validar múltiples DNIs
  static async validateMultipleDnis(dnis: string[]): Promise<{ [dni: string]: ReniecResponse }> {
    const results: { [dni: string]: ReniecResponse } = {};
    
    for (const dni of dnis) {
      const cleanedDni = this.cleanDni(dni);
      results[cleanedDni] = await this.validateDni(cleanedDni);
      
      // Pequeña pausa para evitar saturar la API
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    return results;
  }
}