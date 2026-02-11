import React, { useRef, useState, useEffect } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    Printer,
    Download,
    User,
    Car,
    FileText,
    Calendar,
    CreditCard,
    Loader2
} from 'lucide-react';
import { FacturasService } from '@/services/facturasService';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface InvoiceDetailModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    facturaId: string | null;
}

interface FacturaDetalle {
    id: string;
    serie: string;
    correlativo: number;
    fecha_emision: string;
    subtotal: number;
    igv: number;
    total: number;
    estado_pago: string;
    metodo_pago?: string;
    ordenes_trabajo?: {
        id: string;
        numero_orden: string;
        diagnostico_cliente?: string;
        diagnostico_tecnico?: string;
        vehiculos?: {
            placa: string;
            marca: string;
            modelo: string;
            anio?: number;
            color?: string;
            vehiculo_clientes?: Array<{
                es_actual: boolean;
                clientes: {
                    nombre_completo: string;
                    numero_documento: string;
                    tipo_documento?: string;
                    telefono?: string;
                    email?: string;
                    direccion?: string;
                };
            }>;
        };
        ot_detalles?: Array<{
            id: string;
            tipo: string;
            cantidad: number;
            precio_unitario: number;
            subtotal: number;
            repuestos?: { nombre: string; codigo_parte?: string };
            servicios?: { nombre: string };
        }>;
    };
}

