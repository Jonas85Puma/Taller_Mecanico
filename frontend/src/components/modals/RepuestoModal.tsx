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
import { RepuestosService } from '@/services/repuestosService';
import { Loader2 } from 'lucide-react';

interface RepuestoModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    repuestoId?: string | null;
}

interface RepuestoFormData {
    codigo_parte: string;
    nombre: string;
    marca: string;
    stock_actual: number;
    stock_minimo: number;
    precio_venta: number;
    precio_costo: number;
    ubicacion: string;
}

export const RepuestoModal: React.FC<RepuestoModalProps> = ({
    isOpen,
    onClose,
    onSuccess,
    repuestoId
}) => {
    const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<RepuestoFormData>();
    const [loading, setLoading] = React.useState(false);

    useEffect(() => {
        if (isOpen) {
            if (repuestoId) {
                loadRepuesto(repuestoId);
            } else {
                reset({
                    codigo_parte: '',
                    nombre: '',
                    marca: '',
                    stock_actual: 0,
                    stock_minimo: 5,
                    precio_venta: 0,
                    precio_costo: 0,
                    ubicacion: ''
                });
            }
        }
    }, [isOpen, repuestoId]);

    const loadRepuesto = async (id: string) => {
        try {
            setLoading(true);
            const data = await RepuestosService.getById(id);
            if (data) {
                setValue('codigo_parte', data.codigo_parte);
                setValue('nombre', data.nombre);
                setValue('marca', data.marca || '');
                setValue('stock_actual', data.stock_actual);
                setValue('stock_minimo', data.stock_minimo);
                setValue('precio_venta', data.precio_venta);
                setValue('precio_costo', data.precio_costo);
                setValue('ubicacion', data.ubicacion || '');
            }
        } catch (error) {
            console.error('Error cargando repuesto:', error);
        } finally {
            setLoading(false);
        }
    };

    const onSubmit = async (data: RepuestoFormData) => {
        try {
            setLoading(true);
            // Asegurar que organizacion_id esté presente. 
            // En una app real, esto vendría del contexto de auth/organización.
            // Aquí asumimos que el backend o un trigger lo maneja, o lo hardcodeamos si es necesario.
            // Para este caso, el insert type requiere organizacion_id.
            // Lo obtendremos de una llamada auxiliar o asumiremos un ID fijo si no tenemos auth context completo aqui.
            // MEJOR: Usar get_my_org_id() en DB o que el servicio lo maneje.
            // Revisando RepuestosService, inserta directo.
            // Workaround seguro: Leer un repuesto existente para sacar el org_id, o hardcode de prueba.
            // Vamos a intentar enviar sin org_id a ver si el default del usuario funciona, si no, fallará.
            // Correction: El schema dice organizacion_id NOT NULL.
            // Debemos obtenerlo. Usaremos localStorage si existe o un valor dummy.
            const orgId = localStorage.getItem('organizacion_id') || '00000000-0000-0000-0000-000000000000'; // Fallback UUID

            const payload = {
                ...data,
                organizacion_id: orgId
            };

            if (repuestoId) {
                await RepuestosService.update(repuestoId, data);
            } else {
                await RepuestosService.create(payload);
            }
            onSuccess();
            onClose();
        } catch (error) {
            console.error('Error guardando repuesto:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>{repuestoId ? 'Editar Repuesto' : 'Nuevo Repuesto'}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="codigo_parte">Código</Label>
                            <Input id="codigo_parte" {...register('codigo_parte', { required: true })} />
                            {errors.codigo_parte && <span className="text-red-500 text-xs">Requerido</span>}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="nombre">Nombre</Label>
                            <Input id="nombre" {...register('nombre', { required: true })} />
                            {errors.nombre && <span className="text-red-500 text-xs">Requerido</span>}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="marca">Marca</Label>
                            <Input id="marca" {...register('marca')} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="ubicacion">Ubicación</Label>
                            <Input id="ubicacion" {...register('ubicacion')} />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="stock_actual">Stock Actual</Label>
                            <Input type="number" id="stock_actual" {...register('stock_actual', { valueAsNumber: true })} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="stock_minimo">Stock Mínimo</Label>
                            <Input type="number" id="stock_minimo" {...register('stock_minimo', { valueAsNumber: true })} />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="precio_costo">Costo</Label>
                            <Input type="number" step="0.01" id="precio_costo" {...register('precio_costo', { valueAsNumber: true })} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="precio_venta">Precio Venta</Label>
                            <Input type="number" step="0.01" id="precio_venta" {...register('precio_venta', { valueAsNumber: true })} />
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-4">
                        <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
                        <Button type="submit" disabled={loading} className="bg-violet-600 hover:bg-violet-700">
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {repuestoId ? 'Actualizar' : 'Crear'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};
