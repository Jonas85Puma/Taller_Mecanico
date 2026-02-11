import { useEffect, useState } from 'react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
    BarChart3,
    TrendingUp,
    Users,
    Car,
    Wrench,
    DollarSign,
    Package,
    ClipboardList,
    CheckCircle,
    Clock
} from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface Stats {
    totalOrdenes: number;
    ordenesCompletadas: number;
    ordenesActivas: number;
    totalClientes: number;
    totalVehiculos: number;
    totalServicios: number;
    ingresosMes: number;
    repuestosBajoStock: number;
}

export const ReportesPage = () => {
    const [stats, setStats] = useState<Stats>({
        totalOrdenes: 0,
        ordenesCompletadas: 0,
        ordenesActivas: 0,
        totalClientes: 0,
        totalVehiculos: 0,
        totalServicios: 0,
        ingresosMes: 0,
        repuestosBajoStock: 0
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadStats();
    }, []);

    const loadStats = async () => {
        try {
            setLoading(true);

            // Total órdenes
            const { count: totalOrdenes } = await supabase
                .from('ordenes_trabajo')
                .select('*', { count: 'exact', head: true });

            // Órdenes completadas (entregado)
            const { count: ordenesCompletadas } = await supabase
                .from('ordenes_trabajo')
                .select('*', { count: 'exact', head: true })
                .eq('estado', 'entregado');

            // Órdenes activas (no entregado, no cancelado)
            const { count: ordenesActivas } = await supabase
                .from('ordenes_trabajo')
                .select('*', { count: 'exact', head: true })
                .not('estado', 'in', '("entregado","cancelado")');

            // Total clientes
            const { count: totalClientes } = await supabase
                .from('clientes')
                .select('*', { count: 'exact', head: true });

            // Total vehículos
            const { count: totalVehiculos } = await supabase
                .from('vehiculos')
                .select('*', { count: 'exact', head: true });

            // Total servicios activos
            const { count: totalServicios } = await supabase
                .from('servicios')
                .select('*', { count: 'exact', head: true })
                .eq('activo', true);

            // Ingresos del mes (facturas pagadas)
            const startOfMonth = new Date();
            startOfMonth.setDate(1);
            startOfMonth.setHours(0, 0, 0, 0);

            const { data: facturasMes } = await supabase
                .from('facturas')
                .select('total')
                .eq('estado_pago', 'pagado')
                .gte('fecha_emision', startOfMonth.toISOString());

            const ingresosMes = facturasMes?.reduce((acc, f) => acc + (f.total || 0), 0) || 0;

            // Repuestos con bajo stock
            const { count: repuestosBajoStock } = await supabase
                .from('repuestos')
                .select('*', { count: 'exact', head: true })
                .lt('stock_actual', 10);

            setStats({
                totalOrdenes: totalOrdenes || 0,
                ordenesCompletadas: ordenesCompletadas || 0,
                ordenesActivas: ordenesActivas || 0,
                totalClientes: totalClientes || 0,
                totalVehiculos: totalVehiculos || 0,
                totalServicios: totalServicios || 0,
                ingresosMes,
                repuestosBajoStock: repuestosBajoStock || 0
            });
        } catch (error) {
            console.error('Error loading stats:', error);
        } finally {
            setLoading(false);
        }
    };

    const StatCard = ({ title, value, icon: Icon, color, suffix = '' }: {
        title: string;
        value: number | string;
        icon: any;
        color: string;
        suffix?: string;
    }) => (
        <Card className="hover:shadow-lg transition-shadow">
            <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm text-gray-500">{title}</p>
                        <p className={`text-2xl font-bold ${color}`}>
                            {loading ? '...' : `${value}${suffix}`}
                        </p>
                    </div>
                    <div className={`p-3 rounded-full ${color.replace('text-', 'bg-').replace('-600', '-100')}`}>
                        <Icon className={`h-6 w-6 ${color}`} />
                    </div>
                </div>
            </CardContent>
        </Card>
    );

    return (
        <DashboardLayout>
            <div className="space-y-6">
                {/* Header */}
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <BarChart3 className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
                        Reportes y Estadísticas
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-1">
                        Análisis de rendimiento del taller
                    </p>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard
                        title="Órdenes Totales"
                        value={stats.totalOrdenes}
                        icon={ClipboardList}
                        color="text-blue-600 dark:text-blue-400"
                    />
                    <StatCard
                        title="Órdenes Completadas"
                        value={stats.ordenesCompletadas}
                        icon={CheckCircle}
                        color="text-green-600 dark:text-green-400"
                    />
                    <StatCard
                        title="Órdenes Activas"
                        value={stats.ordenesActivas}
                        icon={Clock}
                        color="text-yellow-600 dark:text-yellow-400"
                    />
                    <StatCard
                        title="Ingresos del Mes"
                        value={`S/. ${stats.ingresosMes.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`}
                        icon={DollarSign}
                        color="text-emerald-600 dark:text-emerald-400"
                    />
                </div>

                {/* More Stats */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard
                        title="Clientes Registrados"
                        value={stats.totalClientes}
                        icon={Users}
                        color="text-purple-600 dark:text-purple-400"
                    />
                    <StatCard
                        title="Vehículos"
                        value={stats.totalVehiculos}
                        icon={Car}
                        color="text-cyan-600 dark:text-cyan-400"
                    />
                    <StatCard
                        title="Servicios Activos"
                        value={stats.totalServicios}
                        icon={Wrench}
                        color="text-orange-600 dark:text-orange-400"
                    />
                    <StatCard
                        title="Repuestos Bajo Stock"
                        value={stats.repuestosBajoStock}
                        icon={Package}
                        color="text-red-600 dark:text-red-400"
                    />
                </div>

                {/* Performance Cards */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
                                Tasa de Completado
                            </CardTitle>
                            <CardDescription className="dark:text-gray-400">Órdenes completadas vs totales</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="flex justify-between items-end">
                                    <span className="text-4xl font-bold text-green-600 dark:text-green-400">
                                        {stats.totalOrdenes > 0
                                            ? Math.round((stats.ordenesCompletadas / stats.totalOrdenes) * 100)
                                            : 0}%
                                    </span>
                                    <span className="text-gray-500 dark:text-gray-400">
                                        {stats.ordenesCompletadas} de {stats.totalOrdenes} órdenes
                                    </span>
                                </div>
                                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                                    <div
                                        className="bg-green-600 dark:bg-green-500 h-3 rounded-full transition-all duration-500"
                                        style={{
                                            width: `${stats.totalOrdenes > 0
                                                ? (stats.ordenesCompletadas / stats.totalOrdenes) * 100
                                                : 0}%`
                                        }}
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Package className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                                Estado del Inventario
                            </CardTitle>
                            <CardDescription className="dark:text-gray-400">Alertas de stock bajo</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="flex justify-between items-end">
                                    <span className={`text-4xl font-bold ${stats.repuestosBajoStock > 5 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                                        {stats.repuestosBajoStock}
                                    </span>
                                    <span className="text-gray-500 dark:text-gray-400">
                                        repuestos requieren atención
                                    </span>
                                </div>
                                {stats.repuestosBajoStock > 0 ? (
                                    <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                                        <p className="text-red-700 dark:text-red-300 text-sm">
                                            ⚠️ Hay {stats.repuestosBajoStock} repuestos con stock por debajo del mínimo.
                                            Revisa el inventario para realizar pedidos.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                                        <p className="text-green-700 dark:text-green-300 text-sm">
                                            ✅ Todos los repuestos tienen stock suficiente.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </DashboardLayout>
    );
};
