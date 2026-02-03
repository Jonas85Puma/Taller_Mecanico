import { useState } from 'react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { useTheme } from '@/hooks/useTheme'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { GenerateOrderModal } from '@/components/modals/GenerateOrderModal'
// import { useAuth } from '@/hooks/useAuth' // Comentado ya que no se usa actualmente

import {
  Users,
  Plus,
  Calendar,
  DollarSign,
  Settings
} from 'lucide-react'
import { cn } from '@/lib/utils'

const statsCards = [
  {
    title: 'Vehículos Activos',
    value: '127',
    change: '+12%',
    changeType: 'positive' as const,
    icon: Settings,
    description: 'Desde el mes pasado'
  },
  {
    title: 'Clientes Registrados',
    value: '89',
    change: '+8%',
    changeType: 'positive' as const,
    icon: Users,
    description: 'Nuevos este mes'
  },
  {
    title: 'Citas Programadas',
    value: '23',
    change: '+15%',
    changeType: 'positive' as const,
    icon: Calendar,
    description: 'Para esta semana'
  },
  {
    title: 'Ingresos del Mes',
    value: '$45,230',
    change: '+23%',
    changeType: 'positive' as const,
    icon: DollarSign,
    description: 'Comparado con el anterior'
  }
]

const recentOrders = [
  {
    id: 'ORD-001',
    vehicle: 'Toyota Corolla 2020',
    client: 'Juan Pérez',
    service: 'Cambio de aceite',
    status: 'En progreso',
    priority: 'Media'
  },
  {
    id: 'ORD-002',
    vehicle: 'Honda Civic 2019',
    client: 'María García',
    service: 'Revisión general',
    status: 'Pendiente',
    priority: 'Alta'
  },
  {
    id: 'ORD-003',
    vehicle: 'Ford Focus 2021',
    client: 'Carlos López',
    service: 'Reparación frenos',
    status: 'Completado',
    priority: 'Alta'
  }
]

const upcomingAppointments = [
  {
    time: '09:00',
    client: 'Ana Martínez',
    vehicle: 'Nissan Sentra 2018',
    service: 'Mantenimiento preventivo'
  },
  {
    time: '11:30',
    client: 'Roberto Silva',
    vehicle: 'Chevrolet Spark 2020',
    service: 'Diagnóstico motor'
  },
  {
    time: '14:00',
    client: 'Laura Rodríguez',
    vehicle: 'Hyundai Elantra 2019',
    service: 'Cambio de llantas'
  }
]



