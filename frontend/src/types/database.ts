export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      clientes: {
        Row: {
          id: string
          organizacion_id: string
          nombre_completo: string
          tipo_documento: string
          numero_documento: string
          direccion: string | null
          email: string | null
          telefono: string | null
          metadata: Json
          created_at: string
        }
        Insert: {
          id?: string
          organizacion_id: string
          nombre_completo: string
          tipo_documento?: string
          numero_documento: string
          direccion?: string | null
          email?: string | null
          telefono?: string | null
          metadata?: Json
          created_at?: string
        }
        Update: {
          id?: string
          organizacion_id?: string
          nombre_completo?: string
          tipo_documento?: string
          numero_documento?: string
          direccion?: string | null
          email?: string | null
          telefono?: string | null
          metadata?: Json
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clientes_organizacion_id_fkey"
            columns: ["organizacion_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          }
        ]
      }
      vehiculos: {
        Row: {
          id: string
          organizacion_id: string
          placa: string
          marca: string
          modelo: string
          anio: number | null
          vin: string | null
          color: string | null
          kilometraje_actual: number
          created_at: string
        }
        Insert: {
          id?: string
          organizacion_id: string
          placa: string
          marca: string
          modelo: string
          anio?: number | null
          vin?: string | null
          color?: string | null
          kilometraje_actual?: number
          created_at?: string
        }
        Update: {
          id?: string
          organizacion_id?: string
          placa?: string
          marca?: string
          modelo?: string
          anio?: number | null
          vin?: string | null
          color?: string | null
          kilometraje_actual?: number
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehiculos_organizacion_id_fkey"
            columns: ["organizacion_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          }
        ]
      }
      vehiculo_clientes: {
        Row: {
          id: string
          organizacion_id: string
          vehiculo_id: string
          cliente_id: string
          relacion: string
          es_actual: boolean
          fecha_inicio: string
          fecha_fin: string | null
          created_at: string
        }
        Insert: {
          id?: string
          organizacion_id: string
          vehiculo_id: string
          cliente_id: string
          relacion?: string
          es_actual?: boolean
          fecha_inicio?: string
          fecha_fin?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          organizacion_id?: string
          vehiculo_id?: string
          cliente_id?: string
          relacion?: string
          es_actual?: boolean
          fecha_inicio?: string
          fecha_fin?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehiculo_clientes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehiculo_clientes_organizacion_id_fkey"
            columns: ["organizacion_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehiculo_clientes_vehiculo_id_fkey"
            columns: ["vehiculo_id"]
            isOneToOne: false
            referencedRelation: "vehiculos"
            referencedColumns: ["id"]
          }
        ]
      }
      perfiles: {
        Row: {
          id: string
          organizacion_id: string | null
          rol: Database["public"]["Enums"]["user_role"]
          nombre_completo: string
          dni: string | null
          email: string | null // Added manually
          telefono: string | null
          activo: boolean
          metadata: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          organizacion_id?: string | null
          rol?: Database["public"]["Enums"]["user_role"]
          nombre_completo: string
          dni?: string | null
          telefono?: string | null
          activo?: boolean
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          organizacion_id?: string | null
          rol?: Database["public"]["Enums"]["user_role"]
          nombre_completo?: string
          dni?: string | null
          telefono?: string | null
          activo?: boolean
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "perfiles_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "perfiles_organizacion_id_fkey"
            columns: ["organizacion_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          }
        ]
      }
      repuestos: {
        Row: {
          id: string
          organizacion_id: string
          proveedor_id: string | null
          codigo_parte: string
          nombre: string
          marca: string | null
          descripcion: string | null
          precio_venta: number
          precio_costo: number
          stock_actual: number
          stock_minimo: number
          ubicacion: string | null
          created_at: string
        }
        Insert: {
          id?: string
          organizacion_id: string
          proveedor_id?: string | null
          codigo_parte: string
          nombre: string
          marca?: string | null
          descripcion?: string | null
          precio_venta: number
          precio_costo: number
          stock_actual?: number
          stock_minimo?: number
          ubicacion?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          organizacion_id?: string
          proveedor_id?: string | null
          codigo_parte?: string
          nombre?: string
          marca?: string | null
          descripcion?: string | null
          precio_venta?: number
          precio_costo?: number
          stock_actual?: number
          stock_minimo?: number
          ubicacion?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "repuestos_organizacion_id_fkey"
            columns: ["organizacion_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          }
        ]
      }
      servicios: {
        Row: {
          id: string
          organizacion_id: string
          nombre: string
          descripcion: string | null
          precio_estandar: number
          tiempo_estimado_minutos: number | null
          activo: boolean
          created_at: string
        }
        Insert: {
          id?: string
          organizacion_id: string
          nombre: string
          descripcion?: string | null
          precio_estandar: number
          tiempo_estimado_minutos?: number | null
          activo?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          organizacion_id?: string
          nombre?: string
          descripcion?: string | null
          precio_estandar?: number
          tiempo_estimado_minutos?: number | null
          activo?: boolean
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "servicios_organizacion_id_fkey"
            columns: ["organizacion_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          }
        ]
      }
      ordenes_trabajo: {
        Row: {
          id: string
          numero_orden: number
          organizacion_id: string
          vehiculo_id: string
          cliente_id: string
          cotizacion_id: string | null
          mecanico_asignado_id: string | null
          recepcionista_id: string
          estado: Database["public"]["Enums"]["ot_status"]
          diagnostico_cliente: string | null
          diagnostico_tecnico: string | null
          recomendaciones: string | null
          kilometraje_ingreso: number
          nivel_combustible: string | null
          total_estimado: number
          fecha_prometida: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          numero_orden?: number
          organizacion_id: string
          vehiculo_id: string
          cliente_id: string
          cotizacion_id?: string | null
          mecanico_asignado_id?: string | null
          recepcionista_id: string
          estado?: Database["public"]["Enums"]["ot_status"]
          diagnostico_cliente?: string | null
          diagnostico_tecnico?: string | null
          recomendaciones?: string | null
          kilometraje_ingreso: number
          nivel_combustible?: string | null
          total_estimado?: number
          fecha_prometida?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          numero_orden?: number
          organizacion_id?: string
          vehiculo_id?: string
          cliente_id?: string
          cotizacion_id?: string | null
          mecanico_asignado_id?: string | null
          recepcionista_id?: string
          estado?: Database["public"]["Enums"]["ot_status"]
          diagnostico_cliente?: string | null
          diagnostico_tecnico?: string | null
          recomendaciones?: string | null
          kilometraje_ingreso?: number
          nivel_combustible?: string | null
          total_estimado?: number
          fecha_prometida?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ordenes_trabajo_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordenes_trabajo_organizacion_id_fkey"
            columns: ["organizacion_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordenes_trabajo_vehiculo_id_fkey"
            columns: ["vehiculo_id"]
            isOneToOne: false
            referencedRelation: "vehiculos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordenes_trabajo_mecanico_asignado_id_fkey"
            columns: ["mecanico_asignado_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordenes_trabajo_recepcionista_id_fkey"
            columns: ["recepcionista_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          }
        ]
      }
      ot_detalles: {
        Row: {
          id: string
          ot_id: string
          tipo: 'servicio' | 'repuesto'
          servicio_id: string | null
          repuesto_id: string | null
          cantidad: number
          precio_unitario: number
          subtotal: number
          mecanico_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          ot_id: string
          tipo: 'servicio' | 'repuesto'
          servicio_id?: string | null
          repuesto_id?: string | null
          cantidad?: number
          precio_unitario: number
          mecanico_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          ot_id?: string
          tipo?: 'servicio' | 'repuesto'
          servicio_id?: string | null
          repuesto_id?: string | null
          cantidad?: number
          precio_unitario?: number
          mecanico_id?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ot_detalles_ot_id_fkey"
            columns: ["ot_id"]
            isOneToOne: false
            referencedRelation: "ordenes_trabajo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ot_detalles_repuesto_id_fkey"
            columns: ["repuesto_id"]
            isOneToOne: false
            referencedRelation: "repuestos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ot_detalles_servicio_id_fkey"
            columns: ["servicio_id"]
            isOneToOne: false
            referencedRelation: "servicios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ot_detalles_mecanico_id_fkey"
            columns: ["mecanico_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          }
        ]
      }
      facturas: {
        Row: {
          id: string
          organizacion_id: string
          ot_id: string | null
          cliente_id: string
          serie: string
          correlativo: number
          fecha_emision: string
          subtotal: number
          igv: number
          total: number
          estado_pago: string
          external_id: string | null
        }
        Insert: {
          id?: string
          organizacion_id: string
          ot_id?: string | null
          cliente_id: string
          serie: string
          correlativo: number
          fecha_emision?: string
          subtotal: number
          igv: number
          total: number
          estado_pago?: string
          external_id?: string | null
        }
        Update: {
          id?: string
          organizacion_id?: string
          ot_id?: string | null
          cliente_id?: string
          serie?: string
          correlativo?: number
          fecha_emision?: string
          subtotal?: number
          igv?: number
          total?: number
          estado_pago?: string
          external_id?: string | null
        }
        Relationships: []
      }
      organizaciones: {
        Row: {
          id: string
          nombre: string
          ruc: string
          direccion: string | null
          telefono: string | null
          email: string | null
          logo_url: string | null
          configuracion: Json
          metadata: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          nombre: string
          ruc: string
          direccion?: string | null
          telefono?: string | null
          email?: string | null
          logo_url?: string | null
          configuracion?: Json
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          nombre?: string
          ruc?: string
          direccion?: string | null
          telefono?: string | null
          email?: string | null
          logo_url?: string | null
          configuracion?: Json
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      completar_orden_con_pago: {
        Args: {
          p_orden_id: string
          p_datos_completos: Json
        }
        Returns: Json
      }
      get_my_org_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
    }
    Enums: {
      ot_status: "pendiente" | "diagnostico" | "presupuestado" | "aprobado" | "en_progreso" | "control_calidad" | "listo" | "entregado" | "cancelado"
      user_role: "super_admin" | "admin" | "recepcionista" | "mecanico" | "almacenero"
    }
  }
}

export type RolUsuario = Database["public"]["Enums"]["user_role"]
export type EstadoOrden = Database["public"]["Enums"]["ot_status"]
export type MetodoPago = 'efectivo' | 'tarjeta_debito' | 'tarjeta_credito' | 'transferencia' | 'yape_plin'

export type Cliente = Database['public']['Tables']['clientes']['Row']
export type Vehiculo = Database['public']['Tables']['vehiculos']['Row']
export type OrdenTrabajo = Database['public']['Tables']['ordenes_trabajo']['Row']
export type OrdenDetalle = Database['public']['Tables']['ot_detalles']['Row']
export type Perfil = Database['public']['Tables']['perfiles']['Row']
export type Repuesto = Database['public']['Tables']['repuestos']['Row']
export type Servicio = Database['public']['Tables']['servicios']['Row']

export interface OrdenTrabajoConCliente extends OrdenTrabajo {
  clientes?: Cliente
  vehiculos?: Vehiculo
  mecanico?: Perfil
  recepcionista?: Perfil
  cliente_nombre?: string
  ot_detalles?: (OrdenDetalle & {
    repuestos?: Repuesto
    servicios?: { id: string, nombre: string }
  })[]
}
