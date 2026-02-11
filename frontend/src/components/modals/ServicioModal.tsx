import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ServiciosService } from '@/services/serviciosService';
import { Loader2 } from 'lucide-react';
import { Switch } from '@/components/ui/switch';

interface ServicioModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    servicioId?: string | null;
}

interface ServicioFormData {
    nombre: string;
    descripcion: string;
    precio_estandar: number;
    tiempo_estimado_minutos: number;
    activo: boolean;
}

export const ServicioModal: React.FC<ServicioModalProps> = ({
    isOpen,
    onClose,
    onSuccess,
    servicioId
}) => {
    const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<ServicioFormData>();
    const [loading, setLoading] = React.useState(false);
    const activo = watch('activo', true);

    useEffect(() => {
        if (isOpen) {
            if (servicioId) {
                loadServicio(servicioId);
            } else {
                reset({
                    nombre: '',
                    descripcion: '',
                    precio_estandar: 0,
                    tiempo_estimado_minutos: 60,
                    activo: true
                });
            }
        }
    }, [isOpen, servicioId]);

    const loadServicio = async (id: string) => {
        try {
            setLoading(true);
            const data = await ServiciosService.getById(id);
            if (data) {
                setValue('nombre', data.nombre);
                setValue('descripcion', data.descripcion || '');
                setValue('precio_estandar', data.precio_estandar);
                setValue('tiempo_estimado_minutos', data.tiempo_estimado_minutos || 0);
                setValue('activo', data.activo);
            }
        } catch (error) {
            console.error('Error cargando servicio:', error);
        } finally {
            setLoading(false);
        }
    };

    const onSubmit = async (data: ServicioFormData) => {
        try {
            setLoading(true);
            const orgId = localStorage.getItem('organizacion_id') || '00000000-0000-0000-0000-000000000000';

            const payload = {
                ...data,
                organizacion_id: orgId
            };

            if (servicioId) {
                await ServiciosService.update(servicioId, data);
            } else {
                await ServiciosService.create(payload);
            }
            onSuccess();
            onClose();
        } catch (error) {
            console.error('Error guardando servicio:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>{servicioId ? 'Editar Servicio' : 'Nuevo Servicio'}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="nombre">Nombre del Servicio</Label>
                        <Input id="nombre" {...register('nombre', { required: true })} />
                        {errors.nombre && <span className="text-red-500 text-xs">Requerido</span>}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="descripcion">Descripción</Label>
                        <Input id="descripcion" {...register('descripcion')} placeholder="Detalles del servicio..." />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="precio_estandar">Precio Estándar (S/)</Label>
                            <Input type="number" step="0.01" id="precio_estandar" {...register('precio_estandar', { valueAsNumber: true })} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="tiempo_estimado_minutos">Tiempo (min)</Label>
                            <Input type="number" id="tiempo_estimado_minutos" {...register('tiempo_estimado_minutos', { valueAsNumber: true })} />
                        </div>
                    </div>

                    <div className="flex items-center space-x-2 pt-2">
                        <Switch
                            id="activo"
                            checked={activo}
                            onCheckedChange={(checked) => setValue('activo', checked)}
                        />
                        <Label htmlFor="activo">Servicio Activo</Label>
                    </div>

                    <div className="flex justify-end gap-2 pt-4">
                        <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
                        <Button type="submit" disabled={loading} className="bg-violet-600 hover:bg-violet-700">
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {servicioId ? 'Actualizar' : 'Crear'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};
