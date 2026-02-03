-- =============================================================================
-- MASTER DATABASE SCHEMA: TALLER MECÁNICO SaaS (Supabase Optimized)
-- Version: 2.0
-- Description: Auditoría completa, multi-tenant, RLS, Auditoría y Reportes.
-- =============================================================================

-- 1. EXTENSIONES Y SCHEMAS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE SCHEMA IF NOT EXISTS audit;
CREATE SCHEMA IF NOT EXISTS backup;

-- 2. ENUMS (Tipos de datos personalizados)
DO $$ BEGIN
    CREATE TYPE public.user_role AS ENUM ('super_admin', 'admin', 'recepcionista', 'mecanico', 'almacenero');
    CREATE TYPE public.ot_status AS ENUM ('pendiente', 'diagnostico', 'presupuestado', 'aprobado', 'en_progreso', 'control_calidad', 'listo', 'entregado', 'cancelado');
    CREATE TYPE public.payment_method AS ENUM ('efectivo', 'tarjeta_debito', 'tarjeta_credito', 'transferencia', 'yape_plin');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 3. TABLAS MAESTRAS (Infraestructura SaaS)

-- Organizaciones / Talleres (Multi-tenant)
CREATE TABLE IF NOT EXISTS public.organizaciones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nombre TEXT NOT NULL,
    ruc TEXT UNIQUE NOT NULL,
    direccion TEXT,
    telefono TEXT,
    email TEXT,
    logo_url TEXT,
    configuracion JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Caché de RENIEC (Optimización de costos y velocidad)
CREATE TABLE IF NOT EXISTS public.reniec_cache (
    dni TEXT PRIMARY KEY,
    nombre_completo TEXT NOT NULL,
    apellido_paterno TEXT,
    apellido_materno TEXT,
    nombres TEXT,
    fecha_consulta TIMESTAMPTZ DEFAULT now()
);

-- Perfiles de Usuario (Extensión de Auth.Users)
CREATE TABLE IF NOT EXISTS public.perfiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    organizacion_id UUID REFERENCES public.organizaciones(id),
    rol public.user_role NOT NULL DEFAULT 'mecanico',
    nombre_completo TEXT NOT NULL,
    dni TEXT,
    telefono TEXT,
    activo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. ENTIDADES DE NEGOCIO

-- Clientes
CREATE TABLE IF NOT EXISTS public.clientes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organizacion_id UUID REFERENCES public.organizaciones(id) NOT NULL,
    nombre_completo TEXT NOT NULL,
    tipo_documento TEXT DEFAULT 'DNI',
    numero_documento TEXT NOT NULL,
    direccion TEXT,
    email TEXT,
    telefono TEXT,
    notas TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(organizacion_id, numero_documento)
);

-- Vehículos (Datos técnicos del vehículo)
CREATE TABLE IF NOT EXISTS public.vehiculos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organizacion_id UUID REFERENCES public.organizaciones(id) NOT NULL,
    placa TEXT NOT NULL,
    marca TEXT NOT NULL,
    modelo TEXT NOT NULL,
    anio INTEGER,
    vin TEXT,
    color TEXT,
    kilometraje_actual INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(organizacion_id, placa)
);

-- Relación Vehículo-Cliente (Muchos a Muchos para soportar cambio de dueños)
CREATE TABLE IF NOT EXISTS public.vehiculo_clientes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organizacion_id UUID REFERENCES public.organizaciones(id) NOT NULL,
    vehiculo_id UUID REFERENCES public.vehiculos(id) ON DELETE CASCADE NOT NULL,
    cliente_id UUID REFERENCES public.clientes(id) ON DELETE CASCADE NOT NULL,
    relacion TEXT DEFAULT 'propietario', -- 'propietario', 'conductor', 'contacto'
    es_actual BOOLEAN DEFAULT true,
    fecha_inicio TIMESTAMPTZ DEFAULT now(),
    fecha_fin TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(organizacion_id, vehiculo_id, cliente_id)
);

-- Proveedores (Para gestión de inventario)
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

-- Catálogo de Servicios
CREATE TABLE IF NOT EXISTS public.servicios (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organizacion_id UUID REFERENCES public.organizaciones(id) NOT NULL,
    nombre TEXT NOT NULL,
    descripcion TEXT,
    precio_estandar DECIMAL(12,2) NOT NULL,
    tiempo_estimado_minutos INTEGER DEFAULT 60,
    activo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Inventario de Repuestos
CREATE TABLE IF NOT EXISTS public.repuestos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organizacion_id UUID REFERENCES public.organizaciones(id) NOT NULL,
    proveedor_id UUID REFERENCES public.proveedores(id),
    codigo_parte TEXT NOT NULL,
    nombre TEXT NOT NULL,
    marca TEXT,
    descripcion TEXT,
    precio_venta DECIMAL(12,2) NOT NULL,
    precio_costo DECIMAL(12,2) NOT NULL,
    stock_actual INTEGER DEFAULT 0,
    stock_minimo INTEGER DEFAULT 5,
    ubicacion TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(organizacion_id, codigo_parte)
);

