import { useState, useEffect } from 'react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { useTheme } from '@/hooks/useTheme'
import { useAuth } from '@/hooks/useAuth'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { GenerateOrderModal } from '@/components/modals/GenerateOrderModal'
import { DashboardService, type DashboardStats, type OrdenReciente, type CitaProxima, type RendimientoMetrica } from '@/services/dashboardService'
import { useNavigate } from 'react-router-dom'
import {
  Users,
  Plus,
  Calendar,
  DollarSign,
  Loader2,
  Car,
  ClipboardList
} from 'lucide-react'
import { cn } from '@/lib/utils'

export function Dashboard() {
  const [generateOrderModalOpen, setGenerateOrderModalOpen] = useState(false)
  const { theme } = useTheme()
  const { user, perfil } = useAuth()
  const navigate = useNavigate()

  // Estados para datos reales
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [ordenes, setOrdenes] = useState<OrdenReciente[]>([])
  const [citas, setCitas] = useState<CitaProxima[]>([])
  const [rendimiento, setRendimiento] = useState<RendimientoMetrica | null>(null)
  const [loading, setLoading] = useState(true)

  // Cargar datos del dashboard
  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    setLoading(true)
    try {
      const [statsData, ordenesData, citasData, rendimientoData] = await Promise.all([
        DashboardService.getStats(),
        DashboardService.getOrdenesRecientes(5),
        DashboardService.getProximasCitas(5),
        DashboardService.getRendimiento()
      ])

      setStats(statsData)
      setOrdenes(ordenesData)
      setCitas(citasData)
      setRendimiento(rendimientoData)
    } catch (error) {
      console.error('Error loading dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleOrderCreated = () => {
    loadDashboardData() // Recargar datos después de crear orden
  }

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('es-PE', {
      style: 'currency',
      currency: 'PEN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount)
  }

  const getEstadoBadge = (estado: string) => {
    const estados: Record<string, { class: string; label: string }> = {
      'recepcion': { class: 'bg-yellow-500/10 text-yellow-500', label: 'Recepción' },
      'diagnostico': { class: 'bg-orange-500/10 text-orange-500', label: 'Diagnóstico' },
      'en_progreso': { class: 'bg-blue-500/10 text-blue-500', label: 'En Progreso' },
      'completado': { class: 'bg-green-500/10 text-green-500', label: 'Completado' },
      'entregado': { class: 'bg-emerald-500/10 text-emerald-500', label: 'Entregado' },
      'cancelado': { class: 'bg-red-500/10 text-red-500', label: 'Cancelado' }
    }
    const config = estados[estado] || { class: 'bg-gray-500/10 text-gray-500', label: estado }
    return <Badge className={cn("border-none text-[10px] font-bold px-2 py-0.5", config.class)}>{config.label}</Badge>
  }

  // Construir tarjetas de estadísticas dinámicas
  const statsCards = stats ? [
    {
      title: 'Vehículos Registrados',
      value: stats.vehiculosActivos.toString(),
      change: `${stats.vehiculosChange >= 0 ? '+' : ''}${stats.vehiculosChange}%`,
      changeType: stats.vehiculosChange >= 0 ? 'positive' as const : 'negative' as const,
      icon: Car,
      description: 'Total en el sistema'
    },
    {
      title: 'Clientes Registrados',
      value: stats.clientesRegistrados.toString(),
      change: `+${stats.clientesChange}`,
      changeType: 'positive' as const,
      icon: Users,
      description: 'Nuevos este mes'
    },
    {
      title: 'Órdenes Pendientes',
      value: stats.ordenesPendientes.toString(),
      change: `${stats.ordenesChange} completadas`,
      changeType: 'positive' as const,
      icon: ClipboardList,
      description: 'En proceso actualmente'
    },
    {
      title: 'Ingresos del Mes',
      value: formatCurrency(stats.ingresosMes),
      change: `${stats.ingresosChange >= 0 ? '+' : ''}${stats.ingresosChange}%`,
      changeType: stats.ingresosChange >= 0 ? 'positive' as const : 'negative' as const,
      icon: DollarSign,
      description: 'Comparado con el anterior'
    }
  ] : []

  // Obtener nombre del usuario - priorizar perfil, luego metadata, luego email
  const userName = perfil?.nombre ||
    (user?.user_metadata?.nombre ? `${user.user_metadata.nombre}` : null) ||
    'Usuario'

  return (
    <DashboardLayout>
      <div className="w-full space-y-6 md:space-y-8">
        {/* Welcome Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className={cn(
              "text-2xl md:text-3xl font-bold tracking-tight",
              theme === 'dark' ? "text-white" : "text-slate-900"
            )}>
              Hola, {userName} <span className="text-slate-500 font-normal">👋</span>
            </h1>
            <p className="text-slate-500 text-sm md:text-base">Bienvenido de nuevo al panel de control.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className={cn(
                "hidden md:flex transition-colors",
                theme === 'dark' ? "border-neutral-900 text-slate-300 hover:bg-neutral-950" : "border-slate-200 text-slate-600 hover:bg-slate-50"
              )}
              onClick={() => navigate('/reportes')}
            >
              Ver Reportes
            </Button>
            <Button
              size="sm"
              className="bg-blue-600 hover:bg-blue-500 text-white font-semibold transition-all active:scale-[0.98]"
              onClick={() => setGenerateOrderModalOpen(true)}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Nueva Orden
            </Button>
          </div>
        </div>

        {/* Stats Grid */}
        {loading ? (
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className={cn(
                "transition-all duration-200 border shadow-sm animate-pulse",
                theme === 'dark' ? "bg-neutral-950/50 border-neutral-900" : "bg-white border-slate-200"
              )}>
                <CardHeader className="pb-2">
                  <div className="h-3 bg-slate-200 dark:bg-neutral-900 rounded w-24"></div>
                </CardHeader>
                <CardContent>
                  <div className="h-8 bg-slate-200 dark:bg-neutral-900 rounded w-16 mb-2"></div>
                  <div className="h-3 bg-slate-200 dark:bg-neutral-900 rounded w-20"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            {statsCards.map((stat, index) => {
              const Icon = stat.icon
              return (
                <Card key={index} className={cn(
                  "transition-all duration-200 border shadow-sm hover:shadow-md",
                  theme === 'dark'
                    ? "bg-neutral-950/50 border-neutral-900"
                    : "bg-white border-slate-200"
                )}>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                      {stat.title}
                    </CardTitle>
                    <Icon className={cn(
                      "h-4 w-4",
                      theme === 'dark' ? "text-slate-400" : "text-slate-500"
                    )} />
                  </CardHeader>
                  <CardContent>
                    <div className={cn(
                      "text-2xl font-bold",
                      theme === 'dark' ? "text-white" : "text-slate-900"
                    )}>{stat.value}</div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className={cn(
                        "text-[10px] font-bold px-1.5 py-0.5 rounded-full",
                        stat.changeType === 'positive' ? "text-green-500 bg-green-500/10" : "text-red-500 bg-red-500/10"
                      )}>
                        {stat.changeType === 'positive' ? '↑' : '↓'} {stat.change}
                      </span>
                      <span className="text-[10px] text-slate-500 font-medium">
                        {stat.description}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}

        {/* Main Sections Grid */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Recent Activity */}
          <Card className={cn(
            "lg:col-span-8 border shadow-sm",
            theme === 'dark' ? "bg-neutral-950/50 border-neutral-900" : "bg-white border-slate-200"
          )}>
            <CardHeader className="flex flex-row items-center justify-between pb-4">
              <div className="space-y-1">
                <CardTitle className={cn(
                  "text-lg font-bold",
                  theme === 'dark' ? "text-white" : "text-slate-900"
                )}>Órdenes Recientes</CardTitle>
                <CardDescription className="text-xs">Estado actual de las reparaciones</CardDescription>
              </div>
              <Button
                variant="link"
                size="sm"
                className="text-blue-500 font-semibold h-auto p-0"
                onClick={() => navigate('/ordenes')}
              >
                Ver Todo
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="p-8 flex justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
                </div>
              ) : ordenes.length === 0 ? (
                <div className="p-8 text-center text-slate-500">
                  <ClipboardList className="h-10 w-10 mx-auto mb-2 text-slate-400" />
                  <p>No hay órdenes recientes</p>
                </div>
              ) : (
                <div className={cn(
                  "divide-y",
                  theme === 'dark' ? "divide-slate-800" : "divide-slate-100"
                )}>
                  {ordenes.map((order) => (
                    <div key={order.id} className="p-4 flex items-center hover:bg-slate-500/5 transition-colors group cursor-pointer"
                      onClick={() => navigate('/ordenes')}>
                      <Avatar className="h-10 w-10 border border-slate-200/10">
                        <AvatarFallback className={cn(
                          "font-bold text-xs",
                          theme === 'dark' ? "bg-neutral-900 text-slate-300" : "bg-slate-100 text-slate-600"
                        )}>
                          {order.cliente.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="ml-4 flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className={cn(
                            "text-sm font-semibold truncate",
                            theme === 'dark' ? "text-white" : "text-slate-900"
                          )}>{order.cliente}</p>
                          <span className="text-[10px] font-medium text-slate-500">{order.numero_orden}</span>
                        </div>
                        <p className="text-xs text-slate-500 truncate">{order.vehiculo} · {order.servicio}</p>
                      </div>
                      {getEstadoBadge(order.estado)}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Appointments Sidebar */}
          <Card className={cn(
            "lg:col-span-4 border shadow-sm",
            theme === 'dark' ? "bg-neutral-950/50 border-neutral-900" : "bg-white border-slate-200"
          )}>
            <CardHeader className="pb-4">
              <CardTitle className={cn(
                "text-lg font-bold",
                theme === 'dark' ? "text-white" : "text-slate-900"
              )}>Órdenes Pendientes</CardTitle>
              <CardDescription className="text-xs">Por atender próximamente</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {loading ? (
                <div className="py-8 flex justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
                </div>
              ) : citas.length === 0 ? (
                <div className="py-8 text-center text-slate-500">
                  <Calendar className="h-8 w-8 mx-auto mb-2 text-slate-400" />
                  <p className="text-sm">No hay órdenes pendientes</p>
                </div>
              ) : (
                citas.map((cita, index) => (
                  <div key={cita.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-slate-500/5 transition-colors cursor-pointer"
                    onClick={() => navigate('/ordenes')}>
                    <div className={cn(
                      "mt-1 h-2 w-2 rounded-full flex-shrink-0",
                      index === 0 ? "bg-blue-500" : index === 1 ? "bg-orange-500" : "bg-slate-400"
                    )} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-blue-500">{cita.hora}</span>
                      </div>
                      <p className={cn(
                        "text-sm font-semibold truncate",
                        theme === 'dark' ? "text-white" : "text-slate-900"
                      )}>{cita.cliente}</p>
                      <p className="text-xs text-slate-500 truncate">{cita.vehiculo}</p>
                    </div>
                  </div>
                ))
              )}
              <Button
                variant="outline"
                className="w-full text-xs font-semibold h-9 mt-2"
                onClick={() => navigate('/ordenes')}
              >
                Ver Todas las Órdenes
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Bottom Metrics Section */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card className={cn(
            "border shadow-sm",
            theme === 'dark' ? "bg-neutral-950/50 border-neutral-900" : "bg-white border-slate-200"
          )}>
            <CardHeader>
              <CardTitle className={cn(
                "text-lg font-bold",
                theme === 'dark' ? "text-white" : "text-slate-900"
              )}>Rendimiento del Mes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {loading ? (
                <div className="py-4 flex justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="text-slate-500">Eficiencia Operativa</span>
                      <span className={theme === 'dark' ? "text-white" : "text-slate-900"}>
                        {rendimiento?.eficienciaOperativa || 0}%
                      </span>
                    </div>
                    <div className={cn(
                      "h-1.5 w-full rounded-full overflow-hidden",
                      theme === 'dark' ? "bg-neutral-900" : "bg-slate-100"
                    )}>
                      <div
                        className="h-full transition-all duration-500 rounded-full bg-blue-500"
                        style={{ width: `${rendimiento?.eficienciaOperativa || 0}%` }}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="text-slate-500">Órdenes Completadas</span>
                      <span className={theme === 'dark' ? "text-white" : "text-slate-900"}>
                        {rendimiento?.ordenesCompletadas || 0} de {rendimiento?.ordenesTotales || 0}
                      </span>
                    </div>
                    <div className={cn(
                      "h-1.5 w-full rounded-full overflow-hidden",
                      theme === 'dark' ? "bg-neutral-900" : "bg-slate-100"
                    )}>
                      <div
                        className="h-full transition-all duration-500 rounded-full bg-green-500"
                        style={{
                          width: rendimiento && rendimiento.ordenesTotales > 0
                            ? `${(rendimiento.ordenesCompletadas / rendimiento.ordenesTotales) * 100}%`
                            : '0%'
                        }}
                      />
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card className={cn(
            "border shadow-sm",
            theme === 'dark' ? "bg-neutral-950/50 border-neutral-900" : "bg-white border-slate-200"
          )}>
            <CardHeader>
              <CardTitle className={cn(
                "text-lg font-bold",
                theme === 'dark' ? "text-white" : "text-slate-900"
              )}>Resumen Financiero</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {loading ? (
                <div className="py-4 flex justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className={cn(
                      "p-4 rounded-lg",
                      theme === 'dark' ? "bg-slate-800/50" : "bg-slate-50"
                    )}>
                      <p className="text-xs text-slate-500 mb-1">Ingresos Mes</p>
                      <p className={cn(
                        "text-xl font-bold",
                        theme === 'dark' ? "text-white" : "text-slate-900"
                      )}>
                        {formatCurrency(stats?.ingresosMes || 0)}
                      </p>
                    </div>
                    <div className={cn(
                      "p-4 rounded-lg",
                      theme === 'dark' ? "bg-slate-800/50" : "bg-slate-50"
                    )}>
                      <p className="text-xs text-slate-500 mb-1">Órdenes Activas</p>
                      <p className={cn(
                        "text-xl font-bold",
                        theme === 'dark' ? "text-white" : "text-slate-900"
                      )}>
                        {stats?.ordenesPendientes || 0}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-green-500/10">
                    <span className="text-sm text-green-600 font-medium">Cambio vs mes anterior</span>
                    <span className="text-sm font-bold text-green-600">
                      {(stats?.ingresosChange ?? 0) >= 0 ? '+' : ''}{stats?.ingresosChange || 0}%
                    </span>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <GenerateOrderModal
        open={generateOrderModalOpen}
        onOpenChange={setGenerateOrderModalOpen}
        onOrderCreated={handleOrderCreated}
      />
    </DashboardLayout>
  )
}