import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from '@/components/ui/table';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Building2, Plus, Search, Loader2, Globe, Shield } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/supabase';
import { sanitizeInput, validateRUC, validateEmail } from '@/utils/validations';
import { useAuth } from '@/hooks/useAuth';

// Interface matching the database schema for 'organizaciones'
interface Organizacion {
    id: string;
    nombre: string;
    ruc: string;
    direccion: string | null;
    telefono: string | null;
    email: string | null;
    logo_url: string | null;
    created_at: string;
    // metadata field often contains plan info or custom config
    metadata?: {
        plan?: 'free' | 'premium' | 'enterprise';
        status?: 'active' | 'suspended';
    };
}

export default function OrganizacionesPage() {
    const { perfil } = useAuth();
    const { toast } = useToast();
    const [loading, setLoading] = useState(true);
    const [organizaciones, setOrganizaciones] = useState<Organizacion[]>([]);
    const [searchTerm, setSearchTerm] = useState('');

    // Modal State
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [creating, setCreating] = useState(false);

    // State for Edit Mode
    const [editingOrg, setEditingOrg] = useState<Organizacion | null>(null);

    // Form State
    const [formData, setFormData] = useState({
        nombre: '',
        ruc: '',
        direccion: '',
        telefono: '',
        email: '',
        plan: 'free' // Default to free plan
    });

    useEffect(() => {
        fetchOrganizaciones();
    }, []);

    const fetchOrganizaciones = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('organizaciones')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setOrganizaciones((data as any) || []);
        } catch (error: any) {
            console.error('Error fetching organizations:', error);
            toast({
                title: "Error",
                description: "No se pudieron cargar las organizaciones.",
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    const handleOpenCreate = () => {
        setEditingOrg(null);
        setFormData({ nombre: '', ruc: '', direccion: '', telefono: '', email: '', plan: 'free' });
        setIsCreateOpen(true);
    };

    const handleOpenEdit = (org: Organizacion) => {
        setEditingOrg(org);
        setFormData({
            nombre: org.nombre,
            ruc: org.ruc,
            direccion: org.direccion || '',
            telefono: org.telefono || '',
            email: org.email || '',
            plan: org.metadata?.plan || 'free'
        });
        setIsCreateOpen(true);
    };

    const handleSubmit = async () => {
        // Strict Validations
        const nombre = formData.nombre.trim();
        const ruc = formData.ruc.trim();
        const email = formData.email.trim();
        const telefono = formData.telefono.trim();

        if (!nombre) {
            toast({ title: "Error", description: "El nombre es obligatorio", variant: "destructive" });
            return;
        }
        if (!validateRUC(ruc)) {
            toast({ title: "Error", description: "RUC inválido (debe ser 11 dígitos numéricos)", variant: "destructive" });
            return;
        }
        if (email && !validateEmail(email)) {
            toast({ title: "Error", description: "Email inválido", variant: "destructive" });
            return;
        }

        setCreating(true);
        try {
            if (editingOrg) {
                // Update
                const { error } = await supabase
                    .from('organizaciones')
                    .update({
                        nombre,
                        ruc,
                        direccion: formData.direccion.trim(),
                        telefono,
                        email,
                        metadata: {
                            ...editingOrg.metadata,
                            plan: formData.plan
                        }
                    })
                    .eq('id', editingOrg.id);

                if (error) throw error;

                toast({ title: "Organización Actualizada", description: `Se ha actualizado "${nombre}".` });
            } else {
                // Create
                const { error } = await supabase
                    .from('organizaciones')
                    .insert({
                        nombre: sanitizeInput(nombre),
                        ruc,
                        direccion: sanitizeInput(formData.direccion),
                        telefono: sanitizeInput(telefono),
                        email,
                        metadata: {
                            plan: formData.plan,
                            status: 'active'
                        }
                    });

                if (error) throw error;
                toast({ title: "Organización Creada", description: `Se ha creado "${nombre}" exitosamente.` });
            }

            setIsCreateOpen(false);
            fetchOrganizaciones();

        } catch (error: any) {
            console.error('Error saving organization:', error);
            toast({
                title: "Error",
                description: error.message || "Hubo un problema al guardar.",
                variant: "destructive"
            });
        } finally {
            setCreating(false);
        }
    };

    // Filter logic
    const filteredOrgs = organizaciones.filter(org =>
        org.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        org.ruc.includes(searchTerm)
    );

    if (perfil?.rol !== 'super_admin') {
        return (
            <DashboardLayout>
                <div className="flex flex-col items-center justify-center h-[60vh] text-center">
                    <Shield className="h-16 w-16 text-gray-300 mb-4" />
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Acceso Restringido</h1>
                    <p className="text-gray-500 mt-2">Solo los super administradores pueden gestionar organizaciones.</p>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                            <Building2 className="h-8 w-8 text-violet-600" />
                            Gestión de Organizaciones
                        </h1>
                        <p className="text-gray-600 dark:text-gray-400 mt-1">
                            Administra los inquilinos (tenants) del sistema SaaS
                        </p>
                    </div>
                    <Button
                        onClick={handleOpenCreate}
                        className="bg-violet-600 hover:bg-violet-700 text-white"
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        Nueva Organización
                    </Button>
                </div>

                {/* Search & Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Card className="md:col-span-2">
                        <CardContent className="pt-6">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                    placeholder="Buscar por nombre o RUC..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pl-9 dark:bg-neutral-950 dark:border-neutral-800"
                                />
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6 flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Organizaciones</p>
                                <h3 className="text-2xl font-bold dark:text-white">{organizaciones.length}</h3>
                            </div>
                            <Globe className="h-8 w-8 text-violet-200 dark:text-violet-900" />
                        </CardContent>
                    </Card>
                </div>

                {/* Table */}
                <Card>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Organización</TableHead>
                                    <TableHead>RUC</TableHead>
                                    <TableHead>Teléfono</TableHead>
                                    <TableHead>Plan</TableHead>
                                    <TableHead className="text-right">Acciones</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center py-10">
                                            <Loader2 className="h-8 w-8 animate-spin mx-auto text-violet-600" />
                                        </TableCell>
                                    </TableRow>
                                ) : filteredOrgs.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center py-10 text-gray-500">
                                            No se encontraron organizaciones.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredOrgs.map((org) => (
                                        <TableRow key={org.id}>
                                            <TableCell>
                                                <div className="flex flex-col">
                                                    <span className="font-medium dark:text-gray-100">{org.nombre}</span>
                                                    <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">{org.id}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="font-mono dark:text-gray-300">{org.ruc}</TableCell>
                                            <TableCell>
                                                <span className="text-sm dark:text-gray-300">{org.telefono || '-'}</span>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className={org.metadata?.plan === 'premium' ? "border-violet-500 text-violet-600 bg-violet-50 dark:bg-violet-900/10" : "text-gray-600"}>
                                                    {org.metadata?.plan?.toUpperCase() || 'FREE'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button variant="ghost" size="sm" onClick={() => handleOpenEdit(org)}>
                                                    Editar
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>

            {/* Create/Edit Modal */}
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                <DialogContent className="sm:max-w-xl">
                    <DialogHeader>
                        <DialogTitle>{editingOrg ? 'Editar Organización' : 'Registrar Nueva Organización'}</DialogTitle>
                        <DialogDescription>
                            {editingOrg ? 'Modifica los datos del inquilino.' : 'Crea un nuevo espacio de trabajo (tenant) en la plataforma.'}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="ruc">RUC *</Label>
                                <Input
                                    id="ruc"
                                    placeholder="20123456789"
                                    maxLength={11}
                                    value={formData.ruc}
                                    onChange={(e) => setFormData({ ...formData, ruc: e.target.value.replace(/\D/g, '') })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="telefono">Teléfono</Label>
                                <Input
                                    id="telefono"
                                    placeholder="+51 999 999 999"
                                    value={formData.telefono}
                                    onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="nombre">Nombre de la Empresa *</Label>
                            <Input
                                id="nombre"
                                placeholder="Ej: Taller Mecánico Los Andes S.A.C."
                                value={formData.nombre}
                                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="direccion">Dirección</Label>
                            <Input
                                id="direccion"
                                placeholder="Av. Principal 123, Lima"
                                value={formData.direccion}
                                onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="email">Email de Contacto</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="contacto@empresa.com"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Plan de Suscripción</Label>
                            <div className="flex gap-4">
                                <div
                                    className={`flex-1 p-3 border rounded-lg cursor-pointer transition-colors ${formData.plan === 'free' ? 'border-violet-600 bg-violet-50 dark:bg-violet-900/20' : 'hover:bg-gray-50 dark:hover:bg-neutral-900'}`}
                                    onClick={() => setFormData({ ...formData, plan: 'free' })}
                                >
                                    <div className="font-semibold dark:text-white">Free</div>
                                    <div className="text-xs text-gray-500">Funciones básicas</div>
                                </div>
                                <div
                                    className={`flex-1 p-3 border rounded-lg cursor-pointer transition-colors ${formData.plan === 'premium' ? 'border-violet-600 bg-violet-50 dark:bg-violet-900/20' : 'hover:bg-gray-50 dark:hover:bg-neutral-900'}`}
                                    onClick={() => setFormData({ ...formData, plan: 'premium' })}
                                >
                                    <div className="font-semibold text-violet-600 dark:text-violet-400">Premium</div>
                                    <div className="text-xs text-gray-500">Todo incluído + Soporte</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsCreateOpen(false)} disabled={creating}>
                            Cancelar
                        </Button>
                        <Button onClick={handleSubmit} disabled={creating} className="bg-violet-600 hover:bg-violet-700 text-white">
                            {creating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
                            {editingOrg ? 'Guardar Cambios' : 'Crear Organización'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </DashboardLayout>
    );
}