export function Dashboard() {
  const [generateOrderModalOpen, setGenerateOrderModalOpen] = useState(false)
  const { theme } = useTheme();

  const handleOrderCreated = () => {
    console.log('Nueva orden creada')
  }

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
              Hola, Jonathan <span className="text-slate-500 font-normal">👋</span>
            </h1>
            <p className="text-slate-500 text-sm md:text-base">Bienvenido de nuevo al panel de control.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline"
              size="sm"
              className={cn(
                "hidden md:flex transition-colors",
                theme === 'dark' ? "border-slate-800 text-slate-300 hover:bg-slate-900" : "border-slate-200 text-slate-600 hover:bg-slate-50"
              )}
            >
              Exportar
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
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          {statsCards.map((stat, index) => {
            const Icon = stat.icon
            return (
              <Card key={index} className={cn(
                "transition-all duration-200 border shadow-sm",
                theme === 'dark' 
                  ? "bg-slate-900/50 border-slate-800" 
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
                      vs mes anterior
                    </span>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Main Sections Grid */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Recent Activity */}
          <Card className={cn(
            "lg:col-span-8 border shadow-sm",
            theme === 'dark' ? "bg-slate-900/50 border-slate-800" : "bg-white border-slate-200"
          )}>
            <CardHeader className="flex flex-row items-center justify-between pb-4">
              <div className="space-y-1">
                <CardTitle className={cn(
                  "text-lg font-bold",
                  theme === 'dark' ? "text-white" : "text-slate-900"
                )}>Órdenes Recientes</CardTitle>
                <CardDescription className="text-xs">Estado actual de las reparaciones</CardDescription>
              </div>
              <Button variant="link" size="sm" className="text-blue-500 font-semibold h-auto p-0">Ver Todo</Button>
            </CardHeader>
            <CardContent className="p-0">
              <div className={cn(
                "divide-y",
                theme === 'dark' ? "divide-slate-800" : "divide-slate-100"
              )}>
                {recentOrders.map((order) => (
                  <div key={order.id} className="p-4 flex items-center hover:bg-slate-500/5 transition-colors group">
                    <Avatar className="h-10 w-10 border border-slate-200/10">
                      <AvatarFallback className={cn(
                        "font-bold text-xs",
                        theme === 'dark' ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-600"
                      )}>
                        {order.client.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="ml-4 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className={cn(
                          "text-sm font-semibold truncate",
                          theme === 'dark' ? "text-white" : "text-slate-900"
                        )}>{order.client}</p>
                        <span className="text-[10px] font-medium text-slate-500">{order.id}</span>
                      </div>
                      <p className="text-xs text-slate-500 truncate">{order.vehicle} · {order.service}</p>
                    </div>
                    <Badge className={cn(
                      "ml-4 border-none text-[10px] font-bold px-2 py-0.5",
                      order.status === 'Completado' ? "bg-green-500/10 text-green-500" : 
                      order.status === 'En progreso' ? "bg-blue-500/10 text-blue-500" : "bg-orange-500/10 text-orange-500"
                    )}>
                      {order.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Appointments Sidebar */}
          <Card className={cn(
            "lg:col-span-4 border shadow-sm",
            theme === 'dark' ? "bg-slate-900/50 border-slate-800" : "bg-white border-slate-200"
          )}>
            <CardHeader className="pb-4">
              <CardTitle className={cn(
                "text-lg font-bold",
                theme === 'dark' ? "text-white" : "text-slate-900"
              )}>Próximas Citas</CardTitle>
              <CardDescription className="text-xs">Agenda para el día de hoy</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {upcomingAppointments.map((appointment, index) => (
                <div key={index} className="flex items-start gap-3 p-2 rounded-lg hover:bg-slate-500/5 transition-colors">
                  <div className={cn(
                    "mt-1 h-2 w-2 rounded-full flex-shrink-0",
                    index === 0 ? "bg-blue-500" : index === 1 ? "bg-orange-500" : "bg-slate-400"
                  )} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-blue-500">{appointment.time}</span>
                    </div>
                    <p className={cn(
                      "text-sm font-semibold truncate",
                      theme === 'dark' ? "text-white" : "text-slate-900"
                    )}>{appointment.client}</p>
                    <p className="text-xs text-slate-500 truncate">{appointment.vehicle}</p>
                  </div>
                </div>
              ))}
              <Button variant="outline" className="w-full text-xs font-semibold h-9 mt-2">
                Ver Calendario
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Bottom Metrics Section */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card className={cn(
            "border shadow-sm",
            theme === 'dark' ? "bg-slate-900/50 border-slate-800" : "bg-white border-slate-200"
          )}>
            <CardHeader>
              <CardTitle className={cn(
                "text-lg font-bold",
                theme === 'dark' ? "text-white" : "text-slate-900"
              )}>Rendimiento Operativo</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {[
                { label: "Eficiencia Operativa", value: 85, color: "bg-blue-500" },
                { label: "Satisfacción del Cliente", value: 92, color: "bg-green-500" }
              ].map((metric, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-500">{metric.label}</span>
                    <span className={theme === 'dark' ? "text-white" : "text-slate-900"}>{metric.value}%</span>
                  </div>
                  <div className={cn(
                    "h-1.5 w-full rounded-full overflow-hidden",
                    theme === 'dark' ? "bg-slate-800" : "bg-slate-100"
                  )}>
                    <div 
                      className={cn("h-full transition-all duration-500 rounded-full", metric.color)} 
                      style={{ width: `${metric.value}%` }} 
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className={cn(
            "border shadow-sm",
            theme === 'dark' ? "bg-slate-900/50 border-slate-800" : "bg-white border-slate-200"
          )}>
            <CardHeader>
              <CardTitle className={cn(
                "text-lg font-bold",
                theme === 'dark' ? "text-white" : "text-slate-900"
              )}>Recursos y Tiempo</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {[
                { label: "Tiempo Promedio", value: 78, color: "bg-orange-500" },
                { label: "Uso de Recursos", value: 67, color: "bg-purple-500" }
              ].map((metric, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-500">{metric.label}</span>
                    <span className={theme === 'dark' ? "text-white" : "text-slate-900"}>{metric.value}%</span>
                  </div>
                  <div className={cn(
                    "h-1.5 w-full rounded-full overflow-hidden",
                    theme === 'dark' ? "bg-slate-800" : "bg-slate-100"
                  )}>
                    <div 
                      className={cn("h-full transition-all duration-500 rounded-full", metric.color)} 
                      style={{ width: `${metric.value}%` }} 
                    />
                  </div>
                </div>
              ))}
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