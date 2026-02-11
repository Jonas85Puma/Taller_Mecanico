import React from 'react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { Card, CardContent } from '@/components/ui/card'
import { useTheme } from '@/hooks/useTheme'
import { cn } from '@/lib/utils'
interface PlaceholderPageProps {
  title: string
  description: string
  icon: React.ElementType
}

export const PlaceholderPage: React.FC<PlaceholderPageProps> = ({ title, description, icon: Icon }) => {
  const { theme } = useTheme()

  return (
    <DashboardLayout>
      <div className="w-full space-y-6">
        <div className="space-y-1">
          <h1 className={cn(
            "text-2xl md:text-3xl font-bold tracking-tight",
            theme === 'dark' ? "text-white" : "text-slate-900"
          )}>
            {title}
          </h1>
          <p className="text-slate-500 text-sm md:text-base">{description}</p>
        </div>

        <Card className={cn(
          "border shadow-sm",
          theme === 'dark' ? "bg-neutral-950/50 border-neutral-900" : "bg-white border-slate-200"
        )}>
          <CardContent className="flex flex-col items-center justify-center py-24 text-center">
            <div className={cn(
              "p-4 rounded-full mb-4",
              theme === 'dark' ? "bg-neutral-900 text-slate-400" : "bg-slate-50 text-slate-400"
            )}>
              <Icon className="h-12 w-12" />
            </div>
            <h2 className={cn(
              "text-xl font-semibold mb-2",
              theme === 'dark' ? "text-slate-200" : "text-slate-700"
            )}>
              Módulo en Desarrollo
            </h2>
            <p className="text-slate-500 max-w-sm">
              Estamos trabajando para traerte las mejores herramientas de gestión para {title.toLowerCase()}.
            </p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
