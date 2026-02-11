import React, { useState, useEffect, useRef } from 'react';
import { Bell, Check, CheckCheck, Package, Wrench, CreditCard, AlertCircle, Car } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useTheme } from '@/hooks/useTheme';
import { NotificationsService, type Notification } from '@/services/notificationsService';
import { useNavigate } from 'react-router-dom';

export const NotificationsDropdown: React.FC = () => {
    const { theme } = useTheme();
    const navigate = useNavigate();
    const [isOpen, setIsOpen] = useState(false);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const unreadCount = notifications.filter(n => !n.leido).length;

    // Cargar notificaciones
    const loadNotifications = async () => {
        setLoading(true);
        try {
            const data = await NotificationsService.getNotifications();
            setNotifications(data);
        } catch (error) {
            console.error('Error loading notifications:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadNotifications();

        // Recargar cada 30 segundos
        const interval = setInterval(loadNotifications, 30000);

        return () => clearInterval(interval);
    }, []);

    // Cerrar al hacer click fuera
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const getNotificationIcon = (tipo: Notification['tipo']) => {
        switch (tipo) {
            case 'orden_nueva':
                return <Package className="h-4 w-4 text-blue-500" />;
            case 'diagnostico_listo':
                return <Wrench className="h-4 w-4 text-orange-500" />;
            case 'pago_recibido':
                return <CreditCard className="h-4 w-4 text-green-500" />;
            case 'vehiculo_listo':
                return <Car className="h-4 w-4 text-emerald-500" />;
            case 'orden_completada':
                return <Check className="h-4 w-4 text-green-500" />;
            case 'alerta':
                return <AlertCircle className="h-4 w-4 text-yellow-500" />;
            default:
                return <Bell className="h-4 w-4 text-gray-500" />;
        }
    };

    const handleNotificationClick = (notification: Notification) => {
        NotificationsService.markAsRead(notification.id);
        setNotifications(prev =>
            prev.map(n => n.id === notification.id ? { ...n, leido: true } : n)
        );

        // Navegar a la página de órdenes si hay orden_id
        if (notification.orden_id) {
            navigate('/ordenes');
        }

        setIsOpen(false);
    };

    const handleMarkAllAsRead = () => {
        NotificationsService.markAllAsRead();
        setNotifications(prev => prev.map(n => ({ ...n, leido: true })));
    };

    return (
        <div className="relative" ref={dropdownRef}>
            <Button
                variant="ghost"
                size="icon"
                className={cn(
                    "h-8 w-8 rounded-md relative transition-colors",
                    theme === 'dark' ? "text-slate-400 hover:text-blue-400" : "text-slate-500 hover:text-blue-600"
                )}
                onClick={() => setIsOpen(!isOpen)}
            >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 rounded-full flex items-center justify-center text-[10px] font-bold text-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </Button>

            {isOpen && (
                <div className={cn(
                    "absolute right-0 mt-2 w-80 md:w-96 rounded-xl shadow-2xl border z-50 overflow-hidden",
                    theme === 'dark'
                        ? "bg-neutral-950 border-neutral-900"
                        : "bg-white border-slate-200"
                )}>
                    {/* Header */}
                    <div className={cn(
                        "px-4 py-3 border-b flex items-center justify-between",
                        theme === 'dark' ? "border-neutral-900" : "border-slate-100"
                    )}>
                        <div className="flex items-center gap-2">
                            <Bell className={cn("h-4 w-4", theme === 'dark' ? "text-slate-400" : "text-slate-500")} />
                            <h3 className={cn(
                                "font-semibold text-sm",
                                theme === 'dark' ? "text-white" : "text-slate-900"
                            )}>
                                Notificaciones
                            </h3>
                            {unreadCount > 0 && (
                                <Badge className="bg-blue-500 text-white text-[10px] px-1.5 py-0">
                                    {unreadCount} nuevas
                                </Badge>
                            )}
                        </div>
                        {unreadCount > 0 && (
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 text-xs text-blue-500 hover:text-blue-600"
                                onClick={handleMarkAllAsRead}
                            >
                                <CheckCheck className="h-3 w-3 mr-1" />
                                Marcar todas
                            </Button>
                        )}
                    </div>

                    {/* Lista de notificaciones */}
                    <div className="max-h-[400px] overflow-y-auto">
                        {loading && notifications.length === 0 ? (
                            <div className="py-8 text-center">
                                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500 mx-auto"></div>
                                <p className={cn("text-xs mt-2", theme === 'dark' ? "text-slate-500" : "text-slate-400")}>
                                    Cargando...
                                </p>
                            </div>
                        ) : notifications.length === 0 ? (
                            <div className="py-8 text-center">
                                <Bell className={cn("h-8 w-8 mx-auto mb-2", theme === 'dark' ? "text-slate-700" : "text-slate-300")} />
                                <p className={cn("text-sm", theme === 'dark' ? "text-slate-500" : "text-slate-400")}>
                                    No hay notificaciones
                                </p>
                            </div>
                        ) : (
                            notifications.slice(0, 10).map((notification) => (
                                <div
                                    key={notification.id}
                                    onClick={() => handleNotificationClick(notification)}
                                    className={cn(
                                        "px-4 py-3 flex items-start gap-3 cursor-pointer transition-colors border-b last:border-b-0",
                                        theme === 'dark'
                                            ? "border-neutral-900 hover:bg-slate-800/50"
                                            : "border-slate-50 hover:bg-slate-50",
                                        !notification.leido && (theme === 'dark' ? "bg-blue-500/5" : "bg-blue-50/50")
                                    )}
                                >
                                    <div className={cn(
                                        "p-2 rounded-lg flex-shrink-0",
                                        theme === 'dark' ? "bg-neutral-900" : "bg-slate-100"
                                    )}>
                                        {getNotificationIcon(notification.tipo)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-start justify-between gap-2">
                                            <p className={cn(
                                                "text-sm font-medium truncate",
                                                theme === 'dark' ? "text-white" : "text-slate-900",
                                                !notification.leido && "font-semibold"
                                            )}>
                                                {notification.titulo}
                                            </p>
                                            {!notification.leido && (
                                                <span className="h-2 w-2 bg-blue-500 rounded-full flex-shrink-0 mt-1.5" />
                                            )}
                                        </div>
                                        <p className={cn(
                                            "text-xs mt-0.5 line-clamp-2",
                                            theme === 'dark' ? "text-slate-400" : "text-slate-500"
                                        )}>
                                            {notification.mensaje}
                                        </p>
                                        <p className={cn(
                                            "text-[10px] mt-1",
                                            theme === 'dark' ? "text-slate-600" : "text-slate-400"
                                        )}>
                                            {NotificationsService.formatRelativeTime(notification.fecha_creacion)}
                                        </p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Footer */}
                    {notifications.length > 0 && (
                        <div className={cn(
                            "px-4 py-2 border-t text-center",
                            theme === 'dark' ? "border-neutral-900" : "border-slate-100"
                        )}>
                            <Button
                                variant="ghost"
                                size="sm"
                                className={cn(
                                    "text-xs w-full",
                                    theme === 'dark' ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-900"
                                )}
                                onClick={() => {
                                    navigate('/ordenes');
                                    setIsOpen(false);
                                }}
                            >
                                Ver todas las órdenes
                            </Button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default NotificationsDropdown;
