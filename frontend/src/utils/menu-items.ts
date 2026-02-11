import {
  Car,
  Users,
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
  roles?: string[] // Optional: if defined, only listed roles can see it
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
    badge: null,
    roles: ['super_admin', 'admin', 'recepcionista']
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
    badge: null,
    roles: ['super_admin', 'admin', 'recepcionista']
  },
  {
    title: 'Gestión de Personal',
    icon: Users,
    href: '/personal',
    badge: null,
    roles: ['super_admin', 'admin']
  },
  {
    title: 'Servicios',
    icon: Wrench,
    href: '/servicios',
    badge: null,
    roles: ['super_admin', 'admin']
  },
  {
    title: 'Inventario',
    icon: Package,
    href: '/inventario',
    badge: '2',
    roles: ['super_admin', 'admin', 'almacenero']
  },
  {
    title: 'Facturación',
    icon: DollarSign,
    href: '/facturacion',
    badge: null,
    roles: ['super_admin', 'admin', 'recepcionista']
  },
  {
    title: 'Reportes',
    icon: BarChart3,
    href: '/reportes',
    badge: null,
    roles: ['super_admin', 'admin']
  },
  {
    title: 'Documentos',
    icon: FileText,
    href: '/documentos',
    badge: null,
    roles: ['super_admin', 'admin', 'recepcionista']
  }
]