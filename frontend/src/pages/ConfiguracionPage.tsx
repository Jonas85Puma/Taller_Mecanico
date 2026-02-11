import { useEffect, useState, useRef } from 'react';
import { validateEmail, validateRUC, sanitizeInput } from '@/utils/validations';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Settings,
    Building2,
    User,
    Bell,
    Palette,
    Shield,
    Save,
    Loader2,
    Mail,
    Phone,
    MapPin
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/supabase';

interface Organizacion {
    id: string;
    nombre: string;
    ruc: string;
    direccion: string | null;
    telefono: string | null;
    email: string | null;
    logo_url: string | null;
    configuracion: any;
    created_at: string;
}

interface Perfil {
    id: string;
    organizacion_id: string | null;
    rol: string;
    nombre_completo: string;
    dni: string | null;
    telefono: string | null;
    activo: boolean;
}

export const ConfiguracionPage = () => {
    const { user, perfil: globalPerfil } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const { toast } = useToast();
    const [saving, setSaving] = useState(false);
    const [loading, setLoading] = useState(true);

    // Organization data
    const [organizacion, setOrganizacion] = useState<Organizacion | null>(null);
    const [perfil, setPerfil] = useState<Perfil | null>(null);

    // Form states
    const [nombreEmpresa, setNombreEmpresa] = useState('');
    const [ruc, setRuc] = useState('');
    const [direccion, setDireccion] = useState('');
    const [telefono, setTelefono] = useState('');
    const [emailEmpresa, setEmailEmpresa] = useState('');

    // Notification settings
    const [notifEmail, setNotifEmail] = useState(true);
    const [notifStock, setNotifStock] = useState(true);
    const [notifOrdenes, setNotifOrdenes] = useState(true);

    // Guard to prevent multiple organization loads
    const orgLoadedRef = useRef(false);

    useEffect(() => {
        // Skip if organization already loaded
        if (orgLoadedRef.current) {
            return;
        }

        // Use global profile if available (priority)
        if (globalPerfil) {
            setPerfil(globalPerfil);
            orgLoadedRef.current = true;
            loadOrganization(globalPerfil);
        } else if (user && !globalPerfil) {
            // Fallback: fetch profile manually if context doesn't have it yet
            loadData();
        }
    }, [user, globalPerfil]);

    const loadOrganization = async (perfilData: any) => {
        try {
            setLoading(true);
            let orgIdToFetch = perfilData?.organizacion_id;

            // SPECIAL CASE: If Super Admin has no org attached, fetch the first one found (Admin Mode)
            if (!orgIdToFetch && perfilData?.rol === 'super_admin') {
                const { data: firstOrg } = await supabase
                    .from('organizaciones')
                    .select('id')
                    .limit(1)
                    .single();

                if (firstOrg) {
                    orgIdToFetch = firstOrg.id;
                }
            }

            if (orgIdToFetch) {
                const { data: orgData, error: orgError } = await supabase
                    .from('organizaciones')
                    .select('*')
                    .eq('id', orgIdToFetch)
                    .single();

                if (orgError) {
                    // Silent error
                } else {
                    setOrganizacion(orgData);
                    // Populate form
                    setNombreEmpresa(orgData.nombre || '');
                    setRuc(orgData.ruc || '');
                    setDireccion(orgData.direccion || '');
                    setTelefono(orgData.telefono || '');
                    setEmailEmpresa(orgData.email || '');
                }
            }
        } catch (error) {
            // Silent error
        } finally {
            setLoading(false);
        }
    }

    const loadData = async () => {
        // Skip if already loaded or no user
        if (!user || orgLoadedRef.current) return;

        try {
            setLoading(true);

            // 1. Get user profile (Fallback if not in context)
            const { data: perfilData, error: perfilError } = await supabase
                .from('perfiles')
                .select('*')
                .eq('id', user.id)
                .single();

            if (perfilError) {
                // Toast will notify user
                toast({
                    title: "Error de Permisos",
                    description: "No se pudo cargar tu perfil. Verifica si ejecutaste el script SQL de permisos.",
                    variant: "destructive"
                });
            } else {
                setPerfil(perfilData);
                orgLoadedRef.current = true;
                await loadOrganization(perfilData);
            }
        } catch (error) {
            // Silent error
        } finally {
            setLoading(false);
        }
    };

    const handleSaveOrganization = async () => {
        if (!organizacion?.id) return;

        // Validaciones
        if (!nombreEmpresa.trim()) {
            toast({
                title: "Error",
                description: "El nombre de la empresa es obligatorio.",
                variant: "destructive"
            });
            return;
        }

        if (emailEmpresa && !validateEmail(emailEmpresa)) {
            toast({
                title: "Error",
                description: "El correo electrónico no es válido.",
                variant: "destructive"
            });
            return;
        }

        if (ruc && !validateRUC(ruc)) {
            toast({
                title: "Error",
                description: "El RUC no es válido (debe tener 11 dígitos).",
                variant: "destructive"
            });
            return;
        }

        // Sanitizar
        const sanitizedNombre = sanitizeInput(nombreEmpresa);
        const sanitizedDireccion = sanitizeInput(direccion);
        const sanitizedTelefono = sanitizeInput(telefono);

        setSaving(true);
        try {
            const { error } = await supabase
                .from('organizaciones')
                .update({
                    nombre: sanitizedNombre,
                    ruc,
                    direccion: sanitizedDireccion,
                    telefono: sanitizedTelefono,
                    email: emailEmpresa,
                    updated_at: new Date().toISOString()
                })
                .eq('id', organizacion.id);

            if (error) throw error;

            toast({
                title: "✅ Configuración guardada",
                description: "Los datos de la organización se actualizaron correctamente."
            });

            // Reload data
            await loadData();
        } catch (error: any) {
            console.error('Error saving:', error);
            toast({
                title: "Error",
                description: error.message || "No se pudo guardar la configuración.",
                variant: "destructive"
            });
        } finally {
            setSaving(false);
        }
    };

    const getRolBadge = (rol: string) => {
        const rolColors: Record<string, string> = {
            'super_admin': 'bg-gradient-to-r from-yellow-500 to-amber-500 text-white',
            'admin': 'bg-violet-600 text-white',
            'recepcionista': 'bg-blue-500 text-white',
            'mecanico': 'bg-green-500 text-white',
            'almacenero': 'bg-orange-500 text-white'
        };

        const rolNames: Record<string, string> = {
            'super_admin': '👑 Super Admin',
            'admin': 'Administrador',
            'recepcionista': 'Recepcionista',
            'mecanico': 'Mecánico',
            'almacenero': 'Almacenero'
        };

        return (
            <Badge className={rolColors[rol] || 'bg-gray-500'}>
                {rolNames[rol] || rol}
            </Badge>
        );
    };

    if (loading) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center h-96">
                    <Loader2 className="h-8 w-8 animate-spin text-violet-600" />
                    <span className="ml-3 text-gray-600">Cargando configuración...</span>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                            <Settings className="h-8 w-8 text-violet-600 dark:text-violet-400" />
                            Configuración
                        </h1>
                        <p className="text-gray-600 dark:text-gray-400 mt-1">
                            Ajustes del sistema y preferencias
                        </p>
                    </div>
                    {perfil && getRolBadge(perfil.rol)}
                </div>

                <Tabs defaultValue="organizacion" className="space-y-6">
                    <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
                        <TabsTrigger value="organizacion" className="flex items-center gap-2">
                            <Building2 className="h-4 w-4" />
                            <span className="hidden sm:inline">Organización</span>
                        </TabsTrigger>
                        <TabsTrigger value="perfil" className="flex items-center gap-2">
                            <User className="h-4 w-4" />
                            <span className="hidden sm:inline">Mi Perfil</span>
                        </TabsTrigger>
                        <TabsTrigger value="apariencia" className="flex items-center gap-2">
                            <Palette className="h-4 w-4" />
                            <span className="hidden sm:inline">Apariencia</span>
                        </TabsTrigger>
                        <TabsTrigger value="notificaciones" className="flex items-center gap-2">
                            <Bell className="h-4 w-4" />
                            <span className="hidden sm:inline">Alertas</span>
                        </TabsTrigger>
                    </TabsList>

                    {/* Tab: Organización */}
                    <TabsContent value="organizacion" className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Building2 className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                                    Datos de la Organización
                                </CardTitle>
                                <CardDescription className="dark:text-gray-400">
                                    Información que aparecerá en facturas y documentos oficiales
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                {organizacion ? (
                                    <>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div className="space-y-2">
                                                <Label htmlFor="nombreEmpresa" className="dark:text-gray-300">Nombre de la Empresa</Label>
                                                <Input
                                                    id="nombreEmpresa"
                                                    value={nombreEmpresa}
                                                    onChange={(e) => setNombreEmpresa(e.target.value)}
                                                    placeholder="Mi Taller S.A.C."
                                                    className="dark:bg-neutral-950/50 dark:border-neutral-800"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="ruc" className="dark:text-gray-300">RUC</Label>
                                                <Input
                                                    id="ruc"
                                                    value={ruc}
                                                    onChange={(e) => setRuc(e.target.value)}
                                                    placeholder="20XXXXXXXXX"
                                                    className="dark:bg-neutral-950/50 dark:border-neutral-800"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="direccion" className="flex items-center gap-2 dark:text-gray-300">
                                                    <MapPin className="h-4 w-4 text-gray-400" />
                                                    Dirección
                                                </Label>
                                                <Input
                                                    id="direccion"
                                                    value={direccion}
                                                    onChange={(e) => setDireccion(e.target.value)}
                                                    placeholder="Av. Principal 123, Lima"
                                                    className="dark:bg-neutral-950/50 dark:border-neutral-800"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="telefono" className="flex items-center gap-2 dark:text-gray-300">
                                                    <Phone className="h-4 w-4 text-gray-400" />
                                                    Teléfono
                                                </Label>
                                                <Input
                                                    id="telefono"
                                                    value={telefono}
                                                    onChange={(e) => setTelefono(e.target.value)}
                                                    placeholder="+51 999 999 999"
                                                    className="dark:bg-neutral-950/50 dark:border-neutral-800"
                                                />
                                            </div>
                                            <div className="space-y-2 md:col-span-2">
                                                <Label htmlFor="emailEmpresa" className="flex items-center gap-2 dark:text-gray-300">
                                                    <Mail className="h-4 w-4 text-gray-400" />
                                                    Email de Contacto
                                                </Label>
                                                <Input
                                                    id="emailEmpresa"
                                                    type="email"
                                                    value={emailEmpresa}
                                                    onChange={(e) => setEmailEmpresa(e.target.value)}
                                                    placeholder="contacto@mitaller.com"
                                                    className="dark:bg-neutral-950/50 dark:border-neutral-800"
                                                />
                                            </div>
                                        </div>

                                        <Separator className="dark:bg-neutral-900" />

                                        <div className="flex justify-between items-center">
                                            <div className="text-sm text-gray-500 dark:text-gray-400">
                                                ID de Organización: <code className="bg-gray-100 dark:bg-neutral-900 px-2 py-1 rounded border dark:border-neutral-800">{organizacion.id}</code>
                                            </div>
                                            <Button
                                                onClick={handleSaveOrganization}
                                                disabled={saving}
                                                className="bg-violet-600 hover:bg-violet-700 text-white"
                                            >
                                                {saving ? (
                                                    <>
                                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                        Guardando...
                                                    </>
                                                ) : (
                                                    <>
                                                        <Save className="mr-2 h-4 w-4" />
                                                        Guardar Cambios
                                                    </>
                                                )}
                                            </Button>
                                        </div>
                                    </>
                                ) : (
                                    <div className="text-center py-8">
                                        <Building2 className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                                        <p className="text-gray-500 dark:text-gray-400">No tienes una organización asignada</p>
                                        <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Contacta al administrador del sistema</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Tab: Perfil */}
                    <TabsContent value="perfil" className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <User className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                                    Mi Perfil
                                </CardTitle>
                                <CardDescription className="dark:text-gray-400">
                                    Información de tu cuenta y sesión activa
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
                                    <div className="h-20 w-20 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white text-2xl font-bold shadow-lg">
                                        {perfil?.nombre_completo?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U'}
                                    </div>
                                    <div className="flex-1 space-y-3">
                                        <div>
                                            <p className="font-semibold text-xl dark:text-white">{perfil?.nombre_completo || 'Usuario'}</p>
                                            <p className="text-gray-500 dark:text-gray-400">{user?.email}</p>
                                        </div>
                                        <div className="flex flex-wrap gap-3">
                                            {perfil && getRolBadge(perfil.rol)}
                                            {perfil?.activo ? (
                                                <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">Activo</Badge>
                                            ) : (
                                                <Badge variant="destructive">Inactivo</Badge>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <Separator className="my-6 dark:bg-neutral-900" />

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                    <div className="flex justify-between p-3 bg-gray-50 dark:bg-neutral-900/50 rounded-lg">
                                        <span className="text-gray-500 dark:text-gray-400">DNI</span>
                                        <span className="font-medium dark:text-gray-200">{perfil?.dni || 'No registrado'}</span>
                                    </div>
                                    <div className="flex justify-between p-3 bg-gray-50 dark:bg-neutral-900/50 rounded-lg">
                                        <span className="text-gray-500 dark:text-gray-400">Teléfono</span>
                                        <span className="font-medium dark:text-gray-200">{perfil?.telefono || 'No registrado'}</span>
                                    </div>
                                    <div className="flex justify-between p-3 bg-gray-50 dark:bg-neutral-900/50 rounded-lg">
                                        <span className="text-gray-500 dark:text-gray-400">ID de Usuario</span>
                                        <code className="font-mono text-xs dark:text-gray-300">{user?.id?.slice(0, 8)}...</code>
                                    </div>
                                    <div className="flex justify-between p-3 bg-gray-50 dark:bg-neutral-900/50 rounded-lg">
                                        <span className="text-gray-500 dark:text-gray-400">Organización</span>
                                        <span className="font-medium dark:text-gray-200">{organizacion?.nombre || 'Sin asignar'}</span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Security Card */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Shield className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                                    Seguridad
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <div>
                                        <p className="font-medium dark:text-gray-200">Cambiar Contraseña</p>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">Actualiza tu contraseña de acceso</p>
                                    </div>
                                    <Button variant="outline" className="dark:bg-transparent dark:text-gray-200 dark:border-gray-700 dark:hover:bg-neutral-900">Cambiar</Button>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Tab: Apariencia */}
                    <TabsContent value="apariencia">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Palette className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                                    Apariencia
                                </CardTitle>
                                <CardDescription className="dark:text-gray-400">
                                    Personaliza la interfaz del sistema
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-neutral-900/50 rounded-lg">
                                    <div>
                                        <p className="font-medium dark:text-gray-200">Modo Oscuro</p>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">Cambia entre tema claro y oscuro</p>
                                    </div>
                                    <Switch
                                        checked={theme === 'dark'}
                                        onCheckedChange={toggleTheme}
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div
                                        className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${theme === 'light' ? 'border-violet-500 bg-violet-50' : 'border-gray-200 dark:border-neutral-800 hover:border-gray-300 dark:hover:border-slate-600 bg-white dark:bg-neutral-950'}`}
                                        onClick={() => theme === 'dark' && toggleTheme()}
                                    >
                                        <div className="h-20 bg-white rounded border border-gray-200 shadow-sm mb-3"></div>
                                        <p className="font-medium text-center dark:text-gray-300">Claro</p>
                                    </div>
                                    <div
                                        className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${theme === 'dark' ? 'border-violet-500 bg-violet-50 dark:bg-violet-900/10 dark:border-violet-400' : 'border-gray-200 dark:border-neutral-800 hover:border-gray-300 dark:hover:border-slate-600 bg-white dark:bg-neutral-950'}`}
                                        onClick={() => theme === 'light' && toggleTheme()}
                                    >
                                        <div className="h-20 bg-gray-800 rounded border border-gray-700 shadow-sm mb-3"></div>
                                        <p className="font-medium text-center dark:text-gray-300">Oscuro</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Tab: Notificaciones */}
                    <TabsContent value="notificaciones">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Bell className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                                    Notificaciones
                                </CardTitle>
                                <CardDescription className="dark:text-gray-400">
                                    Configura las alertas y notificaciones del sistema
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-neutral-900/50 rounded-lg">
                                    <div>
                                        <p className="font-medium dark:text-gray-200">Notificaciones por Email</p>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">Recibir alertas importantes en tu correo</p>
                                    </div>
                                    <Switch checked={notifEmail} onCheckedChange={setNotifEmail} />
                                </div>

                                <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-neutral-900/50 rounded-lg">
                                    <div>
                                        <p className="font-medium dark:text-gray-200">Alertas de Stock Bajo</p>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">Notificar cuando hay repuestos con poco stock</p>
                                    </div>
                                    <Switch checked={notifStock} onCheckedChange={setNotifStock} />
                                </div>

                                <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-neutral-900/50 rounded-lg">
                                    <div>
                                        <p className="font-medium dark:text-gray-200">Nuevas Órdenes</p>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">Notificar cuando se crea una orden de trabajo</p>
                                    </div>
                                    <Switch checked={notifOrdenes} onCheckedChange={setNotifOrdenes} />
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>
        </DashboardLayout>
    );
};
