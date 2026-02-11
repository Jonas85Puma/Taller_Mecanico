import { supabase } from '@/lib/supabase'

export interface Documento {
    id: string
    created_at: string
    organizacion_id: string | null
    nombre: string
    tipo: string
    tamanio: string
    url: string
    categoria: string
    user_id: string | null
}

export interface UploadDocumentoParams {
    file: File
    nombre: string
    categoria: string
    organizacion_id: string
    user_id: string
}

class DocumentosService {
    /**
     * Get all documents for the current user's organization
     */
    async getAll(): Promise<Documento[]> {
        const { data, error } = await supabase
            .from('documentos' as any)
            .select('*')
            .order('created_at', { ascending: false })

        if (error) throw error
        return (data as unknown as Documento[]) || []
    }

    /**
     * Get documents by category
     */
    async getByCategoria(categoria: string): Promise<Documento[]> {
        const { data, error } = await supabase
            .from('documentos' as any)
            .select('*')
            .eq('categoria', categoria)
            .order('created_at', { ascending: false })

        if (error) throw error
        return (data as unknown as Documento[]) || []
    }

    /**
     * Upload a document to Supabase Storage and save metadata
     */
    async upload(params: UploadDocumentoParams): Promise<Documento> {
        const { file, nombre, categoria, organizacion_id, user_id } = params

        // Generate unique file path
        const fileExt = file.name.split('.').pop()
        const fileName = `${Date.now()}_${Math.random().toString(36).substring(2)}.${fileExt}`
        const filePath = `${organizacion_id}/${fileName}`

        // Upload to storage
        const { error: uploadError } = await supabase.storage
            .from('documentos-taller')
            .upload(filePath, file)

        if (uploadError) throw uploadError

        // Get public URL
        const { data: urlData } = supabase.storage
            .from('documentos-taller')
            .getPublicUrl(filePath)

        // Determine file type
        const tipo = this.getFileType(fileExt || '')

        // Format file size
        const tamanio = this.formatFileSize(file.size)

        // Save metadata to database
        const { data, error } = await supabase
            .from('documentos' as any)
            .insert({
                nombre: nombre || file.name,
                tipo,
                tamanio,
                url: urlData.publicUrl,
                categoria,
                organizacion_id,
                user_id
            })
            .select()
            .single()

        if (error) throw error
        return data as unknown as Documento
    }

    /**
     * Delete a document
     */
    async delete(id: string, url: string): Promise<void> {
        // Extract file path from URL
        const urlParts = url.split('documentos-taller/')
        const filePath = urlParts[1]

        if (filePath) {
            // Delete from storage
            await supabase.storage
                .from('documentos-taller')
                .remove([filePath])
        }

        // Delete metadata
        const { error } = await supabase
            .from('documentos' as any)
            .delete()
            .eq('id', id)

        if (error) throw error
    }

    /**
     * Determine file type from extension
     */
    private getFileType(ext: string): string {
        const extLower = ext.toLowerCase()
        if (extLower === 'pdf') return 'pdf'
        if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(extLower)) return 'imagen'
        if (['xls', 'xlsx', 'csv'].includes(extLower)) return 'excel'
        if (['doc', 'docx'].includes(extLower)) return 'word'
        return 'otro'
    }

    /**
     * Format file size to human readable
     */
    private formatFileSize(bytes: number): string {
        if (bytes < 1024) return `${bytes} B`
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    }
}

export const documentosService = new DocumentosService()
