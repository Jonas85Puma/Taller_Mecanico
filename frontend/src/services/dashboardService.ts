import { supabase } from '../lib/supabase';
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns';

export interface DashboardStats {
    vehiculosActivos: number;
    vehiculosChange: number;
    clientesRegistrados: number;
    clientesChange: number;
    ordenesPendientes: number;
    ordenesChange: number;
    ingresosMes: number;
    ingresosChange: number;
}

export interface OrdenReciente {
    id: string;
    numero_orden: string;
    cliente: string;
    vehiculo: string;
    servicio: string;
    estado: string;
    prioridad: string;
}

export interface CitaProxima {
    id: string;
    hora: string;
    cliente: string;
    vehiculo: string;
    servicio: string;
}

export interface RendimientoMetrica {
    ordenesCompletadas: number;
    ordenesTotales: number;
    eficienciaOperativa: number;
    tiempoPromedioDias: number;
}

export class DashboardService {
    // Obtener estadísticas del dashboard
    static async getStats(): Promise<DashboardStats> {
        const now = new Date();
        const currentMonthStart = startOfMonth(now);
        const currentMonthEnd = endOfMonth(now);
        const lastMonthStart = startOfMonth(subMonths(now, 1));
        const lastMonthEnd = endOfMonth(subMonths(now, 1));

        // Vehículos activos (que tienen órdenes activas)
        const { count: vehiculosActivos } = await supabase
            .from('vehiculos')
            .select('id', { count: 'exact', head: true });

        const { count: vehiculosLastMonth } = await supabase
            .from('vehiculos')
            .select('id', { count: 'exact', head: true })
            .lte('created_at', format(lastMonthEnd, 'yyyy-MM-dd'));

        // Clientes registrados
        const { count: clientesActuales } = await supabase
            .from('clientes')
            .select('id', { count: 'exact', head: true });

        const { count: clientesNuevosMes } = await supabase
            .from('clientes')
            .select('id', { count: 'exact', head: true })
            .gte('created_at', format(currentMonthStart, 'yyyy-MM-dd'))
            .lte('created_at', format(currentMonthEnd, 'yyyy-MM-dd'));

        // Órdenes pendientes (pendiente, diagnostico, en_progreso)
        const { count: ordenesPendientes } = await supabase
            .from('ordenes_trabajo')
            .select('id', { count: 'exact', head: true })
            .in('estado', ['pendiente', 'diagnostico', 'en_progreso'] as any[]);

        const { count: ordenesCompletadasMes } = await supabase
            .from('ordenes_trabajo')
            .select('id', { count: 'exact', head: true })
            .in('estado', ['listo', 'entregado'] as any[])
            .gte('updated_at', format(currentMonthStart, 'yyyy-MM-dd'));

        // Ingresos del mes (facturas pagadas)
        const { data: facturasMes } = await supabase
            .from('facturas')
            .select('total')
            .eq('estado_pago', 'pagado')
            .gte('fecha_emision', format(currentMonthStart, 'yyyy-MM-dd'))
            .lte('fecha_emision', format(currentMonthEnd, 'yyyy-MM-dd'));

        const { data: facturasMesAnterior } = await supabase
            .from('facturas')
            .select('total')
            .eq('estado_pago', 'pagado')
            .gte('fecha_emision', format(lastMonthStart, 'yyyy-MM-dd'))
            .lte('fecha_emision', format(lastMonthEnd, 'yyyy-MM-dd'));

        const ingresosMes = facturasMes?.reduce((sum, f) => sum + (Number(f.total) || 0), 0) || 0;
        const ingresosMesAnterior = facturasMesAnterior?.reduce((sum, f) => sum + (Number(f.total) || 0), 0) || 0;

        // Calcular porcentajes de cambio
        const calcChange = (current: number, previous: number): number => {
            if (previous === 0) return current > 0 ? 100 : 0;
            return Math.round(((current - previous) / previous) * 100);
        };

        return {
            vehiculosActivos: vehiculosActivos || 0,
            vehiculosChange: calcChange(vehiculosActivos || 0, vehiculosLastMonth || 0),
            clientesRegistrados: clientesActuales || 0,
            clientesChange: clientesNuevosMes || 0,
            ordenesPendientes: ordenesPendientes || 0,
            ordenesChange: ordenesCompletadasMes || 0,
            ingresosMes: ingresosMes,
            ingresosChange: calcChange(ingresosMes, ingresosMesAnterior)
        };
    }

