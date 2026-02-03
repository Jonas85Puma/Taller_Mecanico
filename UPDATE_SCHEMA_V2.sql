-- =============================================================================
-- SCRIPT DE ACTUALIZACIÓN (DELTA V2) - TALLER MECÁNICO SaaS
-- Ejecuta este script en Supabase si ya creaste la base de datos anterior.
-- =============================================================================

BEGIN;

-- 1. MEJORAS EN TABLAS EXISTENTES
-- Añadir logo a organizaciones
ALTER TABLE public.organizaciones ADD COLUMN IF NOT EXISTS logo_url TEXT;

-- Añadir caché de RENIEC
CREATE TABLE IF NOT EXISTS public.reniec_cache (
    dni TEXT PRIMARY KEY,
    nombre_completo TEXT NOT NULL,
    apellido_paterno TEXT,
    apellido_materno TEXT,
    nombres TEXT,
    fecha_consulta TIMESTAMPTZ DEFAULT now()
);

-- 2. DESACOPLAMIENTO VEHÍCULO-CLIENTE
-- Crear tabla intermedia para relación histórica
CREATE TABLE IF NOT EXISTS public.vehiculo_clientes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organizacion_id UUID REFERENCES public.organizaciones(id) NOT NULL,
    vehiculo_id UUID REFERENCES public.vehiculos(id) ON DELETE CASCADE NOT NULL,
    cliente_id UUID REFERENCES public.clientes(id) ON DELETE CASCADE NOT NULL,
    relacion TEXT DEFAULT 'propietario',
    es_actual BOOLEAN DEFAULT true,
    fecha_inicio TIMESTAMPTZ DEFAULT now(),
    fecha_fin TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(organizacion_id, vehiculo_id, cliente_id)
);

-- Migrar datos existentes de vehiculos a vehiculo_clientes antes de borrar la columna
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vehiculos' AND column_name='cliente_id') THEN
        INSERT INTO public.vehiculo_clientes (organizacion_id, vehiculo_id, cliente_id)
        SELECT organizacion_id, id, cliente_id FROM public.vehiculos
        ON CONFLICT DO NOTHING;
        
        ALTER TABLE public.vehiculos DROP COLUMN cliente_id;
    END IF;
END $$;

-- 3. PROVEEDORES Y MEJORAS EN REPUESTOS
CREATE TABLE IF NOT EXISTS public.proveedores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organizacion_id UUID REFERENCES public.organizaciones(id) NOT NULL,
    razon_social TEXT NOT NULL,
    ruc TEXT NOT NULL,
    contacto_nombre TEXT,
    telefono TEXT,
    email TEXT,
    direccion TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(organizacion_id, ruc)
);

ALTER TABLE public.repuestos ADD COLUMN IF NOT EXISTS proveedor_id UUID REFERENCES public.proveedores(id);
ALTER TABLE public.repuestos ADD COLUMN IF NOT EXISTS marca TEXT;

-- 4. COTIZACIONES Y MEJORAS EN OT
CREATE TABLE IF NOT EXISTS public.cotizaciones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    numero_cotizacion SERIAL,
    organizacion_id UUID REFERENCES public.organizaciones(id) NOT NULL,
    vehiculo_id UUID REFERENCES public.vehiculos(id) NOT NULL,
    cliente_id UUID REFERENCES public.clientes(id) NOT NULL,
    vendedor_id UUID REFERENCES public.perfiles(id),
    total_estimado DECIMAL(12,2) DEFAULT 0,
    validez_dias INTEGER DEFAULT 15,
    estado TEXT DEFAULT 'borrador',
    notas TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.ordenes_trabajo ADD COLUMN IF NOT EXISTS numero_orden SERIAL;
ALTER TABLE public.ordenes_trabajo ADD COLUMN IF NOT EXISTS cotizacion_id UUID REFERENCES public.cotizaciones(id);

-- 5. CORRECCIÓN DE SEGURIDAD (EVITAR RECURSIÓN INFINITA RLS)
-- Eliminar políticas antiguas para recrearlas limpiamente
DROP POLICY IF EXISTS org_isolation_policy ON public.organizaciones;
DROP POLICY IF EXISTS perfiles_isolation_policy ON public.perfiles;
DROP POLICY IF EXISTS client_isolation_policy ON public.clientes;
DROP POLICY IF EXISTS vehiculo_isolation_policy ON public.vehiculos;
DROP POLICY IF EXISTS ot_isolation_policy ON public.ordenes_trabajo;

-- Función de seguridad rompe-bucles
CREATE OR REPLACE FUNCTION public.get_my_org_id()
RETURNS UUID AS $$
BEGIN
  RETURN (SELECT organizacion_id FROM public.perfiles WHERE id = auth.uid() LIMIT 1);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Re-aplicar políticas usando la función segura
CREATE POLICY org_isolation_policy ON public.organizaciones FOR SELECT USING (id = public.get_my_org_id());
CREATE POLICY perfiles_isolation_policy ON public.perfiles FOR ALL USING (id = auth.uid() OR organizacion_id = public.get_my_org_id());
CREATE POLICY client_isolation_policy ON public.clientes FOR ALL USING (organizacion_id = public.get_my_org_id());
CREATE POLICY vehiculo_isolation_policy ON public.vehiculos FOR ALL USING (organizacion_id = public.get_my_org_id());
CREATE POLICY ot_isolation_policy ON public.ordenes_trabajo FOR ALL USING (organizacion_id = public.get_my_org_id());

-- Activar RLS en tablas nuevas
ALTER TABLE public.vehiculo_clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proveedores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cotizaciones ENABLE ROW LEVEL SECURITY;

CREATE POLICY vehiculo_clientes_isolation_policy ON public.vehiculo_clientes FOR ALL USING (organizacion_id = public.get_my_org_id());
CREATE POLICY proveedores_isolation_policy ON public.proveedores FOR ALL USING (organizacion_id = public.get_my_org_id());
CREATE POLICY cotizaciones_isolation_policy ON public.cotizaciones FOR ALL USING (organizacion_id = public.get_my_org_id());

COMMIT;