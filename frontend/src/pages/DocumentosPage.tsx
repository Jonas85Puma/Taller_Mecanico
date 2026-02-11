import { useState, useEffect, useCallback, useRef } from 'react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    FileText,
    Search,
    Upload,
    Download,
    Folder,
    File,
    Image,
    FileSpreadsheet,
    FilePlus,
    Trash2,
    Eye,
    Loader2
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { documentosService, type Documento } from '@/services/documentosService';
import { UploadDocumentModal } from '@/components/modals/UploadDocumentModal';
import { useToast } from '@/components/ui/use-toast';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const categorias = ['Todos', 'General', 'Manuales', 'Procedimientos', 'Precios', 'Diagramas', 'Contratos'];

export const DocumentosPage = () => {
    const { toast } = useToast();
    const [searchTerm, setSearchTerm] = useState('');
    const [categoriaActiva, setCategoriaActiva] = useState('Todos');
    const [documentos, setDocumentos] = useState<Documento[]>([]);
    const [loading, setLoading] = useState(true);
    const [uploadModalOpen, setUploadModalOpen] = useState(false);
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    const [docToDelete, setDocToDelete] = useState<Documento | null>(null);
    const [deleting, setDeleting] = useState(false);
    const hasLoadedRef = useRef(false);

    const loadDocumentos = useCallback(async () => {
        setLoading(true);
        try {
            const data = await documentosService.getAll();
            setDocumentos(data);
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message || 'Error al cargar documentos',
                variant: 'destructive'
            });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        if (!hasLoadedRef.current) {
            hasLoadedRef.current = true;
            loadDocumentos();
        }
    }, [loadDocumentos]);

    const getIconByType = (tipo: string) => {
        switch (tipo) {
            case 'pdf': return <FileText className="h-8 w-8 text-red-500" />;
            case 'imagen': return <Image className="h-8 w-8 text-blue-500" />;
            case 'excel': return <FileSpreadsheet className="h-8 w-8 text-green-500" />;
            case 'word': return <File className="h-8 w-8 text-blue-600" />;
            default: return <File className="h-8 w-8 text-gray-500" />;
        }
    };

    const handleDelete = async () => {
        if (!docToDelete) return;

        setDeleting(true);
        try {
            await documentosService.delete(docToDelete.id, docToDelete.url);
            toast({
                title: 'Éxito',
                description: 'Documento eliminado correctamente'
            });
            loadDocumentos();
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message || 'Error al eliminar documento',
                variant: 'destructive'
            });
        } finally {
            setDeleting(false);
            setDeleteConfirmOpen(false);
            setDocToDelete(null);
        }
    };

    const handleView = (doc: Documento) => {
        window.open(doc.url, '_blank');
    };

    const handleDownload = (doc: Documento) => {
        const link = document.createElement('a');
        link.href = doc.url;
        link.download = doc.nombre;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const filteredDocs = documentos.filter(doc => {
        const matchesSearch = doc.nombre.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategoria = categoriaActiva === 'Todos' || doc.categoria === categoriaActiva;
        return matchesSearch && matchesCategoria;
    });

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('es-PE', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    return (
        <DashboardLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                            <Folder className="h-8 w-8 text-amber-600" />
                            Documentos
                        </h1>
                        <p className="text-gray-600 dark:text-gray-300 mt-1">
                            Archivos y manuales del taller
                        </p>
                    </div>
                    <Button
                        className="bg-amber-600 hover:bg-amber-700"
                        onClick={() => setUploadModalOpen(true)}
                    >
                        <Upload className="h-4 w-4 mr-2" />
                        Subir Documento
                    </Button>
                </div>

                {/* Filters */}
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex flex-col sm:flex-row gap-4">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                    placeholder="Buscar documentos..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pl-10"
                                />
                            </div>
                            <div className="flex gap-2 flex-wrap">
                                {categorias.map(cat => (
                                    <Button
                                        key={cat}
                                        variant={categoriaActiva === cat ? "default" : "outline"}
                                        size="sm"
                                        onClick={() => setCategoriaActiva(cat)}
                                        className={categoriaActiva === cat ? "bg-amber-600 hover:bg-amber-700" : ""}
                                    >
                                        {cat}
                                    </Button>
                                ))}
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Card>
                        <CardContent className="pt-6 text-center">
                            <p className="text-2xl font-bold text-amber-600">{documentos.length}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Total Documentos</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6 text-center">
                            <p className="text-2xl font-bold text-red-600">{documentos.filter(d => d.tipo === 'pdf').length}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">PDFs</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6 text-center">
                            <p className="text-2xl font-bold text-blue-600">{documentos.filter(d => d.tipo === 'imagen').length}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Imágenes</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6 text-center">
                            <p className="text-2xl font-bold text-green-600">{documentos.filter(d => d.tipo === 'excel').length}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Excel</p>
                        </CardContent>
                    </Card>
                </div>

                {/* Documents Grid */}
                {loading ? (
                    <Card>
                        <CardContent className="pt-10 pb-10 text-center">
                            <Loader2 className="h-8 w-8 text-amber-600 mx-auto mb-3 animate-spin" />
                            <p className="text-gray-500">Cargando documentos...</p>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredDocs.length === 0 ? (
                            <Card className="col-span-full">
                                <CardContent className="pt-10 pb-10 text-center">
                                    <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                                    <p className="font-medium text-gray-500">
                                        {searchTerm || categoriaActiva !== 'Todos'
                                            ? 'No se encontraron documentos'
                                            : 'No hay documentos. ¡Sube el primero!'}
                                    </p>
                                </CardContent>
                            </Card>
                        ) : (
                            filteredDocs.map(doc => (
                                <Card key={doc.id} className="hover:shadow-lg transition-shadow group">
                                    <CardContent className="pt-6">
                                        <div className="flex items-start gap-4">
                                            <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg group-hover:bg-amber-50 dark:group-hover:bg-amber-900/20 transition-colors">
                                                {getIconByType(doc.tipo)}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="font-medium truncate dark:text-white" title={doc.nombre}>
                                                    {doc.nombre}
                                                </p>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <Badge variant="secondary" className="text-xs">
                                                        {doc.categoria}
                                                    </Badge>
                                                    <span className="text-xs text-gray-400">{doc.tamanio}</span>
                                                </div>
                                                <p className="text-xs text-gray-400 mt-2">{formatDate(doc.created_at)}</p>
                                            </div>
                                        </div>
                                        <div className="flex justify-end gap-2 mt-4 pt-4 border-t dark:border-gray-700">
                                            <Button variant="ghost" size="sm" onClick={() => handleView(doc)}>
                                                <Eye className="h-4 w-4" />
                                            </Button>
                                            <Button variant="ghost" size="sm" onClick={() => handleDownload(doc)}>
                                                <Download className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="text-red-500 hover:text-red-700"
                                                onClick={() => {
                                                    setDocToDelete(doc);
                                                    setDeleteConfirmOpen(true);
                                                }}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))
                        )}
                    </div>
                )}

                {/* Empty Upload Area */}
                <Card
                    className="border-dashed border-2 hover:border-amber-400 transition-colors cursor-pointer"
                    onClick={() => setUploadModalOpen(true)}
                >
                    <CardContent className="pt-10 pb-10 text-center">
                        <FilePlus className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                        <p className="font-medium text-gray-500 dark:text-gray-400">Arrastra archivos aquí o haz clic para subir</p>
                        <p className="text-sm text-gray-400 mt-1">PDF, Imágenes, Excel, Word hasta 10MB</p>
                    </CardContent>
                </Card>
            </div>

            {/* Upload Modal */}
            <UploadDocumentModal
                isOpen={uploadModalOpen}
                onClose={() => setUploadModalOpen(false)}
                onUploadComplete={loadDocumentos}
            />

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>¿Eliminar documento?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta acción no se puede deshacer. El documento "{docToDelete?.nombre}" será eliminado permanentemente.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            disabled={deleting}
                            className="bg-red-600 hover:bg-red-700"
                        >
                            {deleting ? (
                                <>
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    Eliminando...
                                </>
                            ) : (
                                'Eliminar'
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </DashboardLayout>
    );
};