-- Cotizaciones (Presupuestos previos a la OT)
CREATE TABLE IF NOT EXISTS public.cotizaciones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    numero_cotizacion SERIAL,
    organizacion_id UUID REFERENCES public.organizaciones(id) NOT NULL,
    vehiculo_id UUID REFERENCES public.vehiculos(id) NOT NULL,
    cliente_id UUID REFERENCES public.clientes(id) NOT NULL,
    vendedor_id UUID REFERENCES public.perfiles(id),
    total_estimado DECIMAL(12,2) DEFAULT 0,
    validez_dias INTEGER DEFAULT 15,
    estado TEXT DEFAULT 'borrador', -- 'borrador', 'enviada', 'aprobada', 'convertida_a_ot', 'vencida'
    notas TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Órdenes de Trabajo (OT)
CREATE TABLE IF NOT EXISTS public.ordenes_trabajo (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    numero_orden SERIAL, -- Autoincrementable global (se puede personalizar por org)
    organizacion_id UUID REFERENCES public.organizaciones(id) NOT NULL,
    vehiculo_id UUID REFERENCES public.vehiculos(id) NOT NULL,
    cliente_id UUID REFERENCES public.clientes(id) NOT NULL,
    cotizacion_id UUID REFERENCES public.cotizaciones(id), -- Enlace opcional a cotización
    mecanico_asignado_id UUID REFERENCES public.perfiles(id),
    recepcionista_id UUID REFERENCES public.perfiles(id) NOT NULL,
    estado public.ot_status DEFAULT 'pendiente',
    diagnostico_cliente TEXT,
    diagnostico_tecnico TEXT,
    kilometraje_ingreso INTEGER NOT NULL,
    nivel_combustible TEXT, -- 'E', '1/4', '1/2', '3/4', 'F'
    total_estimado DECIMAL(12,2) DEFAULT 0,
    fecha_prometida TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Detalle de OT (Servicios y Repuestos aplicados)
CREATE TABLE IF NOT EXISTS public.ot_detalles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ot_id UUID REFERENCES public.ordenes_trabajo(id) ON DELETE CASCADE,
    tipo TEXT CHECK (tipo IN ('servicio', 'repuesto')),
    servicio_id UUID REFERENCES public.servicios(id),
    repuesto_id UUID REFERENCES public.repuestos(id),
    cantidad DECIMAL(10,2) DEFAULT 1,
    precio_unitario DECIMAL(12,2) NOT NULL,
    subtotal DECIMAL(12,2) GENERATED ALWAYS AS (cantidad * precio_unitario) STORED,
    mecanico_id UUID REFERENCES public.perfiles(id), -- Técnico específico que realizó esta tarea
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Facturación
CREATE TABLE IF NOT EXISTS public.facturas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organizacion_id UUID REFERENCES public.organizaciones(id) NOT NULL,
    ot_id UUID REFERENCES public.ordenes_trabajo(id),
    cliente_id UUID REFERENCES public.clientes(id) NOT NULL,
    serie TEXT NOT NULL, -- Ej: F001
    correlativo INTEGER NOT NULL,
    fecha_emision TIMESTAMPTZ DEFAULT now(),
    subtotal DECIMAL(12,2) NOT NULL,
    igv DECIMAL(12,2) NOT NULL, -- Impuesto General a las Ventas (18% en Perú)
    total DECIMAL(12,2) NOT NULL,
    estado_pago TEXT DEFAULT 'pendiente', -- 'pendiente', 'pagado', 'anulado'
    external_id TEXT, -- ID del PSE/OSE para facturación electrónica
    UNIQUE(organizacion_id, serie, correlativo)
);

-- Pagos
CREATE TABLE IF NOT EXISTS public.pagos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    factura_id UUID REFERENCES public.facturas(id) ON DELETE CASCADE,
    monto DECIMAL(12,2) NOT NULL,
    metodo_pago public.payment_method NOT NULL,
    referencia_transaccion TEXT,
    fecha_pago TIMESTAMPTZ DEFAULT now()
);

