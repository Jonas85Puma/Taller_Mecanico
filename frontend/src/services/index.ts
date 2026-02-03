// Exportar todos los servicios
export { ClientesService } from './clientesService';
export { VehiculosService } from './vehiculosService';
export { ordenesTrabajoService } from './ordenesTrabajoService';
export { RepuestosService } from './repuestosService';
export { ItemsOrdenTrabajoService } from './itemsOrdenTrabajoService';
export { FacturasService } from './facturasService';
export { UsuariosService } from './usuariosService';
export { ReniecService } from './reniecService';

// Tipos de base de datos
import type { Database } from '../types/database';
export type { Database };

// Re-exportar tipos específicos para facilitar el uso
export type Cliente = Database['public']['Tables']['clientes']['Row'];
export type ClienteInsert = Database['public']['Tables']['clientes']['Insert'];
export type ClienteUpdate = Database['public']['Tables']['clientes']['Update'];

export type Vehiculo = Database['public']['Tables']['vehiculos']['Row'];
export type VehiculoInsert = Database['public']['Tables']['vehiculos']['Insert'];
export type VehiculoUpdate = Database['public']['Tables']['vehiculos']['Update'];

export type OrdenTrabajo = Database['public']['Tables']['ordenes_trabajo']['Row'];
export type OrdenTrabajoInsert = Database['public']['Tables']['ordenes_trabajo']['Insert'];
export type OrdenTrabajoUpdate = Database['public']['Tables']['ordenes_trabajo']['Update'];

export type Repuesto = Database['public']['Tables']['repuestos']['Row'];
export type RepuestoInsert = Database['public']['Tables']['repuestos']['Insert'];
export type RepuestoUpdate = Database['public']['Tables']['repuestos']['Update'];

export type ItemOrdenTrabajo = Database['public']['Tables']['ot_detalles']['Row'];
export type ItemOrdenTrabajoInsert = Database['public']['Tables']['ot_detalles']['Insert'];
export type ItemOrdenTrabajoUpdate = Database['public']['Tables']['ot_detalles']['Update'];

// El tipo MovimientoInventario ya no existe en el schema SQL actual, se maneja vía auditoría o triggers
// export type MovimientoInventario = Database['public']['Tables']['movimientos_inventario']['Row'];

export type Factura = Database['public']['Tables']['facturas']['Row'];
export type FacturaInsert = Database['public']['Tables']['facturas']['Insert'];
export type FacturaUpdate = Database['public']['Tables']['facturas']['Update'];

export type Usuario = Database['public']['Tables']['perfiles']['Row'];
export type UsuarioInsert = Database['public']['Tables']['perfiles']['Insert'];
export type UsuarioUpdate = Database['public']['Tables']['perfiles']['Update'];

// Enums y tipos auxiliares
export type { RolUsuario, EstadoOrden, MetodoPago } from '../types/database';

// Exportar tipos de RENIEC
export type { ReniecResponse } from './reniecService';
