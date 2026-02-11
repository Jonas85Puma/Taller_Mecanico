import { supabase } from '@/lib/supabase'

export interface MenuBadges {
    vehiculos: number
    ordenesPendientes: number
    inventarioBajo: number
}

export async function getMenuBadges(): Promise<MenuBadges> {
    try {
        // Execute all counts in parallel
        const [vehiculosResult, ordenesResult, inventarioResult] = await Promise.all([
            // Count of vehicles
            supabase
                .from('vehiculos')
                .select('id', { count: 'exact', head: true }),

            // Count of pending orders (not completed/cancelled/entregado)
            supabase
                .from('ordenes_trabajo')
                .select('id', { count: 'exact', head: true })
                .not('estado', 'in', '(completado,cancelado,entregado)'),

            // Count of inventory items with low stock (stock <= 5)
            supabase
                .from('inventario' as any)
                .select('id', { count: 'exact', head: true })
                .lte('stock_actual', 5)
        ])

        return {
            vehiculos: vehiculosResult.count || 0,
            ordenesPendientes: ordenesResult.count || 0,
            inventarioBajo: inventarioResult.count || 0
        }
    } catch {
        // Return zeros on error to not break the UI
        return {
            vehiculos: 0,
            ordenesPendientes: 0,
            inventarioBajo: 0
        }
    }
}