-- Auditoría (Log de Cambios)
CREATE TABLE IF NOT EXISTS audit.logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tabla TEXT NOT NULL,
    operacion TEXT NOT NULL, -- 'INSERT', 'UPDATE', 'DELETE'
    usuario_id UUID,
    datos_anteriores JSONB,
    datos_nuevos JSONB,
    fecha TIMESTAMPTZ DEFAULT now()
);

-- 5. FUNCIONES Y TRIGGERS

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para organizaciones y órdenes de trabajo
CREATE TRIGGER tr_organizaciones_updated_at BEFORE UPDATE ON public.organizaciones FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER tr_ot_updated_at BEFORE UPDATE ON public.ordenes_trabajo FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Función de Auditoría Genérica
CREATE OR REPLACE FUNCTION audit.if_modified_func() RETURNS TRIGGER AS $body$
DECLARE
    v_old_data jsonb;
    v_new_data jsonb;
BEGIN
    IF (TG_OP = 'UPDATE') THEN
        v_old_data := to_jsonb(OLD);
        v_new_data := to_jsonb(NEW);
        INSERT INTO audit.logs (tabla, operacion, usuario_id, datos_anteriores, datos_nuevos)
        VALUES (TG_TABLE_NAME, TG_OP, auth.uid(), v_old_data, v_new_data);
        RETURN NEW;
    ELSIF (TG_OP = 'DELETE') THEN
        v_old_data := to_jsonb(OLD);
        INSERT INTO audit.logs (tabla, operacion, usuario_id, datos_anteriores)
        VALUES (TG_TABLE_NAME, TG_OP, auth.uid(), v_old_data);
        RETURN OLD;
    ELSIF (TG_OP = 'INSERT') THEN
        v_new_data := to_jsonb(NEW);
        INSERT INTO audit.logs (tabla, operacion, usuario_id, datos_nuevos)
        VALUES (TG_TABLE_NAME, TG_OP, auth.uid(), v_new_data);
        RETURN NEW;
    END IF;
    RETURN NULL;
END;
$body$ LANGUAGE plpgsql SECURITY DEFINER;

-- Aplicar auditoría a tablas críticas
CREATE TRIGGER audit_ot_trigger AFTER INSERT OR UPDATE OR DELETE ON public.ordenes_trabajo FOR EACH ROW EXECUTE FUNCTION audit.if_modified_func();
CREATE TRIGGER audit_inventario_trigger AFTER INSERT OR UPDATE OR DELETE ON public.repuestos FOR EACH ROW EXECUTE FUNCTION audit.if_modified_func();

-- Función para Actualizar Stock al agregar repuestos a una OT
CREATE OR REPLACE FUNCTION public.fn_update_stock_on_ot()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.tipo = 'repuesto' AND NEW.repuesto_id IS NOT NULL THEN
        UPDATE public.repuestos
        SET stock_actual = stock_actual - NEW.cantidad
        WHERE id = NEW.repuesto_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_update_stock_on_ot AFTER INSERT ON public.ot_detalles
FOR EACH ROW EXECUTE FUNCTION public.fn_update_stock_on_ot();

-- Función para crear perfil automáticamente al registrarse en Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $body$
BEGIN
  INSERT INTO public.perfiles (id, organizacion_id, nombre_completo, dni, telefono, rol, activo)
  VALUES (
    NEW.id,
    (NEW.raw_user_meta_data->>'organizacion_id')::UUID,
    COALESCE(
      (NEW.raw_user_meta_data->>'nombre') || ' ' || (NEW.raw_user_meta_data->>'apellido'),
      NEW.raw_user_meta_data->>'nombre_completo',
      NEW.email
    ),
    NEW.raw_user_meta_data->>'dni',
    NEW.raw_user_meta_data->>'telefono',
    COALESCE((NEW.raw_user_meta_data->>'rol')::public.user_role, 'mecanico'),
    true
  );
  RETURN NEW;
END;
$body$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger para auth.users (Debe ejecutarse como superusuario en Supabase)
-- DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
-- CREATE TRIGGER on_auth_user_created
--   AFTER INSERT ON auth.users
--   FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 6. SEGURIDAD (RLS - Row Level Security)

ALTER TABLE public.organizaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perfiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehiculos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehiculo_clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proveedores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.servicios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.repuestos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cotizaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ordenes_trabajo ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ot_detalles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.facturas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pagos ENABLE ROW LEVEL SECURITY;

-- Funciones auxiliares para RLS (Evitan recursión infinita)
CREATE OR REPLACE FUNCTION public.get_my_org_id()
RETURNS UUID AS $$
BEGIN
  RETURN (SELECT organizacion_id FROM public.perfiles WHERE id = auth.uid() LIMIT 1);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Política para Perfiles (Permitir ver su propio perfil y otros de su org)
