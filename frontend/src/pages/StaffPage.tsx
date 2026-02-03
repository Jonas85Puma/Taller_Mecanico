import React from 'react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { RegisterForm } from '@/components/auth/RegisterForm'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Users, UserPlus, ShieldCheck } from 'lucide-react'
import { useTheme } from '@/hooks/useTheme'
import { cn } from '@/lib/utils'

const StaffPage: React.FC = () => {
  const { theme } = useTheme();

  return (
    <DashboardLayout>
      <div className="w-full space-y-6">
        <div>
          <h1 className={cn(
            "text-3xl font-bold tracking-tight",
            theme === 'dark' ? "text-white" : "text-slate-900"
          )}>Gestión de Personal</h1>
          <p className="text-slate-400">Administra los usuarios y roles de tu taller</p>
        </div>

        <Tabs defaultValue="list" className="w-full">
          <TabsList className={cn(
            "border transition-colors",
            theme === 'dark' ? "bg-slate-800/50 border-slate-700" : "bg-slate-100 border-slate-200"
          )}>
            <TabsTrigger value="list" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Personal Activo
            </TabsTrigger>
            <TabsTrigger value="register" className="flex items-center gap-2">
              <UserPlus className="h-4 w-4" />
              Registrar Nuevo
            </TabsTrigger>
            <TabsTrigger value="permissions" className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4" />
              Permisos y Roles
            </TabsTrigger>
          </TabsList>

          <TabsContent value="list" className="mt-6">
            <Card className={cn(
              "border transition-colors",
              theme === 'dark' ? "bg-slate-900/40 border-slate-800/50" : "bg-white border-slate-200"
            )}>
              <CardHeader>
                <CardTitle className={theme === 'dark' ? "text-white" : "text-slate-900"}>Lista de Personal</CardTitle>
                <CardDescription className="text-slate-500">
                  Visualiza y gestiona el personal actual de tu organización.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <Users className="h-12 w-12 text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-500 font-medium">Módulo de lista en desarrollo...</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="register" className="mt-6">
            <div className="max-w-2xl mx-auto">
              <RegisterForm 
                onSuccess={() => {
                  alert('Usuario registrado exitosamente')
                }}
              />
            </div>
          </TabsContent>

          <TabsContent value="permissions" className="mt-6">
            <Card className={cn(
              "border transition-colors",
              theme === 'dark' ? "bg-slate-900/40 border-slate-800/50" : "bg-white border-slate-200"
            )}>
              <CardHeader>
                <CardTitle className={theme === 'dark' ? "text-white" : "text-slate-900"}>Configuración de Roles</CardTitle>
                <CardDescription className="text-slate-500">
                  Define qué puede hacer cada rol dentro del sistema.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { role: "SuperAdmin", color: "text-cyan-400", desc: "Control total sobre la plataforma y todas las organizaciones." },
                    { role: "Admin de Taller", color: "text-blue-400", desc: "Gestión completa de su propio taller, personal y finanzas." },
                    { role: "Mecánico", color: "text-slate-400", desc: "Acceso a órdenes de trabajo asignadas y actualización de estados." }
                  ].map((item, i) => (
                    <div key={i} className={cn(
                      "p-4 rounded-lg border transition-colors",
                      theme === 'dark' ? "bg-slate-950/50 border-slate-800" : "bg-slate-50 border-slate-100"
                    )}>
                      <h3 className={cn("font-bold", item.color)}>{item.role}</h3>
                      <p className={cn(
                        "text-sm",
                        theme === 'dark' ? "text-slate-300" : "text-slate-600"
                      )}>{item.desc}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  )
}

export default StaffPage
