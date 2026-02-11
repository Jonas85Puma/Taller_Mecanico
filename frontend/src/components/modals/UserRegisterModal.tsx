import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ReniecService } from '@/services/reniecService';
import { Loader2, Search, CheckCircle, Save } from 'lucide-react';
import { validateDNI, validateEmail, sanitizeInput } from '@/utils/validations';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { UsuariosService } from '@/services/usuariosService';
import type { Database } from '@/types/database'; // Fix: type-only import

type UserRole = Database['public']['Enums']['user_role'];

interface UserRegisterModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    userToEdit?: any;
}

export const UserRegisterModal: React.FC<UserRegisterModalProps> = ({
    isOpen,
    onClose,
    onSuccess,
    userToEdit
}) => {
    const { toast } = useToast();
    const { perfil } = useAuth();
    const [loading, setLoading] = useState(false);
    const [searching, setSearching] = useState(false);

    // Form State
    const [formData, setFormData] = useState({
        dni: '',
        nombre_completo: '',
        email: '',
        telefono: '',
        rol: 'mecanico' as UserRole,
        activo: true
    });

    const [dniLocked, setDniLocked] = useState(false);

    // Reset or Load Data on Open
    useEffect(() => {
        if (isOpen) {
            if (userToEdit) {
                // Edit Mode
                setFormData({
                    dni: userToEdit.dni || '',
                    nombre_completo: userToEdit.nombre_completo || '',
                    email: userToEdit.email || '',
                    telefono: userToEdit.telefono || '',
                    rol: (userToEdit.rol as UserRole) || 'mecanico',
                    activo: userToEdit.activo
                });
                setDniLocked(true);
            } else {
                // Create Mode
                setFormData({
                    dni: '',
                    nombre_completo: '',
                    email: '',
                    telefono: '',
                    rol: 'mecanico',
                    activo: true
                });
                setDniLocked(false);
            }
        }
    }, [isOpen, userToEdit]);

    const handleSearchDNI = async () => {
        if (!validateDNI(formData.dni)) {
            toast({ title: "Error", description: "DNI inválido (debe tener 8 dígitos)", variant: "destructive" });
            return;
        }

        setSearching(true);
        try {
            const response = await ReniecService.validateDni(formData.dni);
            if (response.success && response.data) {
                setFormData(prev => ({
                    ...prev,
                    nombre_completo: response.data?.nombre_completo || ''
                }));
                // Lock DNI after success to prevent mismatch
                setDniLocked(true);
                toast({ title: "Éxito", description: "Datos encontrados en RENIEC." });
            } else {
                toast({
                    title: "No encontrado",
                    description: response.error || "No se encontraron datos. Verifique el DNI.",
                    variant: "destructive"
                });
            }
        } catch (error) {
            console.error(error);
            toast({ title: "Error", description: "Error al consultar servicio RENIEC.", variant: "destructive" });
        } finally {
            setSearching(false);
        }
    };

    const handleSave = async () => {
        // Validations
        if (!formData.nombre_completo.trim()) {
            toast({ title: "Falta Nombre", description: "El nombre es obligatorio (busque DNI primero).", variant: "destructive" });
            return;
        }
        if (formData.telefono && formData.telefono.length < 7) {
            toast({ title: "Teléfono inválido", description: "Ingrese un teléfono válido.", variant: "destructive" });
            return;
        }
        if (!validateEmail(formData.email)) {
            toast({ title: "Email inválido", description: "El email es necesario para el acceso.", variant: "destructive" });
            return;
        }

        setLoading(true);
        try {
            if (userToEdit) {
                // Update Logic
                if (perfil?.rol === 'super_admin') {
                    // SuperAdmin uses backend to update email + profile
                    await UsuariosService.adminUpdateUser(userToEdit.id, {
                        email: formData.email,
                        rol: formData.rol,
                        telefono: sanitizeInput(formData.telefono),
                        activo: formData.activo,
                        nombre_completo: sanitizeInput(formData.nombre_completo) // Allow name update too if needed
                    });
                } else {
                    // Regular Admin only updates profile fields (no email)
                    const { error } = await supabase
                        .from('perfiles')
                        .update({
                            rol: formData.rol,
                            telefono: sanitizeInput(formData.telefono),
                            activo: formData.activo
                        })
                        .eq('id', userToEdit.id);

                    if (error) throw error;
                }

                toast({ title: "Usuario Actualizado", description: "Datos guardados correctamente." });

            } else {
                // Create Logic
                const { error } = await supabase.auth.signUp({
                    email: formData.email,
                    password: 'TallerPassword123!',
                    options: {
                        data: {
                            nombre_completo: sanitizeInput(formData.nombre_completo),
                            dni: formData.dni,
                            telefono: sanitizeInput(formData.telefono),
                            rol: formData.rol,
                            organizacion_id: perfil?.organizacion_id
                        }
                    }
                });

                if (error) throw error;

                toast({
                    title: "Usuario Creado",
                    description: "Usuario registrado exitosamente."
                });
            }

            onSuccess();
            onClose();

        } catch (error: any) {
            console.error('Error saving user:', error);
            toast({
                title: "Error",
                description: error.message || "No se pudo guardar el usuario.",
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{userToEdit ? 'Editar Personal' : 'Registrar Nuevo Personal'}</DialogTitle>
                    <DialogDescription>
                        {userToEdit ? 'Modifique los datos del colaborador.' : 'Ingrese el DNI para buscar datos en RENIEC.'}
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-4 py-4">
                    {/* DNI Search Section */}
                    <div className="flex gap-2 items-end">
                        <div className="space-y-2 flex-1">
                            <Label htmlFor="dni">DNI *</Label>
                            <div className="relative">
                                <Input
                                    id="dni"
                                    placeholder="Ingrese 8 dígitos"
                                    maxLength={8}
                                    value={formData.dni}
                                    disabled={dniLocked || !!userToEdit}
                                    onChange={(e) => setFormData({ ...formData, dni: e.target.value.replace(/\D/g, '') })}
                                    className="pr-10"
                                />
                                {dniLocked && <CheckCircle className="absolute right-3 top-2.5 h-4 w-4 text-green-500" />}
                            </div>
                        </div>
                        {!userToEdit && (
                            <Button
                                type="button"
                                variant="secondary"
                                onClick={handleSearchDNI}
                                disabled={dniLocked || searching || formData.dni.length !== 8}
                            >
                                {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                            </Button>
                        )}
                    </div>

                    {/* Name (Read Only usually) */}
                    <div className="space-y-2">
                        <Label htmlFor="nombre">Nombre Completo</Label>
                        <Input
                            id="nombre"
                            value={formData.nombre_completo}
                            readOnly
                            className="bg-gray-100 dark:bg-neutral-800 cursor-not-allowed"
                            placeholder="Se completará automáticamente..."
                        />
                    </div>

                    {/* Contact Info */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="email">Email *</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="usuario@taller.com"
                                value={formData.email}
                                disabled={!!userToEdit && perfil?.rol !== 'super_admin' && perfil?.rol !== 'admin'}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            />
                            {userToEdit && (perfil?.rol === 'super_admin' || perfil?.rol === 'admin') && (
                                <p className="text-xs text-amber-500 mt-1">
                                    ⚠️ Cambiar el email actualizará el acceso del usuario.
                                </p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="telefono">Teléfono</Label>
                            <Input
                                id="telefono"
                                placeholder="999 000 000"
                                value={formData.telefono}
                                onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                            />
                        </div>
                    </div>

                    {/* Role Selection */}
                    <div className="space-y-2">
                        <Label htmlFor="rol">Rol / Cargo</Label>
                        <Select
                            value={formData.rol}
                            onValueChange={(val) => setFormData({ ...formData, rol: val as UserRole })}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Seleccione un rol" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="admin">Administrador</SelectItem>
                                <SelectItem value="recepcionista">Recepcionista</SelectItem>
                                <SelectItem value="mecanico">Mecánico</SelectItem>
                                <SelectItem value="almacenero">Almacenero</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Status Toggle (Only Edit) */}
                    {userToEdit && (
                        <div className="flex items-center justify-between border p-3 rounded-lg">
                            <Label>Estado del Usuario</Label>
                            <div className="flex gap-2">
                                <Button
                                    size="sm"
                                    variant={formData.activo ? "default" : "outline"}
                                    onClick={() => setFormData({ ...formData, activo: true })}
                                    className="h-8 text-xs"
                                >
                                    Activo
                                </Button>
                                <Button
                                    size="sm"
                                    variant={!formData.activo ? "destructive" : "outline"}
                                    onClick={() => setFormData({ ...formData, activo: false })}
                                    className="h-8 text-xs"
                                >
                                    Inactivo
                                </Button>
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={loading}>
                        Cancelar
                    </Button>
                    <Button onClick={handleSave} disabled={loading} className="bg-violet-600 hover:bg-violet-700 text-white">
                        {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                        {userToEdit ? 'Guardar Cambios' : 'Registrar Personal'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

