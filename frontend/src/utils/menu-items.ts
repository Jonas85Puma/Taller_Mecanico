import {
  Car,
  Users,
  Calendar,
  FileText,
  BarChart3,
  Wrench,
  DollarSign,
  Package,
  ClipboardList,
  Home,
  CheckCircle
} from 'lucide-react'
import type { ComponentType } from 'react'

export interface MenuItem {
  title: string
  icon: ComponentType<{ className?: string }>
  href: string
  badge: string | null
}

export const menuItems: MenuItem[] = [
  {
    title: 'Dashboard',
    icon: Home,
    href: '/dashboard',
    badge: null
  },
  {
    title: 'Vehículos',
    icon: Car,
    href: '/vehiculos',
    badge: '12'
  },
  {
    title: 'Clientes',
    icon: Users,
    href: '/clientes',
    badge: null
  },
  {
    title: 'Citas',
    icon: Calendar,
    href: '/citas',
    badge: '3'
  },
  {
    title: 'Órdenes de Trabajo',
    icon: ClipboardList,
    href: '/ordenes',
    badge: '5'
  },
  {
    title: 'Órdenes Completadas',
    icon: CheckCircle,
    href: '/ordenes-completadas',
    badge: null
  },
  {
    title: 'Gestión de Personal',
    icon: Users,
    href: '/personal',
    badge: null
  },
  {
    title: 'Servicios',
    icon: Wrench,
    href: '/servicios',
    badge: null
  },
  {
    title: 'Inventario',
    icon: Package,
    href: '/inventario',
    badge: '2'
  },
  {
    title: 'Facturación',
    icon: DollarSign,
    href: '/facturacion',
    badge: null
  },
  {
    title: 'Reportes',
    icon: BarChart3,
    href: '/reportes',
    badge: null
  },
  {
    title: 'Documentos',
    icon: FileText,
    href: '/documentos',
    badge: null
  }
]