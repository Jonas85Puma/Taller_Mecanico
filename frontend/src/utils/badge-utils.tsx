import { Badge } from '@/components/ui/badge'

// Funciones para generar badges de estado y prioridad
export const getStatusBadge = (status: string) => {
  switch (status) {
    case 'Completado':
      return <Badge variant='default' className='bg-green-100 text-green-800 hover:bg-green-200 transition-colors'>Completado</Badge>
    case 'En progreso':
      return <Badge variant='default' className='bg-violet-100 text-violet-800 hover:bg-violet-200 transition-colors'>En progreso</Badge>
    case 'Pendiente':
      return <Badge variant='default' className='bg-yellow-100 text-yellow-800 hover:bg-yellow-200 transition-colors'>Pendiente</Badge>
    default:
      return <Badge variant='secondary' className='hover:bg-secondary/80 transition-colors'>{status}</Badge>
  }
}

export const getPriorityBadge = (priority: string) => {
  switch (priority) {
    case 'Alta':
      return <Badge variant='destructive' className='hover:bg-destructive/90 transition-colors'>Alta</Badge>
    case 'Media':
      return <Badge variant='default' className='hover:bg-primary/90 transition-colors'>Media</Badge>
    case 'Baja':
      return <Badge variant='secondary' className='hover:bg-secondary/80 transition-colors'>Baja</Badge>
    default:
      return <Badge variant='secondary' className='hover:bg-secondary/80 transition-colors'>{priority}</Badge>
  }
}