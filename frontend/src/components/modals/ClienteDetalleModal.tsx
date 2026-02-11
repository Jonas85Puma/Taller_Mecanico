import { useEffect, useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '../ui/dialog';
import { Card, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { ScrollArea } from '../ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Switch } from '../ui/switch';
import { ClientesService } from '../../services/clientesService';
import { OrdenesTrabajoService } from '../../services/ordenesTrabajoService';
import { VehiculosService } from '../../services/vehiculosService';
import type { Database, OrdenTrabajoConCliente } from '../../types/database';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { User, Car, FileText, Phone, Mail, Edit3, Save, Lock } from 'lucide-react';

type Customer = Database['public']['Tables']['clientes']['Row'];
type Vehiculo = Database['public']['Tables']['vehiculos']['Row'];

interface ClienteDetalleModalProps {
    cliente: Customer | null;
    isOpen: boolean;
    onClose: () => void;
}

export const ClienteDetalleModal = ({ cliente, isOpen, onClose }: ClienteDetalleModalProps) => {
    const [ordenes, setOrdenes] = useState<OrdenTrabajoConCliente[]>([]);
    const [vehiculos, setVehiculos] = useState<Vehiculo[]>([]);
    const [loadingOrdenes, setLoadingOrdenes] = useState(false);
    const [loadingVehiculos, setLoadingVehiculos] = useState(false);

    // Edit Mode State
    const [isEditing, setIsEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState({
        telefono: '',
        email: '',
        direccion: ''
    });

    // Update local state when client changes
    useEffect(() => {
        if (cliente) {
            setFormData({
                telefono: cliente.telefono || '',
                email: cliente.email || '',
                direccion: cliente.direccion || ''
            });
        }
    }, [cliente]);

    const handleSave = async () => {
        if (!cliente) return;
        setSaving(true);
        try {
            await ClientesService.update(cliente.id, {
                telefono: formData.telefono,
                email: formData.email,
                direccion: formData.direccion
            });

            // Update the local cliente object if possible, or trigger a refresh?
            // Ideally we'd have a callback onUpdate, but for now we manually update the prop reference in memory if feasible,
            // or just rely on the fact that if we close and re-open it might refresh.
            // But better: mutation logic.
            // Since we don't have an onUpdate prop easily available without refactoring parent, 
            // we will just toggle off editing. The user will see the new values in the form instantly because we use formData controlled inputs.
            // However, the "Read Only" view uses `cliente` prop. So we need to update that visual too.
            // We can cheat visually by updating a local "displayClient" state, but simpler is to assume parent might refresh.

            // Actually, let's update the mutable `cliente` object in place for display purposes in this session
            // (Standard React anti-pattern but efficient here unless we lift state)
            cliente.telefono = formData.telefono;
            cliente.email = formData.email;
            cliente.direccion = formData.direccion;

            setIsEditing(false);
        } catch (error) {
            console.error('Error updating client:', error);
        } finally {
            setSaving(false);
        }
    };

    useEffect(() => {
        const fetchData = async () => {
            if (cliente?.id && isOpen) {
                setLoadingOrdenes(true);
                setLoadingVehiculos(true);
                try {
                    const otService = new OrdenesTrabajoService();
                    const vehiculosRes = await VehiculosService.getByClienteId(cliente.id);
                    const ordenesRes = await otService.getOrdenesByCliente(cliente.id);

                    setVehiculos(vehiculosRes);
                    setOrdenes(ordenesRes);
                } catch (error) {
                    console.error('Error fetching details:', error);
                } finally {
                    setLoadingOrdenes(false);
                    setLoadingVehiculos(false);
                }
            }
        };

        fetchData();
    }, [cliente, isOpen]);

    if (!cliente) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <div className="flex items-center justify-between">
                        <DialogTitle className="flex items-center gap-2 text-2xl">
                            <User className="h-6 w-6 text-violet-600" />
                            {cliente.nombre_completo}
                        </DialogTitle>
                        <div className="flex items-center gap-2 mr-6">
                            <Label htmlFor="edit-mode" className="text-sm font-normal text-gray-500 flex items-center gap-1 cursor-pointer">
                                {isEditing ? <Edit3 className="h-4 w-4 text-violet-600" /> : <Lock className="h-4 w-4" />}
                                {isEditing ? 'Edición habilitada' : 'Solo lectura'}
                            </Label>
                            <Switch
                                id="edit-mode"
                                checked={isEditing}
                                onCheckedChange={setIsEditing}
                            />
                        </div>
                    </div>
                </DialogHeader>

                <div className="py-6 border-b space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Identification - Always Read Only */}
                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Identificación</Label>
                            <div className="flex items-center gap-2 h-10 px-3 bg-gray-50/50 rounded-md border text-gray-700">
                                <Badge variant="outline" className="bg-white border-gray-200 text-gray-600 h-6">{cliente.tipo_documento}</Badge>
                                <span className="font-mono font-medium">{cliente.numero_documento}</span>
                            </div>
                        </div>

                        {/* Phone Check */}
                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Teléfono / Celular</Label>
                            {isEditing ? (
                                <Input
                                    value={formData.telefono}
                                    onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                                    placeholder="Ej: 999888777"
                                    className="h-10"
                                />
                            ) : (
                                <div className="flex items-center gap-2 h-10 px-3 bg-gray-50/50 rounded-md border text-gray-700">
                                    <Phone className="h-4 w-4 text-gray-400" />
                                    {cliente.telefono ? (
                                        <span className="font-medium">{cliente.telefono}</span>
                                    ) : (
                                        <span className="text-gray-400 italic text-sm">No registrado</span>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Email */}
                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Correo Electrónico</Label>
                            {isEditing ? (
                                <Input
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    placeholder="correo@ejemplo.com"
                                    className="h-10"
                                />
                            ) : (
                                <div className="flex items-center gap-2 h-10 px-3 bg-gray-50/50 rounded-md border text-gray-700">
                                    <Mail className="h-4 w-4 text-gray-400" />
                                    {cliente.email ? (
                                        <span className="font-medium truncate">{cliente.email}</span>
                                    ) : (
                                        <span className="text-gray-400 italic text-sm">No registrado</span>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Address */}
                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Dirección</Label>
                            {isEditing ? (
                                <Input
                                    value={formData.direccion}
                                    onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                                    placeholder="Dirección del cliente"
                                    className="h-10"
                                />
                            ) : (
                                <div className="flex items-center gap-2 h-10 px-3 bg-gray-50/50 rounded-md border text-gray-700">
                                    <div className="truncate">
                                        {cliente.direccion || <span className="text-gray-400 italic text-sm">No registrada</span>}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {isEditing && (
                    <div className="flex justify-end pt-4 pb-2">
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

                <Tabs defaultValue="vehiculos" className="flex-1 flex flex-col overflow-hidden">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="vehiculos" className="gap-2">
                            <Car className="h-4 w-4" />
                            Vehículos
                        </TabsTrigger>
                        <TabsTrigger value="historial" className="gap-2">
                            <FileText className="h-4 w-4" />
                            Historial de Servicios
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="vehiculos" className="flex-1 overflow-hidden flex flex-col mt-4">
                        <ScrollArea className="flex-1 pr-4">
                            {loadingVehiculos ? (
                                <div className="flex flex-col items-center justify-center py-10 text-gray-500">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-600 mb-2"></div>
                                    <p>Cargando vehículos...</p>
                                </div>
                            ) : vehiculos.length === 0 ? (
                                <Card className="border-dashed shadow-none bg-gray-50/50">
                                    <CardContent className="flex flex-col items-center justify-center py-10 text-center">
                                        <Car className="h-10 w-10 text-gray-300 mb-2" />
                                        <p className="text-gray-500 font-medium">No hay vehículos registrados</p>
                                        <p className="text-sm text-gray-400">Este cliente no tiene vehículos asociados.</p>
                                    </CardContent>
                                </Card>
                            ) : (
                                <div className="grid grid-cols-1 gap-3">
                                    {vehiculos.map((vehiculo) => (
                                        <div key={vehiculo.id} className="group relative flex items-center justify-between p-4 border rounded-xl bg-white shadow-sm hover:shadow-md transition-all hover:border-violet-200">
                                            <div className="flex items-center gap-4">
                                                <div className="h-12 w-12 rounded-full bg-violet-50 flex items-center justify-center border border-violet-100 group-hover:bg-violet-100 transition-colors">
                                                    <Car className="h-6 w-6 text-violet-600" />
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-bold text-lg text-gray-900">{vehiculo.placa}</span>
                                                        <Badge variant="outline" className="text-xs font-normal bg-gray-50">
                                                            {vehiculo.anio}
                                                        </Badge>
                                                    </div>
                                                    <p className="text-sm text-gray-600 font-medium">{vehiculo.marca} {vehiculo.modelo}</p>
                                                    <p className="text-xs text-gray-400 capitalize">{vehiculo.color}</p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <Badge variant="secondary" className="font-mono text-xs">
                                                    {vehiculo.vin || 'VIN no registrado'}
                                                </Badge>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </ScrollArea>
                    </TabsContent>

                    <TabsContent value="historial" className="flex-1 overflow-hidden flex flex-col mt-4">
                        <ScrollArea className="flex-1 pr-4">
                            {loadingOrdenes ? (
                                <div className="flex flex-col items-center justify-center py-10 text-gray-500">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-600 mb-2"></div>
                                    <p>Cargando historial...</p>
                                </div>
                            ) : ordenes.length === 0 ? (
                                <Card className="border-dashed shadow-none bg-gray-50/50">
                                    <CardContent className="flex flex-col items-center justify-center py-10 text-center">
                                        <FileText className="h-10 w-10 text-gray-300 mb-2" />
                                        <p className="text-gray-500 font-medium">No hay servicios registrados</p>
                                        <p className="text-sm text-gray-400">Este cliente no tiene historial de órdenes.</p>
                                    </CardContent>
                                </Card>
                            ) : (
                                <div className="space-y-4">
                                    {ordenes.map((orden) => (
                                        <div key={orden.id} className="relative border rounded-xl p-0 bg-white shadow-sm hover:shadow-md transition-all overflow-hidden group">
                                            <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${orden.estado === 'entregado' ? 'bg-green-500' :
                                                orden.estado === 'pendiente' ? 'bg-yellow-400' :
                                                    orden.estado === 'cancelado' ? 'bg-red-500' :
                                                        'bg-blue-500'
                                                }`} />

                                            <div className="p-4 pl-6">
                                                <div className="flex justify-between items-start mb-3">
                                                    <div>
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <span className="font-bold text-gray-900">Orden #{orden.numero_orden}</span>
                                                            <span className="text-xs text-gray-400">•</span>
                                                            <span className="text-sm text-gray-500">
                                                                {format(new Date(orden.created_at), "d 'de' MMMM, yyyy", { locale: es })}
                                                            </span>
                                                        </div>
                                                        <Badge variant={orden.estado === 'entregado' ? 'default' : 'secondary'} className="capitalize shadow-sm">
                                                            {orden.estado.replace('_', ' ')}
                                                        </Badge>
                                                    </div>
                                                    <div className="text-right">
                                                        <div className="text-2xl font-bold text-gray-900">
                                                            S/ {orden.total_estimado?.toFixed(2) || '0.00'}
                                                        </div>
                                                        <div className="text-xs text-gray-400 font-medium uppercase tracking-wide">Total Estimado</div>
                                                    </div>
                                                </div>

                                                <div className="bg-gray-50 rounded-lg p-3 mb-3 border border-gray-100">
                                                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Diagnóstico / Problema</p>
                                                    <p className="text-sm text-gray-700 italic">
                                                        "{(orden as any).diagnostico_cliente || orden.diagnostico_tecnico || 'Sin descripción'}"
                                                    </p>
                                                </div>

                                                <div className="flex justify-end pt-2 border-t border-gray-100">
                                                    {/* Here we could add an 'Open Order' button in the future */}
                                                    <div className="flex items-center gap-1 text-xs text-violet-600 font-medium">
                                                        <FileText className="h-3 w-3" />
                                                        Ver detalles completos
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </ScrollArea>
                    </TabsContent>
                </Tabs>

            </DialogContent>
        </Dialog>
    );
};
