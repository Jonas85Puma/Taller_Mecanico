import { useEffect, useState } from 'react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Receipt,
    Search,
    Download,
    Eye,
    FileText,
    DollarSign,
    TrendingUp,
    Calendar,
    AlertCircle
} from 'lucide-react';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FacturasService } from '@/services/facturasService';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { InvoiceDetailModal } from '@/components/modals/InvoiceDetailModal';

export const FacturacionPage = () => {
    const [facturas, setFacturas] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [stats, setStats] = useState({ total: 0, pagadas: 0, pendientes: 0, montoTotal: 0 });
    const [selectedFacturaId, setSelectedFacturaId] = useState<string | null>(null);
    const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);

    useEffect(() => {
        loadFacturas();
    }, []);

    const loadFacturas = async () => {
        try {
            setLoading(true);
            const data = await FacturasService.getAll();
            setFacturas(data || []);

            // Calculate stats
            const pagadas = data?.filter((f: any) => f.estado_pago === 'pagado') || [];
            const pendientes = data?.filter((f: any) => f.estado_pago !== 'pagado') || [];
            const montoTotal = data?.reduce((acc: number, f: any) => acc + (f.total || 0), 0) || 0;

            setStats({
                total: data?.length || 0,
                pagadas: pagadas.length,
                pendientes: pendientes.length,
                montoTotal
            });
        } catch (err: any) {
            console.error('Error loading facturas:', err);
            setError(err.message || 'Error al cargar facturas');
        } finally {
            setLoading(false);
        }
    };

    const filteredFacturas = facturas.filter((f: any) => {
        const term = searchTerm.toLowerCase();
        return (
            f.serie?.toLowerCase().includes(term) ||
            f.correlativo?.toString().includes(term) ||
            f.clientes?.nombre_completo?.toLowerCase().includes(term)
        );
    });

    const getEstadoBadge = (estado: string) => {
        switch (estado) {
            case 'pagado':
                return <Badge className="bg-green-500">Pagado</Badge>;
            case 'pendiente':
                return <Badge variant="outline" className="text-yellow-600 border-yellow-600">Pendiente</Badge>;
            case 'anulado':
                return <Badge variant="destructive">Anulado</Badge>;
            default:
                return <Badge variant="secondary">{estado}</Badge>;
        }
    };

    return (
        <DashboardLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
                            <Receipt className="h-8 w-8 text-emerald-600" />
                            Facturación
                        </h1>
                        <p className="text-gray-600 mt-1">
                            Gestión de comprobantes y pagos
                        </p>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-500">Total Facturas</p>
                                    <p className="text-2xl font-bold">{stats.total}</p>
                                </div>
                                <FileText className="h-8 w-8 text-blue-500" />
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-500">Pagadas</p>
                                    <p className="text-2xl font-bold text-green-600">{stats.pagadas}</p>
                                </div>
                                <DollarSign className="h-8 w-8 text-green-500" />
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-500">Pendientes</p>
                                    <p className="text-2xl font-bold text-yellow-600">{stats.pendientes}</p>
                                </div>
                                <Calendar className="h-8 w-8 text-yellow-500" />
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-500">Monto Total</p>
                                    <p className="text-2xl font-bold text-emerald-600">
                                        S/. {stats.montoTotal.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                                    </p>
                                </div>
                                <TrendingUp className="h-8 w-8 text-emerald-500" />
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Search */}
                <Card>
                    <CardContent className="pt-6">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input
                                placeholder="Buscar por serie, correlativo o cliente..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                    </CardContent>
                </Card>

                {error && (
                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                {/* Table */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-emerald-800">Comprobantes Emitidos</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Comprobante</TableHead>
                                        <TableHead>Fecha</TableHead>
                                        <TableHead>Cliente</TableHead>
                                        <TableHead className="text-right">Subtotal</TableHead>
                                        <TableHead className="text-right">IGV</TableHead>
                                        <TableHead className="text-right">Total</TableHead>
                                        <TableHead>Estado</TableHead>
                                        <TableHead className="text-right">Acciones</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {loading ? (
                                        <TableRow>
                                            <TableCell colSpan={8} className="text-center py-10">
                                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mx-auto"></div>
                                                <p className="text-gray-600 mt-2">Cargando facturas...</p>
                                            </TableCell>
                                        </TableRow>
                                    ) : filteredFacturas.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={8} className="text-center py-10 text-gray-500">
                                                <Receipt className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                                                <p className="font-medium">No hay facturas registradas</p>
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        filteredFacturas.map((factura) => (
                                            <TableRow key={factura.id} className="hover:bg-emerald-50/50 transition-colors">
                                                <TableCell className="font-mono font-medium">
                                                    {factura.serie}-{String(factura.correlativo).padStart(8, '0')}
                                                </TableCell>
                                                <TableCell>
                                                    {factura.fecha_emision ? format(new Date(factura.fecha_emision), 'dd/MM/yyyy', { locale: es }) : '-'}
                                                </TableCell>
                                                <TableCell>
                                                    {factura.clientes?.nombre_completo || 'Cliente'}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    S/. {factura.subtotal?.toFixed(2)}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    S/. {factura.igv?.toFixed(2)}
                                                </TableCell>
                                                <TableCell className="text-right font-bold">
                                                    S/. {factura.total?.toFixed(2)}
                                                </TableCell>
                                                <TableCell>
                                                    {getEstadoBadge(factura.estado_pago)}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <div className="flex justify-end gap-2">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => {
                                                                setSelectedFacturaId(factura.id);
                                                                setInvoiceModalOpen(true);
                                                            }}
                                                            title="Ver factura"
                                                        >
                                                            <Eye className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => {
                                                                setSelectedFacturaId(factura.id);
                                                                setInvoiceModalOpen(true);
                                                            }}
                                                            title="Descargar factura"
                                                        >
                                                            <Download className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Invoice Detail Modal */}
            <InvoiceDetailModal
                open={invoiceModalOpen}
                onOpenChange={setInvoiceModalOpen}
                facturaId={selectedFacturaId}
            />
        </DashboardLayout>
    );
};