export const InvoiceDetailModal: React.FC<InvoiceDetailModalProps> = ({
    open,
    onOpenChange,
    facturaId
}) => {
    const printRef = useRef<HTMLDivElement>(null);
    const [factura, setFactura] = useState<FacturaDetalle | null>(null);
    const [loading, setLoading] = useState(false);
    const [downloading, setDownloading] = useState(false);

    useEffect(() => {
        if (open && facturaId) {
            loadFactura();
        }
    }, [open, facturaId]);

    const loadFactura = async () => {
        if (!facturaId) return;

        setLoading(true);
        try {
            const data = await FacturasService.getById(facturaId);
            setFactura(data as unknown as FacturaDetalle);
        } catch (error) {
            console.error('Error loading factura:', error);
        } finally {
            setLoading(false);
        }
    };

    const handlePrint = () => {
        const printContent = printRef.current;
        if (!printContent) return;

        const printWindow = window.open('', '_blank');
        if (!printWindow) return;

        printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Factura ${factura?.serie}-${String(factura?.correlativo).padStart(8, '0')}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
              font-family: 'Inter', Arial, sans-serif; 
              padding: 40px; 
              color: #1f2937;
              font-size: 13px;
              line-height: 1.5;
            }
            .invoice-container { max-width: 800px; margin: 0 auto; }
            
            /* Header */
            .header { display: flex; justify-content: space-between; margin-bottom: 40px; padding-bottom: 25px; border-bottom: 2px solid #f3f4f6; }
            .company-info h1 { font-size: 28px; color: #1e3a8a; margin-bottom: 10px; letter-spacing: -0.5px; }
            .company-info p { color: #4b5563; font-size: 13px; margin: 2px 0; }
            
            .invoice-info { text-align: right; }
            .invoice-title { font-size: 12px; font-weight: 700; color: #9ca3af; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 5px; }
            .invoice-number { font-size: 24px; font-weight: bold; color: #1e3a8a; margin-bottom: 10px; }
            .invoice-date { color: #4b5563; font-size: 13px; }
            
            /* Section Grid */
            .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-bottom: 40px; }
            .section-title { font-size: 12px; font-weight: 700; color: #1e3a8a; text-transform: uppercase; letter-spacing: 1px; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px; margin-bottom: 15px; }
            
            .info-item { margin-bottom: 8px; }
            .info-item label { font-size: 11px; font-weight: 600; color: #9ca3af; text-transform: uppercase; display: block; margin-bottom: 2px; }
            .info-item span { font-weight: 500; color: #111827; font-size: 14px; }
            .plate-number { background: #f3f4f6; padding: 2px 6px; border-radius: 4px; font-family: monospace; font-weight: bold; }

            /* Tables */
            .table-section { margin-bottom: 30px; }
            table { width: 100%; border-collapse: separate; border-spacing: 0; width: 100%; }
            th { background: #f9fafb; padding: 12px; text-align: left; font-weight: 600; color: #6b7280; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; border-top: 1px solid #e5e7eb; border-bottom: 1px solid #e5e7eb; }
            td { padding: 12px; border-bottom: 1px solid #e5e7eb; color: #374151; font-weight: 500; }
            .text-right { text-align: right; }
            .text-center { text-align: center; }
            tr:last-child td { border-bottom: none; }
            
            /* Totals */
            .totals { margin-top: 30px; margin-left: auto; width: 300px; background: #f9fafb; padding: 20px; border-radius: 8px; border: 1px solid #f3f4f6; }
            .totals-row { display: flex; justify-content: space-between; padding: 6px 0; color: #4b5563; }
            .totals-row.total { margin-top: 10px; padding-top: 10px; border-top: 1px solid #e5e7eb; font-weight: bold; font-size: 18px; color: #1e3a8a; }
            
            /* Footer */
            .footer { margin-top: 60px; padding-top: 30px; border-top: 1px solid #e5e7eb; text-align: center; color: #9ca3af; font-size: 11px; }
            
            @media print { 
              body { padding: 0; background: white; } 
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
      </html>
    `);

        printWindow.document.close();
        printWindow.focus();

        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 250);
    };

    const handleDownloadPDF = async () => {
        setDownloading(true);

        try {
            // Using html2canvas approach for PDF generation
            const printContent = printRef.current;
            if (!printContent) return;

            // Create a blob with HTML content for download
            const htmlContent = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <title>Factura ${factura?.serie}-${String(factura?.correlativo).padStart(8, '0')}</title>
            <style>
              * { margin: 0; padding: 0; box-sizing: border-box; }
              body { font-family: Arial, sans-serif; padding: 40px; color: #1a1a1a; }
              .invoice-container { max-width: 800px; margin: 0 auto; }
              .header { display: flex; justify-content: space-between; margin-bottom: 30px; }
              .company-info h1 { font-size: 24px; color: #1e40af; }
              .invoice-number { font-size: 18px; font-weight: bold; }
              .section { margin-bottom: 20px; }
              .section-title { font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 5px; margin-bottom: 10px; }
              table { width: 100%; border-collapse: collapse; }
              th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
              th { background: #f5f5f5; }
              .text-right { text-align: right; }
            </style>
          </head>
          <body>
            ${printContent.innerHTML}
          </body>
        </html>
      `;

            const blob = new Blob([htmlContent], { type: 'text/html' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Factura_${factura?.serie}-${String(factura?.correlativo).padStart(8, '0')}.html`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Error downloading:', error);
        } finally {
            setDownloading(false);
        }
    };

    const getStatusBadge = (estado: string) => {
        switch (estado) {
            case 'pagado':
                return <span className="badge badge-success">Pagado</span>;
            case 'pendiente':
                return <span className="badge badge-warning">Pendiente</span>;
            default:
                return <span className="badge">{estado}</span>;
        }
    };

    const cliente = factura?.ordenes_trabajo?.vehiculos?.vehiculo_clientes?.find(vc => vc.es_actual)?.clientes;
    const vehiculo = factura?.ordenes_trabajo?.vehiculos;
    const detalles = factura?.ordenes_trabajo?.ot_detalles || [];
    const servicios = detalles.filter(d => d.tipo === 'servicio');
    const repuestos = detalles.filter(d => d.tipo === 'repuesto');

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <div className="flex items-center justify-between">
                        <DialogTitle className="flex items-center gap-2 text-lg">
                            <FileText className="h-5 w-5 text-emerald-600" />
                            Detalle de Factura
                        </DialogTitle>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handlePrint}
                                disabled={loading || !factura}
                            >
                                <Printer className="h-4 w-4 mr-2" />
                                Imprimir
                            </Button>
                            <Button
                                variant="default"
                                size="sm"
                                onClick={handleDownloadPDF}
                                disabled={loading || !factura || downloading}
                                className="bg-emerald-600 hover:bg-emerald-700"
                            >
                                {downloading ? (
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                ) : (
                                    <Download className="h-4 w-4 mr-2" />
                                )}
                                Descargar
                            </Button>
                        </div>
                    </div>
                </DialogHeader>

                {loading ? (
                    <div className="py-20 flex flex-col items-center justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
                        <p className="text-gray-500 mt-2">Cargando factura...</p>
                    </div>
                ) : factura ? (
                    <div ref={printRef} className="invoice-container p-8 bg-white dark:bg-neutral-900 text-gray-900 dark:text-gray-100 rounded-lg shadow-sm">
                        {/* Header */}
                        <div className="header flex justify-between items-start mb-8 pb-6 border-b-2 border-gray-100 dark:border-neutral-800">
                            <div className="company-info space-y-1">
                                <h1 className="text-3xl font-bold text-blue-900 dark:text-blue-400 tracking-tight mb-2">TallerPro</h1>
                                <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Taller Mecánico Automotriz</p>
                                <p className="text-gray-500 dark:text-gray-500 text-sm">RUC: 20123456789</p>
                                <p className="text-gray-500 dark:text-gray-500 text-sm">Av. Principal 123, Lima, Perú</p>
                            </div>
                            <div className="invoice-info text-right space-y-1">
                                <div className="invoice-title text-sm font-bold text-gray-400 uppercase tracking-widest mb-1">FACTURA DE VENTA</div>
                                <div className="invoice-number text-2xl font-bold text-blue-900 dark:text-blue-400">
                                    {factura.serie}-{String(factura.correlativo).padStart(8, '0')}
                                </div>
                                <div className="text-gray-600 dark:text-gray-400 text-sm mt-2">
                                    <span className="font-semibold text-gray-700 dark:text-gray-300">Emisión:</span>{' '}
                                    {factura.fecha_emision
                                        ? format(new Date(factura.fecha_emision), "dd MMM yyyy", { locale: es })
                                        : 'Sin fecha'}
                                </div>
                                <div className="mt-2">
                                    {getStatusBadge(factura.estado_pago)}
                                </div>
                            </div>
                        </div>

                        {/* Client & Vehicle Info */}
                        <div className="info-grid grid grid-cols-2 gap-12 mb-10">
                            <div className="section">
                                <div className="section-title flex items-center gap-2 text-blue-900 dark:text-blue-400 text-sm font-bold uppercase tracking-wider border-b border-gray-200 dark:border-neutral-800 pb-2 mb-4">
                                    Datos del Cliente
                                </div>
                                <div className="space-y-3 text-sm text-gray-600 dark:text-gray-400">
                                    <div>
                                        <label className="text-gray-400 text-xs font-semibold uppercase block mb-1">Cliente</label>
                                        <span className="font-semibold text-gray-900 dark:text-gray-100 text-base">{cliente?.nombre_completo || 'No disponible'}</span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-gray-400 text-xs font-semibold uppercase block mb-1">Documento</label>
                                            <span className="text-gray-800 dark:text-gray-200">{cliente?.tipo_documento || 'DNI'}: {cliente?.numero_documento || '-'}</span>
                                        </div>
                                        {cliente?.telefono && (
                                            <div>
                                                <label className="text-gray-400 text-xs font-semibold uppercase block mb-1">Teléfono</label>
                                                <span className="text-gray-800 dark:text-gray-200">{cliente.telefono}</span>
                                            </div>
                                        )}
                                    </div>
                                    {cliente?.direccion && (
                                        <div>
                                            <label className="text-gray-400 text-xs font-semibold uppercase block mb-1">Dirección</label>
                                            <span className="text-gray-800 dark:text-gray-200">{cliente.direccion}</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="section">
                                <div className="section-title flex items-center gap-2 text-blue-900 dark:text-blue-400 text-sm font-bold uppercase tracking-wider border-b border-gray-200 dark:border-neutral-800 pb-2 mb-4">
                                    Datos del Vehículo
                                </div>
                                <div className="space-y-3 text-sm text-gray-600 dark:text-gray-400">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-gray-400 text-xs font-semibold uppercase block mb-1">Placa</label>
                                            <span className="font-mono font-bold text-gray-900 dark:text-gray-100 bg-gray-100 dark:bg-neutral-800 px-2 py-1 rounded">{vehiculo?.placa || '-'}</span>
                                        </div>
                                        <div>
                                            <label className="text-gray-400 text-xs font-semibold uppercase block mb-1">Año</label>
                                            <span className="text-gray-800 dark:text-gray-200">{vehiculo?.anio || '-'}</span>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-gray-400 text-xs font-semibold uppercase block mb-1">Vehículo</label>
                                        <span className="text-gray-800 dark:text-gray-200 font-medium">{vehiculo?.marca} {vehiculo?.modelo}</span>
                                    </div>
                                    {vehiculo?.color && (
                                        <div>
                                            <label className="text-gray-400 text-xs font-semibold uppercase block mb-1">Color</label>
                                            <span className="text-gray-800 dark:text-gray-200 capitalize">{vehiculo.color}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Services Table */}
                        {servicios.length > 0 && (
                            <div className="section mb-8">
                                <div className="section-title flex items-center gap-2 text-blue-900 dark:text-blue-400 text-sm font-bold uppercase tracking-wider border-b border-gray-200 dark:border-neutral-800 pb-2 mb-4">
                                    Orden de Servicio
                                </div>
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="bg-gray-50 dark:bg-neutral-800 text-gray-500 dark:text-gray-400 font-semibold uppercase text-xs tracking-wider">
                                            <th className="text-left p-3 rounded-l-lg">Descripción</th>
                                            <th className="text-right p-3 w-32 rounded-r-lg">Importe</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-neutral-800">
                                        {servicios.map((item, index) => (
                                            <tr key={index}>
                                                <td className="p-3 text-gray-800 dark:text-gray-200 font-medium">
                                                    {item.servicios?.nombre || 'Servicio'}
                                                </td>
                                                <td className="p-3 text-right text-gray-900 dark:text-gray-100 font-medium">
                                                    S/. {item.subtotal?.toFixed(2)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* Spare Parts Table */}
                        {repuestos.length > 0 && (
                            <div className="section mb-8">
                                <div className="section-title flex items-center gap-2 text-blue-900 dark:text-blue-400 text-sm font-bold uppercase tracking-wider border-b border-gray-200 dark:border-neutral-800 pb-2 mb-4">
                                    Repuestos y Materiales
                                </div>
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="bg-gray-50 dark:bg-neutral-800 text-gray-500 dark:text-gray-400 font-semibold uppercase text-xs tracking-wider">
                                            <th className="text-left p-3 rounded-l-lg">Descripción</th>
                                            <th className="text-center p-3 w-24">Cant.</th>
                                            <th className="text-right p-3 w-32">P. Unit.</th>
                                            <th className="text-right p-3 w-32 rounded-r-lg">Subtotal</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-neutral-800">
                                        {repuestos.map((item, index) => (
                                            <tr key={index}>
                                                <td className="p-3 text-gray-800 dark:text-gray-200">
                                                    <div className="font-medium">{item.repuestos?.nombre || 'Repuesto'}</div>
                                                    {item.repuestos?.codigo_parte && (
                                                        <div className="text-xs text-gray-400 font-mono mt-0.5">{item.repuestos.codigo_parte}</div>
                                                    )}
                                                </td>
                                                <td className="p-3 text-center text-gray-600 dark:text-gray-400">{item.cantidad}</td>
                                                <td className="p-3 text-right text-gray-600 dark:text-gray-400">S/. {item.precio_unitario?.toFixed(2)}</td>
                                                <td className="p-3 text-right text-gray-900 dark:text-gray-100 font-medium">S/. {item.subtotal?.toFixed(2)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* Totals */}
                        <div className="flex justify-end mt-4">
                            <div className="w-72 bg-gray-50 dark:bg-neutral-800 p-6 rounded-xl border border-gray-100 dark:border-neutral-700">
                                <div className="flex justify-between py-2 text-gray-600 dark:text-gray-400 text-sm">
                                    <span>Subtotal</span>
                                    <span>S/. {factura.subtotal?.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between py-2 text-gray-600 dark:text-gray-400 text-sm border-b border-gray-200 dark:border-neutral-700 mb-2">
                                    <span>IGV (18%)</span>
                                    <span>S/. {factura.igv?.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between items-center pt-2">
                                    <span className="font-bold text-gray-800 dark:text-gray-100 text-lg">Total</span>
                                    <span className="font-bold text-blue-700 dark:text-blue-400 text-xl">S/. {factura.total?.toFixed(2)}</span>
                                </div>
                            </div>
                        </div>

                        {/* Payment Info & Footer */}
                        <div className="mt-12 pt-8 border-t border-gray-100 dark:border-neutral-800">
                            {factura.metodo_pago && (
                                <div className="flex justify-center mb-6">
                                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-gray-300 text-xs font-medium uppercase tracking-wide">
                                        <CreditCard className="h-3 w-3" />
                                        MÉTODO DE PAGO: {factura.metodo_pago}
                                    </div>
                                </div>
                            )}
                            <div className="text-center text-gray-400 dark:text-gray-500 text-xs space-y-1">
                                <p>Gracias por su preferencia</p>
                                <p>Este documento es un comprobante de pago válido.</p>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="py-20 text-center text-gray-500">
                        <FileText className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                        <p>No se pudo cargar la factura</p>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
};

export default InvoiceDetailModal;
