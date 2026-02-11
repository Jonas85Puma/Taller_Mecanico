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
    Package,
    Search,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
    Plus,
    AlertTriangle
} from 'lucide-react';
import { useRepuestos } from '../hooks/useRepuestos';
import { cn } from '../lib/utils';
import { RepuestoModal } from '../components/modals/RepuestoModal';

export const InventarioPage = () => {
    const {
        repuestos,
        loading,
        error,
        totalCount,
        currentPage,
        totalPages,
        fetchRepuestos
    } = useRepuestos();

    const [searchTerm, setSearchTerm] = useState('');
    // const [showLowStock, setShowLowStock] = useState(false);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedRepuestoId, setSelectedRepuestoId] = useState<string | null>(null);

    // Cargar inventario al montar o cambiar dependencias
    useEffect(() => {
        const timer = setTimeout(() => {
            fetchRepuestos(currentPage, {
                search: searchTerm,
                // stockBajo: showLowStock
            });
        }, 500);
        return () => clearTimeout(timer);
    }, [fetchRepuestos, currentPage, searchTerm]);

    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(e.target.value);
        if (currentPage !== 1) {
            // Reset page logic handled by hook fetch if needed,
            // but here useEffect triggers. Ideally we'd reset page state in parent.
            // For this implementation, user stays on current page until fetch updates or manual reset.
        }
    };

    const handlePageChange = (page: number) => {
        fetchRepuestos(page, { search: searchTerm });
    };

    const handleCreate = () => {
        setSelectedRepuestoId(null);
        setIsModalOpen(true);
    };

    const handleEdit = (id: string) => {
        setSelectedRepuestoId(id);
        setIsModalOpen(true);
    };

    const handleSuccess = () => {
        fetchRepuestos(currentPage, { search: searchTerm });
    };

    return (
        <DashboardLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
                            <Package className="h-8 w-8 text-violet-600" />
                            Gestión de Inventario
                        </h1>
                        <p className="text-gray-600 mt-1">
                            Control de repuestos, stock y precios
                        </p>
                    </div>
                    <Button
                        className="bg-violet-600 hover:bg-violet-700"
                        onClick={handleCreate}
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        Nuevo Repuesto
                    </Button>
                </div>

                {/* Filters Card */}
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex flex-col md:flex-row gap-4 justify-between">
                            <div className="relative flex-1 max-w-sm">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                    placeholder="Buscar por código, nombre o descripción..."
                                    value={searchTerm}
                                    onChange={handleSearch}
                                    className="pl-9"
                                />
                            </div>
                            {/* Low Stock Toggle could go here */}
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
                            <Package className="h-5 w-5" />
                            Lista de Repuestos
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
                                        <TableHead>Código</TableHead>
                                        <TableHead>Producto</TableHead>
                                        <TableHead className="text-right">Stock</TableHead>
                                        <TableHead className="text-right">Precio Venta</TableHead>
                                        <TableHead>Ubicación</TableHead>
                                        <TableHead className="text-right">Acciones</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {loading ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-10">
                                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-600 mx-auto"></div>
                                                <p className="text-gray-600 mt-2">Cargando inventario...</p>
                                            </TableCell>
                                        </TableRow>
                                    ) : repuestos.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-10 text-gray-500">
                                                <Package className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                                                <p className="font-medium">No se encontraron repuestos.</p>
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        repuestos.map((item) => (
                                            <TableRow key={item.id} className="hover:bg-violet-50/50 transition-colors">
                                                <TableCell className="font-mono text-xs font-medium">
                                                    <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded">
                                                        {item.codigo_parte}
                                                    </span>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-col">
                                                        <span className="font-medium">{item.nombre}</span>
                                                        <span className="text-xs text-gray-500">{item.marca || 'Genérico'}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <div className={cn(
                                                        "inline-flex flex-col items-end",
                                                        (item.stock_actual || 0) <= (item.stock_minimo || 5) ? "text-red-600 font-bold" : "text-green-600"
                                                    )}>
                                                        <span>{item.stock_actual}</span>
                                                        {(item.stock_actual || 0) <= (item.stock_minimo || 5) && (
                                                            <span className="text-[10px] flex items-center gap-1">
                                                                <AlertTriangle className="h-3 w-3" /> Bajo Stock
                                                            </span>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-right font-medium">
                                                    S/ {item.precio_venta}
                                                </TableCell>
                                                <TableCell className="text-sm text-gray-500">
                                                    {item.ubicacion || '-'}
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

            <RepuestoModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSuccess={handleSuccess}
                repuestoId={selectedRepuestoId}
            />
        </DashboardLayout>
    );
};
