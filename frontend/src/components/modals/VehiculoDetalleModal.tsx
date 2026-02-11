import { useEffect, useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '../ui/dialog';
import { Badge } from '../ui/badge';
import { ScrollArea } from '../ui/scroll-area';
import { OrdenesTrabajoService } from '../../services/ordenesTrabajoService';
import { VehiculosService } from '../../services/vehiculosService';
import type { Database, OrdenTrabajoConCliente } from '../../types/database';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Switch } from '../ui/switch';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Car, Calendar, FileText, Edit3, Save, Lock } from 'lucide-react';

type Vehiculo = Database['public']['Tables']['vehiculos']['Row'] & {
    cliente?: {
        nombre_completo: string;
        numero_documento: string;
    } | null;
};

interface VehiculoDetalleModalProps {
    vehiculo: Vehiculo | null;
    isOpen: boolean;
    onClose: () => void;
}

export const VehiculoDetalleModal = ({ vehiculo, isOpen, onClose }: VehiculoDetalleModalProps) => {
    const [ordenes, setOrdenes] = useState<OrdenTrabajoConCliente[]>([]);
    const [loading, setLoading] = useState(false);

    // Edit Mode State
    const [isEditing, setIsEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState({
        color: '',
        vin: '',
        anio: '',
        kilometraje: ''
    });

    useEffect(() => {
        if (vehiculo) {
            setFormData({
                color: vehiculo.color || '',
                vin: vehiculo.vin || '',
                anio: vehiculo.anio?.toString() || '',
                kilometraje: vehiculo.kilometraje_actual?.toString() || ''
            });
        }
    }, [vehiculo]);

    const handleSave = async () => {
        if (!vehiculo) return;
        setSaving(true);
        try {
            await VehiculosService.update(vehiculo.id, {
                color: formData.color,
                vin: formData.vin,
                anio: parseInt(formData.anio) || vehiculo.anio,
                kilometraje_actual: parseInt(formData.kilometraje) || vehiculo.kilometraje_actual
            });

            // Update local object for display
            vehiculo.color = formData.color;
            vehiculo.vin = formData.vin;
            vehiculo.anio = parseInt(formData.anio) || vehiculo.anio;
            vehiculo.kilometraje_actual = parseInt(formData.kilometraje) || vehiculo.kilometraje_actual;

            setIsEditing(false);
        } catch (error) {
            console.error('Error updating vehicle:', error);
        } finally {
            setSaving(false);
        }
    };

    useEffect(() => {
        const fetchHistorial = async () => {
            if (vehiculo?.id && isOpen) {
                setLoading(true);
                try {
                    const service = new OrdenesTrabajoService();
                    const historial = await service.getOrdenesByVehiculo(vehiculo.id);
                    setOrdenes(historial);
                } catch (error) {
                    console.error('Error fetching historial:', error);
                } finally {
                    setLoading(false);
                }
            }
        };

        fetchHistorial();
    }, [vehiculo, isOpen]);

    if (!vehiculo) return null;

    return (
        <Dialog open={isOpen} onOpenChange={(open) => {
            if (!open) setIsEditing(false);
            onClose();
        }}>
            <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <div className="flex items-center justify-between">
                        <DialogTitle className="flex items-center gap-2 text-2xl">
                            <Car className="h-6 w-6 text-violet-600" />
                            {vehiculo.marca} {vehiculo.modelo}
                            <Badge variant="outline" className="text-lg ml-2 font-mono">
                                {vehiculo.placa}
                            </Badge>
                        </DialogTitle>
                        <div className="flex items-center gap-2 mr-6">
                            <Label htmlFor="veh-edit-mode" className="text-sm font-normal text-gray-500 flex items-center gap-1 cursor-pointer">
                                {isEditing ? <Edit3 className="h-4 w-4 text-violet-600" /> : <Lock className="h-4 w-4" />}
                                {isEditing ? 'Edición habilitada' : 'Solo lectura'}
                            </Label>
                            <Switch
                                id="veh-edit-mode"
                                checked={isEditing}
                                onCheckedChange={setIsEditing}
                            />
                        </div>
                    </div>
                </DialogHeader>

                <div className="py-6 border-b space-y-6">
                    {/* Primary Info */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Propietario</Label>
                            <div className="flex flex-col justify-center h-12 px-3 bg-gray-50/50 rounded-md border">
                                <span className="text-sm font-medium text-gray-900 leading-tight">
                                    {vehiculo.cliente?.nombre_completo || 'Sin propietario'}
                                </span>
                                <span className="text-xs text-gray-500 leading-tight">
                                    {vehiculo.cliente?.numero_documento}
                                </span>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Color</Label>
                            {isEditing ? (
                                <Input
                                    value={formData.color}
                                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                                    placeholder="Color"
                                    className="h-10"
                                />
                            ) : (
                                <div className="flex items-center h-10 px-3 bg-gray-50/50 rounded-md border text-gray-700 capitalize">
                                    {vehiculo.color || <span className="text-gray-400 italic text-sm">-</span>}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Technical Info */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Año de Fabricación</Label>
                            {isEditing ? (
                                <Input
                                    value={formData.anio}
                                    type="number"
                                    onChange={(e) => setFormData({ ...formData, anio: e.target.value })}
                                    placeholder="Ej: 2024"
                                    className="h-10"
                                />
                            ) : (
                                <div className="flex items-center h-10 px-3 bg-gray-50/50 rounded-md border text-gray-700">
                                    {vehiculo.anio || <span className="text-gray-400 italic text-sm">-</span>}
                                </div>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Kilometraje Actual</Label>
                            {isEditing ? (
                                <Input
                                    value={formData.kilometraje}
                                    type="number"
                                    onChange={(e) => setFormData({ ...formData, kilometraje: e.target.value })}
                                    placeholder="Ej: 50000"
                                    className="h-10"
                                    min="0"
                                />
                            ) : (
                                <div className="flex items-center h-10 px-3 bg-gray-50/50 rounded-md border text-gray-700">
                                    {vehiculo.kilometraje_actual ? `${vehiculo.kilometraje_actual.toLocaleString()} km` : <span className="text-gray-400 italic text-sm">No registrado</span>}
                                </div>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">VIN / Chasis</Label>
                            {isEditing ? (
                                <Input
                                    value={formData.vin}
                                    onChange={(e) => setFormData({ ...formData, vin: e.target.value })}
                                    placeholder="VIN del vehículo"
                                    className="h-10 font-mono"
                                />
                            ) : (
                                <div className="flex items-center h-10 px-3 bg-gray-50/50 rounded-md border text-gray-700 font-mono text-sm">
                                    {vehiculo.vin || <span className="text-gray-400 italic text-sm">No registrado</span>}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {isEditing && (
                    <div className="flex justify-end pt-2 pb-4">
                        <Button
                            onClick={handleSave}
                            disabled={saving}
                            className="bg-green-600 hover:bg-green-700"
                        >
                            {saving ? (
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            ) : (
                                <Save className="h-4 w-4 mr-2" />
                            )}
                            Guardar Cambios
                        </Button>
                    </div>
                )}

                <div className="flex-1 overflow-hidden flex flex-col">
                    <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                        <Calendar className="h-5 w-5 text-gray-500" />
                        Historial de Servicios
                    </h3>

                    <ScrollArea className="flex-1 pr-4">
                        {loading ? (
                            <p className="text-center text-gray-500 py-10">Cargando historial...</p>
                        ) : ordenes.length === 0 ? (
                            <p className="text-center text-gray-500 py-10 bg-gray-50 rounded-lg border border-dashed">
                                Este vehículo no registra órdenes de trabajo previas.
                            </p>
                        ) : (
                            <div className="space-y-4">
                                {ordenes.map((orden) => (
                                    <div key={orden.id} className="border rounded-lg p-4 bg-gray-50 hover:bg-white transition-colors">
                                        <div className="flex justify-between items-start mb-2">
                                            <div className="flex items-center gap-2">
                                                <Badge variant={orden.estado === 'entregado' ? 'default' : 'secondary'} className="capitalize">
                                                    {orden.estado}
                                                </Badge>
                                                <span className="text-sm text-gray-500">
                                                    {format(new Date(orden.created_at), "d 'de' MMMM, yyyy", { locale: es })}
                                                </span>
                                            </div>
                                            <span className="font-mono text-sm font-medium">#{orden.numero_orden}</span>
                                        </div>

                                        <p className="text-sm font-medium mb-2 text-gray-700">
                                            Problema reportado: <span className="font-normal">{(orden as any).diagnostico_cliente || 'Sin descripción'}</span>
                                        </p>

                                        <div className="flex items-center gap-4 text-xs text-gray-500 mt-2 border-t pt-2">
                                            <div className="flex items-center gap-1">
                                                <FileText className="h-3 w-3" />
                                                {/* Sería ideal contar items si tuviéramos ese dato, por ahora placeholder */}
                                                Ver detalles completos
                                            </div>
                                            <div className="ml-auto font-medium text-gray-900">
                                                Total: S/ {(orden as any).total_estimado?.toFixed(2) || '0.00'}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </ScrollArea>
                </div>

            </DialogContent>
        </Dialog>
    );
};
