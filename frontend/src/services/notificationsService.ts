import { supabase } from '../lib/supabase';

export interface Notification {
    id: string;
    tipo: 'orden_nueva' | 'orden_completada' | 'pago_recibido' | 'diagnostico_listo' | 'vehiculo_listo' | 'alerta';
    titulo: string;
    mensaje: string;
    leido: boolean;
    fecha_creacion: string;
    orden_id?: string;
    usuario_id?: string;
    metadata?: Record<string, any>;
}

// Notificaciones simuladas basadas en eventos del sistema
export class NotificationsService {
    private static notifications: Notification[] = [];
    private static listeners: Set<(notifications: Notification[]) => void> = new Set();

    // Generar notificaciones basadas en órdenes recientes
    static async getNotifications(): Promise<Notification[]> {
        try {
            // Obtener órdenes recientes para generar notificaciones
            const { data: ordenes, error } = await supabase
                .from('ordenes_trabajo')
                .select(`
          id,
          numero_orden,
          estado,
          created_at,
          updated_at,
          vehiculos (
            placa,
            marca,
            modelo
          )
        `)
                .order('updated_at', { ascending: false })
                .limit(10);

            if (error) throw error;

            const notifications: Notification[] = [];
            const now = new Date();

            ordenes?.forEach((orden: any) => {
                const ordenDate = new Date(orden.updated_at || orden.created_at);
                const diffHours = (now.getTime() - ordenDate.getTime()) / (1000 * 60 * 60);

                // Solo mostrar notificaciones de las últimas 24 horas
                if (diffHours <= 24) {
                    const vehiculo = orden.vehiculos;
                    const vehiculoInfo = vehiculo ? `${vehiculo.marca} ${vehiculo.modelo} (${vehiculo.placa})` : 'Vehículo';

                    switch (orden.estado) {
                        case 'recepcion':
                            notifications.push({
                                id: `${orden.id}-recepcion`,
                                tipo: 'orden_nueva',
                                titulo: 'Nueva orden recibida',
                                mensaje: `Orden #${orden.numero_orden} - ${vehiculoInfo}`,
                                leido: diffHours > 4, // Marcar como leída si tiene más de 4 horas
                                fecha_creacion: orden.created_at,
                                orden_id: orden.id
                            });
                            break;
                        case 'diagnostico':
                            notifications.push({
                                id: `${orden.id}-diagnostico`,
                                tipo: 'diagnostico_listo',
                                titulo: 'Diagnóstico pendiente',
                                mensaje: `Orden #${orden.numero_orden} requiere diagnóstico`,
                                leido: diffHours > 4,
                                fecha_creacion: orden.updated_at,
                                orden_id: orden.id
                            });
                            break;
                        case 'en_progreso':
                            notifications.push({
                                id: `${orden.id}-progreso`,
                                tipo: 'alerta',
                                titulo: 'Trabajo en progreso',
                                mensaje: `Orden #${orden.numero_orden} - ${vehiculoInfo} en reparación`,
                                leido: diffHours > 2,
                                fecha_creacion: orden.updated_at,
                                orden_id: orden.id
                            });
                            break;
                        case 'completado':
                            notifications.push({
                                id: `${orden.id}-completado`,
                                tipo: 'vehiculo_listo',
                                titulo: 'Vehículo listo',
                                mensaje: `Orden #${orden.numero_orden} completada - ${vehiculoInfo}`,
                                leido: diffHours > 1,
                                fecha_creacion: orden.updated_at,
                                orden_id: orden.id
                            });
                            break;
                        case 'entregado':
                            if (diffHours <= 4) {
                                notifications.push({
                                    id: `${orden.id}-entregado`,
                                    tipo: 'pago_recibido',
                                    titulo: 'Orden entregada',
                                    mensaje: `Orden #${orden.numero_orden} entregada al cliente`,
                                    leido: true,
                                    fecha_creacion: orden.updated_at,
                                    orden_id: orden.id
                                });
                            }
                            break;
                    }
                }
            });

            // Ordenar por fecha más reciente
            notifications.sort((a, b) =>
                new Date(b.fecha_creacion).getTime() - new Date(a.fecha_creacion).getTime()
            );

            this.notifications = notifications;
            return notifications;
        } catch (error) {
            console.error('Error loading notifications:', error);
            return [];
        }
    }

    // Obtener conteo de no leídas
    static getUnreadCount(): number {
        return this.notifications.filter(n => !n.leido).length;
    }

    // Marcar como leída
    static markAsRead(id: string): void {
        const notification = this.notifications.find(n => n.id === id);
        if (notification) {
            notification.leido = true;
            this.notifyListeners();
        }
    }

    // Marcar todas como leídas
    static markAllAsRead(): void {
        this.notifications.forEach(n => n.leido = true);
        this.notifyListeners();
    }

    // Suscribirse a cambios
    static subscribe(listener: (notifications: Notification[]) => void): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    private static notifyListeners(): void {
        this.listeners.forEach(listener => listener(this.notifications));
    }

    // Formatear tiempo relativo
    static formatRelativeTime(dateString: string): string {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'Ahora';
        if (diffMins < 60) return `Hace ${diffMins} min`;
        if (diffHours < 24) return `Hace ${diffHours}h`;
        if (diffDays === 1) return 'Ayer';
        return `Hace ${diffDays} días`;
    }
}