CREATE POLICY perfiles_isolation_policy ON public.perfiles
    FOR ALL USING (
        id = auth.uid() 
        OR 
        organizacion_id = public.get_my_org_id()
    );

-- Política para Organizaciones
CREATE POLICY org_isolation_policy ON public.organizaciones
    FOR SELECT USING (id = public.get_my_org_id());

-- Política para Clientes
CREATE POLICY client_isolation_policy ON public.clientes
    FOR ALL USING (organizacion_id = public.get_my_org_id());

-- Política para Vehículos
CREATE POLICY vehiculo_isolation_policy ON public.vehiculos
    FOR ALL USING (organizacion_id = public.get_my_org_id());

-- Política para Relación Vehículo-Cliente
CREATE POLICY vehiculo_clientes_isolation_policy ON public.vehiculo_clientes
    FOR ALL USING (organizacion_id = public.get_my_org_id());

-- Política para Proveedores
CREATE POLICY proveedores_isolation_policy ON public.proveedores
    FOR ALL USING (organizacion_id = public.get_my_org_id());

-- Política para Servicios
CREATE POLICY servicios_isolation_policy ON public.servicios
    FOR ALL USING (organizacion_id = public.get_my_org_id());

-- Política para Repuestos
CREATE POLICY repuestos_isolation_policy ON public.repuestos
    FOR ALL USING (organizacion_id = public.get_my_org_id());

-- Política para Cotizaciones
CREATE POLICY cotizaciones_isolation_policy ON public.cotizaciones
    FOR ALL USING (organizacion_id = public.get_my_org_id());

-- Política para Órdenes de Trabajo
CREATE POLICY ot_isolation_policy ON public.ordenes_trabajo
    FOR ALL USING (organizacion_id = public.get_my_org_id());

-- Política para Detalles de OT
CREATE POLICY ot_detalles_isolation_policy ON public.ot_detalles
    FOR ALL USING (
        ot_id IN (SELECT id FROM public.ordenes_trabajo)
    );

-- Política para Facturas
CREATE POLICY facturas_isolation_policy ON public.facturas
    FOR ALL USING (organizacion_id = public.get_my_org_id());

-- Política para Pagos
CREATE POLICY pagos_isolation_policy ON public.pagos
    FOR ALL USING (
        factura_id IN (SELECT id FROM public.facturas)
    );

-- 7. VISTAS PARA REPORTES

-- Vista: Productividad de Técnicos
CREATE OR REPLACE VIEW public.vw_productividad_tecnicos AS
SELECT 
    p.nombre_completo as tecnico,
    o.organizacion_id,
    COUNT(o.id) as total_ots,
    SUM(d.subtotal) FILTER (WHERE d.tipo = 'servicio') as total_mano_obra,
    AVG(EXTRACT(EPOCH FROM (o.updated_at - o.created_at))/3600)::DECIMAL(10,2) as tiempo_promedio_horas
FROM public.perfiles p
JOIN public.ordenes_trabajo o ON p.id = o.mecanico_asignado_id
LEFT JOIN public.ot_detalles d ON o.id = d.ot_id
WHERE o.estado = 'entregado'
GROUP BY p.id, p.nombre_completo, o.organizacion_id;

-- Vista: Reporte Mensual de Ventas (Para Dashboard)
-- Se usa VIEW en lugar de MATERIALIZED VIEW para asegurar que el aislamiento RLS 
-- de la tabla 'facturas' se aplique automáticamente y evitar errores en la interfaz de Supabase.
CREATE OR REPLACE VIEW public.vw_reporte_ventas_mensual AS
SELECT 
    organizacion_id,
    DATE_TRUNC('month', fecha_emision) as mes,
    SUM(total) as ventas_totales,
    COUNT(id) as cantidad_facturas
FROM public.facturas
WHERE estado_pago = 'pagado'
GROUP BY organizacion_id, mes;

-- 8. ÍNDICES DE OPTIMIZACIÓN
CREATE INDEX IF NOT EXISTS idx_clientes_documento ON public.clientes(numero_documento);
CREATE INDEX IF NOT EXISTS idx_vehiculos_placa ON public.vehiculos(placa);
CREATE INDEX IF NOT EXISTS idx_ot_estado ON public.ordenes_trabajo(estado);
CREATE INDEX IF NOT EXISTS idx_facturas_correlativo ON public.facturas(correlativo);
CREATE INDEX IF NOT EXISTS idx_repuestos_stock ON public.repuestos(stock_actual);
