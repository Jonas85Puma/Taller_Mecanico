-- ============================================================
-- SETUP DOCUMENTS MODULE (Database + Storage)
-- ============================================================

-- 1. Create Metadata Table
CREATE TABLE IF NOT EXISTS public.documentos (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    organizacion_id UUID REFERENCES public.organizaciones(id),
    nombre TEXT NOT NULL,
    tipo TEXT NOT NULL, -- 'pdf', 'imagen', 'excel', 'word', 'otro'
    tamanio TEXT NOT NULL,
    url TEXT NOT NULL,
    categoria TEXT DEFAULT 'General',
    user_id UUID REFERENCES public.perfiles(id) -- Who uploaded it
);

-- 2. Enable RLS on Table
ALTER TABLE public.documentos ENABLE ROW LEVEL SECURITY;

-- 3. Create RLS Policies for Table
-- Allow all authenticated users to view documents of their organization
CREATE POLICY "Ver documentos de mi organizacion" ON public.documentos
    FOR SELECT
    USING (
        organizacion_id IN (
            SELECT organizacion_id FROM public.perfiles WHERE id = auth.uid()
        )
        OR 
        EXISTS (
            SELECT 1 FROM public.perfiles WHERE id = auth.uid() AND rol = 'super_admin'
        )
    );

CREATE POLICY "Subir documentos" ON public.documentos
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Eliminar documentos" ON public.documentos
    FOR DELETE
    USING (
        organizacion_id IN (
            SELECT organizacion_id FROM public.perfiles WHERE id = auth.uid()
        )
    );

-- 4. SETUP STORAGE BUCKET (Attempt via SQL)
-- Note: If this fails, you may need to create the bucket 'documentos-taller' manually in the Supabase Dashboard.

INSERT INTO storage.buckets (id, name, public)
VALUES ('documentos-taller', 'documentos-taller', true)
ON CONFLICT (id) DO NOTHING;

-- 5. STORAGE RLS (Crucial for uploads to work)
-- Allow authenticated users to upload to the bucket
CREATE POLICY "Permitir subida a autenticados"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'documentos-taller');

-- Allow viewing to everyone (since bucket is public) or restricted
CREATE POLICY "Permitir ver archivos"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'documentos-taller');

-- Allow delete
CREATE POLICY "Permitir eliminar propios"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'documentos-taller');
