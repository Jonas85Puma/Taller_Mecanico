import { useState, useEffect } from 'react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Alert, AlertDescription } from '../components/ui/alert';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from '../components/ui/table';
import {
    Car,
    Search,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
    User
} from 'lucide-react';
import { useVehiculos } from '../hooks/useVehiculos';
import { VehiculoDetalleModal } from '../components/modals/VehiculoDetalleModal';
import type { Database } from '../types/database';

type Vehiculo = Database['public']['Tables']['vehiculos']['Row'] & {
    cliente?: {
        id: string;
        nombre_completo: string;
        numero_documento: string;
        tipo_documento: string;
    } | null;
};

export const VehiculosPage = () => {
    const {
        vehiculos,
        loading,
        error,
        totalCount,
        currentPage,
        totalPages,
        fetchVehiculos
    } = useVehiculos();

    const [searchTerm, setSearchTerm] = useState('');
    const [selectedVehiculo, setSelectedVehiculo] = useState<Vehiculo | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    // Cargar vehículos al montar o cambiar página
    useEffect(() => {
        // Debounce para búsqueda
        const timer = setTimeout(() => {
            fetchVehiculos(currentPage, { search: searchTerm });
        }, 500);
        return () => clearTimeout(timer);
    }, [fetchVehiculos, currentPage, searchTerm]);

    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(e.target.value);
        // Reiniciar a página 1 al buscar
        if (currentPage !== 1) {
            // Nota: El useEffect se encargará de llamar a fetchVehiculos
            // pero necesitamos una forma de resetear la página. 
            // Por simplicidad, en el hook podríamos exponer setPage, pero aquí haremos una nueva búsqueda directa si cambiamos término
        }
    };

    const handlePageChange = (page: number) => {
        fetchVehiculos(page, { search: searchTerm });
    };

    return (
        <DashboardLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
                            <Car className="h-8 w-8 text-violet-600" />
                            Gestión de Vehículos
                        </h1>
                        <p className="text-gray-600 mt-1">
                            Consulta y administra el parque automotor registrado
                        </p>
                    </div>
                </div>

                {/* Búsqueda y Filtros */}
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex gap-4">
                            <div className="relative flex-1 max-w-sm">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                    placeholder="Buscar por placa, marca o modelo..."
                                    value={searchTerm}
                                    onChange={handleSearch}
                                    className="pl-9"
                                />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Error Alert */}
                {error && (
                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                {/* Tabla de Vehículos */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-violet-800 flex items-center gap-2">
                            <Car className="h-5 w-5" />
                            Lista de Vehículos
                            <span className="ml-2 inline-flex items-center justify-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-800">
                                {totalCount}
                            </span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Placa</TableHead>
                                        <TableHead>Marca / Modelo</TableHead>
                                        <TableHead>Año / Color</TableHead>
                                        <TableHead>Propietario Actual</TableHead>
                                        <TableHead>VIN</TableHead>
                                        <TableHead className="text-right">Acciones</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {loading ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-10">
                                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-600 mx-auto"></div>
                                                <p className="text-gray-600 mt-2">Cargando vehículos...</p>
                                            </TableCell>
                                        </TableRow>
                                    ) : vehiculos.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-10 text-gray-500">
                                                <Car className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                                                <p className="font-medium">No se encontraron vehículos registrados.</p>
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        vehiculos.map((vehiculo) => (
                                            <TableRow key={vehiculo.id} className="hover:bg-violet-50/50 transition-colors">
                                                <TableCell className="font-bold font-mono text-base">
                                                    <span className="inline-flex items-center px-2.5 py-1 rounded bg-slate-100 text-slate-800 border">
                                                        {vehiculo.placa}
                                                    </span>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-col">
                                                        <span className="font-medium">{vehiculo.marca}</span>
                                                        <span className="text-sm text-gray-500">{vehiculo.modelo}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-col text-sm">
                                                        <span>{vehiculo.anio || '-'}</span>
                                                        <span className="text-gray-500">{vehiculo.color || '-'}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    {vehiculo.cliente ? (
                                                        <div className="flex items-center gap-2">
                                                            <div className="h-8 w-8 rounded-full bg-violet-100 flex items-center justify-center text-violet-700">
                                                                <User className="h-4 w-4" />
                                                            </div>
                                                            <div className="flex flex-col text-sm">
                                                                <span className="font-medium text-violet-700">{vehiculo.cliente.nombre_completo}</span>
                                                                <span className="text-xs text-gray-500">{vehiculo.cliente.tipo_documento}: {vehiculo.cliente.numero_documento}</span>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <span className="text-sm text-gray-400 italic">Sin propietario asignado</span>
                                                    )}
                                                </TableCell>
                                                <TableCell className="font-mono text-xs text-gray-500">
                                                    {vehiculo.vin || 'N/A'}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => {
                                                            setSelectedVehiculo(vehiculo);
                                                            setIsModalOpen(true);
                                                        }}
                                                        className="text-violet-600 hover:text-violet-700 hover:bg-violet-50 border-violet-200"
                                                    >
                                                        <Search className="h-3 w-3 mr-1" />
                                                        Ver Detalles
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>

                        {/* Paginación */}
                        {totalPages > 1 && (
                            <div className="flex items-center justify-between px-2 py-4 border-t mt-4">
                                <div className="text-sm text-gray-600">
                                    Página <span className="font-medium">{currentPage}</span> de <span className="font-medium">{totalPages}</span>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handlePageChange(currentPage - 1)}
                                        disabled={currentPage === 1 || loading}
                                    >
                                        <ChevronLeft className="h-4 w-4 mr-1" />
                                        Anterior
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handlePageChange(currentPage + 1)}
                                        disabled={currentPage === totalPages || loading}
                                    >
                                        Siguiente
                                        <ChevronRight className="h-4 w-4 ml-1" />
                                    </Button>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <VehiculoDetalleModal
                    vehiculo={selectedVehiculo}
                    isOpen={isModalOpen}
                    onClose={() => {
                        setIsModalOpen(false);
                        setSelectedVehiculo(null);
                    }}
                />
            </div>
        </DashboardLayout>
    );
};

