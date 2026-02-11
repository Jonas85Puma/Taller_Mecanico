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
    Wrench,
    Search,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
    Plus
} from 'lucide-react';
import { useServicios } from '../hooks/useServicios';
import { ServicioModal } from '../components/modals/ServicioModal';

export const ServiciosPage = () => {
    const {
        servicios,
        loading,
        error,
        totalCount,
        currentPage,
        totalPages,
        fetchServicios
    } = useServicios();

    const [searchTerm, setSearchTerm] = useState('');

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedServicioId, setSelectedServicioId] = useState<string | null>(null);

    // Cargar servicios al montar o cambiar dependencias
    useEffect(() => {
        const timer = setTimeout(() => {
            fetchServicios(currentPage, { search: searchTerm });
        }, 500);
        return () => clearTimeout(timer);
    }, [fetchServicios, currentPage, searchTerm]);

    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(e.target.value);
    };

    const handlePageChange = (page: number) => {
        fetchServicios(page, { search: searchTerm });
    };

    const handleCreate = () => {
        setSelectedServicioId(null);
        setIsModalOpen(true);
    };

    const handleEdit = (id: string) => {
        setSelectedServicioId(id);
        setIsModalOpen(true);
    };

    const handleSuccess = () => {
        fetchServicios(currentPage, { search: searchTerm });
    };

    return (
        <DashboardLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
                            <Wrench className="h-8 w-8 text-violet-600" />
                            Catálogo de Servicios
                        </h1>
                        <p className="text-gray-600 mt-1">
                            Gestión de mano de obra y servicios ofrecidos
                        </p>
                    </div>
                    <Button
                        className="bg-violet-600 hover:bg-violet-700"
                        onClick={handleCreate}
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        Nuevo Servicio
                    </Button>
                </div>

                {/* Filters Card */}
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex gap-4">
                            <div className="relative flex-1 max-w-sm">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                    placeholder="Buscar por nombre o descripción..."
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

                {/* Tabla Card */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-violet-800 flex items-center gap-2">
                            <Wrench className="h-5 w-5" />
                            Lista de Servicios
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
                                        <TableHead>Servicio</TableHead>
                                        <TableHead>Descripción</TableHead>
                                        <TableHead className="text-right">Precio Sugerido</TableHead>
                                        <TableHead className="text-right">Acciones</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {loading ? (
                                        <TableRow>
                                            <TableCell colSpan={4} className="text-center py-10">
                                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-600 mx-auto"></div>
                                                <p className="text-gray-600 mt-2">Cargando servicios...</p>
                                            </TableCell>
                                        </TableRow>
                                    ) : servicios.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={4} className="text-center py-10 text-gray-500">
                                                <Wrench className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                                                <p className="font-medium">No se encontraron servicios.</p>
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        servicios.map((item) => (
                                            <TableRow key={item.id} className="hover:bg-violet-50/50 transition-colors">
                                                <TableCell className="font-medium">
                                                    {item.nombre}
                                                </TableCell>
                                                <TableCell className="text-sm text-gray-500 max-w-md truncate">
                                                    {item.descripcion || '-'}
                                                </TableCell>
                                                <TableCell className="text-right font-medium">
                                                    {item.precio_estandar ? `S/ ${item.precio_estandar}` : 'Variable'}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="text-violet-600 hover:text-violet-700 hover:bg-violet-50 border-violet-200"
                                                        onClick={() => handleEdit(item.id)}
                                                    >
                                                        Editar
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
            </div>

            <ServicioModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSuccess={handleSuccess}
                servicioId={selectedServicioId}
            />
        </DashboardLayout>
    );
};