    // Obtener órdenes recientes
    static async getOrdenesRecientes(limit: number = 5): Promise<OrdenReciente[]> {
        const { data, error } = await supabase
            .from('ordenes_trabajo')
            .select(`
        id,
        numero_orden,
        estado,
        diagnostico_cliente,
        vehiculos (
          placa,
          marca,
          modelo,
          vehiculo_clientes (
            es_actual,
            clientes (
              nombre_completo
            )
          )
        )
      `)
            .order('created_at', { ascending: false })
            .limit(limit);

        if (error) {
            console.error('Error fetching recent orders:', error);
            return [];
        }

        return (data || []).map((orden: any) => {
            const vehiculo = orden.vehiculos;
            const cliente = vehiculo?.vehiculo_clientes?.find((vc: any) => vc.es_actual)?.clientes;

            return {
                id: orden.id,
                numero_orden: orden.numero_orden || `ORD-${orden.id.slice(0, 8)}`,
                cliente: cliente?.nombre_completo || 'Cliente',
                vehiculo: vehiculo ? `${vehiculo.marca} ${vehiculo.modelo}` : 'Vehículo',
                servicio: orden.diagnostico_cliente?.slice(0, 50) || 'Sin descripción',
                estado: orden.estado || 'pendiente',
                prioridad: 'Media'
            };
        });
    }

    // Obtener próximas citas (órdenes en recepción o diagnóstico)
    static async getProximasCitas(limit: number = 5): Promise<CitaProxima[]> {
        const { data, error } = await supabase
            .from('ordenes_trabajo')
            .select(`
        id,
        numero_orden,
        created_at,
        diagnostico_cliente,
        vehiculos (
          placa,
          marca,
          modelo,
          vehiculo_clientes (
            es_actual,
            clientes (
              nombre_completo
            )
          )
        )
      `)
            .in('estado', ['pendiente', 'diagnostico'] as any[])
            .order('created_at', { ascending: true })
            .limit(limit);

        if (error) {
            console.error('Error fetching appointments:', error);
            return [];
        }

        return (data || []).map((orden: any) => {
            const vehiculo = orden.vehiculos;
            const cliente = vehiculo?.vehiculo_clientes?.find((vc: any) => vc.es_actual)?.clientes;
            const fecha = new Date(orden.created_at);

            return {
                id: orden.id,
                hora: format(fecha, 'HH:mm'),
                cliente: cliente?.nombre_completo || 'Cliente',
                vehiculo: vehiculo ? `${vehiculo.marca} ${vehiculo.modelo} (${vehiculo.placa})` : 'Vehículo',
                servicio: orden.diagnostico_cliente?.slice(0, 40) || 'Pendiente diagnóstico'
            };
        });
    }

    // Obtener métricas de rendimiento
    static async getRendimiento(): Promise<RendimientoMetrica> {
        const now = new Date();
        const currentMonthStart = startOfMonth(now);

        // Órdenes completadas este mes
        const { count: ordenesCompletadas } = await supabase
            .from('ordenes_trabajo')
            .select('id', { count: 'exact', head: true })
            .in('estado', ['listo', 'entregado'] as any[])
            .gte('updated_at', format(currentMonthStart, 'yyyy-MM-dd'));

        // Total órdenes del mes
        const { count: ordenesTotales } = await supabase
            .from('ordenes_trabajo')
            .select('id', { count: 'exact', head: true })
            .gte('created_at', format(currentMonthStart, 'yyyy-MM-dd'));

        // Calcular eficiencia
        const eficiencia = ordenesTotales && ordenesTotales > 0
            ? Math.round((ordenesCompletadas || 0) / ordenesTotales * 100)
            : 0;

        return {
            ordenesCompletadas: ordenesCompletadas || 0,
            ordenesTotales: ordenesTotales || 0,
            eficienciaOperativa: eficiencia,
            tiempoPromedioDias: 3 // Placeholder - requiere cálculo más complejo
        };
    }
}
