import { useState, useRef } from 'react'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Upload, Loader2, File, X } from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import { documentosService } from '@/services/documentosService'
import { useAuth } from '@/hooks/useAuth'

interface UploadDocumentModalProps {
    isOpen: boolean
    onClose: () => void
    onUploadComplete: () => void
}

const CATEGORIAS = ['General', 'Manuales', 'Procedimientos', 'Precios', 'Diagramas', 'Contratos']

export function UploadDocumentModal({ isOpen, onClose, onUploadComplete }: UploadDocumentModalProps) {
    const { user, perfil } = useAuth()
    const { toast } = useToast()
    const fileInputRef = useRef<HTMLInputElement>(null)

    const [selectedFile, setSelectedFile] = useState<File | null>(null)
    const [nombre, setNombre] = useState('')
    const [categoria, setCategoria] = useState('General')
    const [uploading, setUploading] = useState(false)

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            // Check file size (10MB max)
            if (file.size > 10 * 1024 * 1024) {
                toast({
                    title: 'Error',
                    description: 'El archivo no puede superar 10MB',
                    variant: 'destructive'
                })
                return
            }
            setSelectedFile(file)
            // Auto-fill nombre with file name (without extension)
            if (!nombre) {
                setNombre(file.name.replace(/\.[^/.]+$/, ''))
            }
        }
    }

    const handleUpload = async () => {
        if (!selectedFile || !user || !perfil?.organizacion_id) {
            toast({
                title: 'Error',
                description: 'Selecciona un archivo para subir',
                variant: 'destructive'
            })
            return
        }

        setUploading(true)
        try {
            await documentosService.upload({
                file: selectedFile,
                nombre: nombre || selectedFile.name,
                categoria,
                organizacion_id: perfil.organizacion_id,
                user_id: user.id
            })

            toast({
                title: 'Éxito',
                description: 'Documento subido correctamente',
            })

            // Reset form
            setSelectedFile(null)
            setNombre('')
            setCategoria('General')
            if (fileInputRef.current) {
                fileInputRef.current.value = ''
            }

            onUploadComplete()
            onClose()
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message || 'Error al subir el documento',
                variant: 'destructive'
            })
        } finally {
            setUploading(false)
        }
    }

    const handleClose = () => {
        if (!uploading) {
            setSelectedFile(null)
            setNombre('')
            setCategoria('General')
            if (fileInputRef.current) {
                fileInputRef.current.value = ''
            }
            onClose()
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Upload className="h-5 w-5 text-amber-600" />
                        Subir Documento
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    {/* File Upload Zone */}
                    <div
                        onClick={() => fileInputRef.current?.click()}
                        className={`
              border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
              ${selectedFile
                                ? 'border-amber-400 bg-amber-50 dark:bg-amber-900/20'
                                : 'border-gray-300 hover:border-amber-400 hover:bg-amber-50/50 dark:hover:bg-amber-900/10'
                            }
            `}
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            className="hidden"
                            onChange={handleFileSelect}
                            accept=".pdf,.jpg,.jpeg,.png,.gif,.webp,.xls,.xlsx,.csv,.doc,.docx"
                        />

                        {selectedFile ? (
                            <div className="flex items-center justify-center gap-3">
                                <File className="h-8 w-8 text-amber-600" />
                                <div className="text-left">
                                    <p className="font-medium text-sm truncate max-w-[200px]">{selectedFile.name}</p>
                                    <p className="text-xs text-gray-500">
                                        {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                                    </p>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        setSelectedFile(null)
                                        if (fileInputRef.current) {
                                            fileInputRef.current.value = ''
                                        }
                                    }}
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            </div>
                        ) : (
                            <>
                                <Upload className="h-10 w-10 text-gray-400 mx-auto mb-2" />
                                <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
                                    Haz clic o arrastra un archivo
                                </p>
                                <p className="text-xs text-gray-400 mt-1">
                                    PDF, Imágenes, Excel, Word (máx 10MB)
                                </p>
                            </>
                        )}
                    </div>

                    {/* Nombre */}
                    <div className="space-y-2">
                        <Label htmlFor="nombre">Nombre del Documento</Label>
                        <Input
                            id="nombre"
                            value={nombre}
                            onChange={(e) => setNombre(e.target.value)}
                            placeholder="Nombre descriptivo"
                        />
                    </div>

                    {/* Categoría */}
                    <div className="space-y-2">
                        <Label>Categoría</Label>
                        <Select value={categoria} onValueChange={setCategoria}>
                            <SelectTrigger>
                                <SelectValue placeholder="Seleccionar categoría" />
                            </SelectTrigger>
                            <SelectContent>
                                {CATEGORIAS.map((cat) => (
                                    <SelectItem key={cat} value={cat}>
                                        {cat}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <DialogFooter className="gap-2">
                    <Button variant="outline" onClick={handleClose} disabled={uploading}>
                        Cancelar
                    </Button>
                    <Button
                        onClick={handleUpload}
                        disabled={!selectedFile || uploading}
                        className="bg-amber-600 hover:bg-amber-700"
                    >
                        {uploading ? (
                            <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                Subiendo...
                            </>
                        ) : (
                            <>
                                <Upload className="h-4 w-4 mr-2" />
                                Subir Documento
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
