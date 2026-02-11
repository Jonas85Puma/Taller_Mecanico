-- =============================================================================
-- MASTER DATABASE SCHEMA: TALLER MECÁNICO SaaS (Supabase Optimized)
-- Version: 3.0 (Consolidado Final - 2026-02-11)
-- Description: Multi-tenant, RLS, Auditoría, Backup, Notificaciones,
--              SuperAdmin Access, Stock Inteligente y RPCs Transaccionales.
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

-- =============================================================================
-- 3. TABLAS MAESTRAS (Infraestructura SaaS)
-- =============================================================================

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
    metadata JSONB DEFAULT '{}',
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
-- IMPORTANTE: Solo usuarios del sistema (admin, mecánico, recepcionista, almacenero)
-- Los clientes del taller NO se registran aquí, van en tabla 'clientes'
CREATE TABLE IF NOT EXISTS public.perfiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    organizacion_id UUID REFERENCES public.organizaciones(id),
    rol public.user_role NOT NULL DEFAULT 'mecanico',
    nombre_completo TEXT NOT NULL,
    dni TEXT,
    telefono TEXT,
    email TEXT,
    activo BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- =============================================================================
-- 4. ENTIDADES DE NEGOCIO
-- =============================================================================

-- Clientes (Entidades de negocio del taller)
-- IMPORTANTE: Los clientes NO son usuarios del sistema, solo datos de contacto
CREATE TABLE IF NOT EXISTS public.clientes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organizacion_id UUID REFERENCES public.organizaciones(id) NOT NULL,
    nombre_completo TEXT NOT NULL,
    tipo_documento TEXT DEFAULT 'DNI',
    numero_documento TEXT NOT NULL,
    direccion TEXT,
    email TEXT,
    telefono TEXT,
    metadata JSONB DEFAULT '{}',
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
    relacion TEXT DEFAULT 'propietario',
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
    stock_actual INTEGER DEFAULT 0 CHECK (stock_actual >= 0),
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
    estado TEXT DEFAULT 'borrador',
    notas TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Órdenes de Trabajo (OT)
CREATE TABLE IF NOT EXISTS public.ordenes_trabajo (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    numero_orden SERIAL,
    organizacion_id UUID REFERENCES public.organizaciones(id) NOT NULL,
    vehiculo_id UUID REFERENCES public.vehiculos(id) NOT NULL,
    cliente_id UUID REFERENCES public.clientes(id) NOT NULL,
    cotizacion_id UUID REFERENCES public.cotizaciones(id),
    mecanico_asignado_id UUID REFERENCES public.perfiles(id),
    recepcionista_id UUID REFERENCES public.perfiles(id) NOT NULL,
    estado public.ot_status DEFAULT 'pendiente',
    diagnostico_cliente TEXT,
    diagnostico_tecnico TEXT,
    recomendaciones TEXT,
    kilometraje_ingreso INTEGER NOT NULL,
    nivel_combustible TEXT,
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
    mecanico_id UUID REFERENCES public.perfiles(id),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Facturación
CREATE TABLE IF NOT EXISTS public.facturas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organizacion_id UUID REFERENCES public.organizaciones(id) NOT NULL,
    ot_id UUID REFERENCES public.ordenes_trabajo(id),
    cliente_id UUID REFERENCES public.clientes(id) NOT NULL,
    serie TEXT NOT NULL,
    correlativo INTEGER NOT NULL,
    fecha_emision TIMESTAMPTZ DEFAULT now(),
    subtotal DECIMAL(12,2) NOT NULL,
    igv DECIMAL(12,2) NOT NULL,
    total DECIMAL(12,2) NOT NULL,
    estado_pago TEXT DEFAULT 'pendiente',
    external_id TEXT,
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

-- Notificaciones del Sistema
CREATE TABLE IF NOT EXISTS public.notificaciones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organizacion_id UUID REFERENCES public.organizaciones(id),
    usuario_id UUID REFERENCES public.perfiles(id),
    tipo TEXT,
    mensaje TEXT NOT NULL,
    leido BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Auditoría (Log de Cambios)
CREATE TABLE IF NOT EXISTS audit.logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tabla TEXT NOT NULL,
    operacion TEXT NOT NULL,
    usuario_id UUID,
    datos_anteriores JSONB,
    datos_nuevos JSONB,
    fecha TIMESTAMPTZ DEFAULT now()
);

-- =============================================================================
-- 5. FUNCIONES Y TRIGGERS
-- =============================================================================

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers de updated_at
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

-- Gestión Inteligente de Stock (Descontar solo al ENTREGAR)
CREATE OR REPLACE FUNCTION public.fn_descontar_stock_al_completar()
RETURNS TRIGGER AS $$
DECLARE
    detalle RECORD;
BEGIN
    IF NEW.estado = 'entregado' AND OLD.estado != 'entregado' THEN
        FOR detalle IN
            SELECT * FROM public.ot_detalles
            WHERE ot_id = NEW.id AND tipo = 'repuesto' AND repuesto_id IS NOT NULL
        LOOP
            UPDATE public.repuestos
            SET stock_actual = stock_actual - detalle.cantidad
            WHERE id = detalle.repuesto_id;
        END LOOP;
    END IF;

    -- Si se revierte de 'entregado', devolver stock
    IF OLD.estado = 'entregado' AND NEW.estado != 'entregado' THEN
        FOR detalle IN
            SELECT * FROM public.ot_detalles
            WHERE ot_id = NEW.id AND tipo = 'repuesto' AND repuesto_id IS NOT NULL
        LOOP
            UPDATE public.repuestos
            SET stock_actual = stock_actual + detalle.cantidad
            WHERE id = detalle.repuesto_id;
        END LOOP;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_gestionar_stock_final AFTER UPDATE ON public.ordenes_trabajo
FOR EACH ROW EXECUTE FUNCTION public.fn_descontar_stock_al_completar();

-- Notificación automática de cambio de estado en OT
CREATE OR REPLACE FUNCTION public.fn_notify_ot_status_change()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.estado IS DISTINCT FROM NEW.estado THEN
        INSERT INTO public.notificaciones (organizacion_id, usuario_id, tipo, mensaje)
        VALUES (
            NEW.organizacion_id,
            COALESCE(NEW.mecanico_asignado_id, NEW.recepcionista_id),
            'push',
            format('Orden #%s cambió al estado: %s', NEW.numero_orden, NEW.estado)
        );
    END IF;
    RETURN NEW;
EXCEPTION
    WHEN foreign_key_violation THEN
        RAISE NOTICE 'Notificación omitida: usuario no encontrado en perfiles';
        RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_notify_ot_status AFTER UPDATE ON public.ordenes_trabajo
FOR EACH ROW EXECUTE FUNCTION public.fn_notify_ot_status_change();

-- Función para crear perfil automáticamente al registrarse en Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $body$
BEGIN
  INSERT INTO public.perfiles (id, organizacion_id, nombre_completo, dni, telefono, email, rol, activo)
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
    NEW.email,
    COALESCE((NEW.raw_user_meta_data->>'rol')::public.user_role, 'mecanico'),
    true
  );
  RETURN NEW;
END;
$body$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger para auth.users (Ejecutar como superusuario en Supabase)
-- DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
-- CREATE TRIGGER on_auth_user_created
--   AFTER INSERT ON auth.users
--   FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =============================================================================
-- 6. SEGURIDAD (RLS - Row Level Security)
-- =============================================================================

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
ALTER TABLE public.notificaciones ENABLE ROW LEVEL SECURITY;

-- Funciones auxiliares para RLS (Evitan recursión infinita)
CREATE OR REPLACE FUNCTION public.get_my_org_id()
RETURNS UUID AS $$
BEGIN
  RETURN (SELECT organizacion_id FROM public.perfiles WHERE id = auth.uid() LIMIT 1);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.fn_is_super_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.perfiles
        WHERE id = auth.uid() AND rol = 'super_admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ---- PERFILES ----
-- Lectura abierta para autenticados (evita recursión RLS)
CREATE POLICY "perfiles_select" ON public.perfiles
    FOR SELECT TO authenticated USING (true);
-- Modificación: solo tu propio perfil o SuperAdmin
CREATE POLICY "perfiles_modify" ON public.perfiles
    FOR ALL TO authenticated
    USING (id = auth.uid() OR public.fn_is_super_admin())
    WITH CHECK (id = auth.uid() OR public.fn_is_super_admin());

-- ---- ORGANIZACIONES ----
-- Lectura: mi org o SuperAdmin
CREATE POLICY "org_select" ON public.organizaciones
    FOR SELECT TO authenticated
    USING (
        id = public.get_my_org_id()
        OR public.fn_is_super_admin()
    );
-- Modificación: solo SuperAdmin
CREATE POLICY "org_modify" ON public.organizaciones
    FOR ALL TO authenticated
    USING (public.fn_is_super_admin());

-- ---- TABLAS DE NEGOCIO (Aislamiento por Organización) ----
CREATE POLICY client_isolation_policy ON public.clientes
    FOR ALL USING (organizacion_id = public.get_my_org_id());

CREATE POLICY vehiculo_isolation_policy ON public.vehiculos
    FOR ALL USING (organizacion_id = public.get_my_org_id());

CREATE POLICY vehiculo_clientes_isolation_policy ON public.vehiculo_clientes
    FOR ALL USING (organizacion_id = public.get_my_org_id());

CREATE POLICY proveedores_isolation_policy ON public.proveedores
    FOR ALL USING (organizacion_id = public.get_my_org_id());

CREATE POLICY servicios_isolation_policy ON public.servicios
    FOR ALL USING (organizacion_id = public.get_my_org_id());

CREATE POLICY repuestos_isolation_policy ON public.repuestos
    FOR ALL USING (organizacion_id = public.get_my_org_id());

CREATE POLICY cotizaciones_isolation_policy ON public.cotizaciones
    FOR ALL USING (organizacion_id = public.get_my_org_id());

CREATE POLICY ot_isolation_policy ON public.ordenes_trabajo
    FOR ALL USING (organizacion_id = public.get_my_org_id());

CREATE POLICY ot_detalles_isolation_policy ON public.ot_detalles
    FOR ALL USING (
        ot_id IN (SELECT id FROM public.ordenes_trabajo)
    );

CREATE POLICY facturas_isolation_policy ON public.facturas
    FOR ALL USING (organizacion_id = public.get_my_org_id());

CREATE POLICY pagos_isolation_policy ON public.pagos
    FOR ALL USING (
        factura_id IN (SELECT id FROM public.facturas)
    );

CREATE POLICY notificaciones_isolation_policy ON public.notificaciones
    FOR ALL USING (
        usuario_id = auth.uid()
        OR organizacion_id = public.get_my_org_id()
    );

-- =============================================================================
-- 7. VISTAS PARA REPORTES
-- =============================================================================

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

-- Vista: Reporte Mensual de Ventas (RLS se aplica automáticamente)
CREATE OR REPLACE VIEW public.vw_reporte_ventas_mensual AS
SELECT
    organizacion_id,
    DATE_TRUNC('month', fecha_emision) as mes,
    SUM(total) as ventas_totales,
    COUNT(id) as cantidad_facturas
FROM public.facturas
WHERE estado_pago = 'pagado'
GROUP BY organizacion_id, mes;

-- =============================================================================
-- 8. ÍNDICES DE OPTIMIZACIÓN
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_clientes_documento ON public.clientes(numero_documento);
CREATE INDEX IF NOT EXISTS idx_vehiculos_placa ON public.vehiculos(placa);
CREATE INDEX IF NOT EXISTS idx_ot_estado ON public.ordenes_trabajo(estado);
CREATE INDEX IF NOT EXISTS idx_facturas_correlativo ON public.facturas(correlativo);
CREATE INDEX IF NOT EXISTS idx_repuestos_stock ON public.repuestos(stock_actual);
CREATE INDEX IF NOT EXISTS idx_notificaciones_usuario ON public.notificaciones(usuario_id, leido);

-- =============================================================================
-- 9. SISTEMA DE RESPALDO (Backup)
-- =============================================================================

CREATE OR REPLACE FUNCTION backup.create_table_snapshot(p_table_name text)
RETURNS void AS $$
BEGIN
    EXECUTE format('CREATE TABLE IF NOT EXISTS backup.%I_%s AS SELECT * FROM public.%I',
                   p_table_name, to_char(now(), 'YYYYMMDD_HH24MISS'), p_table_name);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION backup.run_daily_backup()
RETURNS void AS $$
BEGIN
    PERFORM backup.create_table_snapshot('organizaciones');
    PERFORM backup.create_table_snapshot('clientes');
    PERFORM backup.create_table_snapshot('vehiculos');
    PERFORM backup.create_table_snapshot('vehiculo_clientes');
    PERFORM backup.create_table_snapshot('proveedores');
    PERFORM backup.create_table_snapshot('ordenes_trabajo');
    PERFORM backup.create_table_snapshot('repuestos');
    PERFORM backup.create_table_snapshot('cotizaciones');
    PERFORM backup.create_table_snapshot('facturas');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION backup.purge_old_backups()
RETURNS void AS $$
DECLARE
    v_table_record record;
BEGIN
    FOR v_table_record IN
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'backup'
        AND table_name ~ '.*_[0-9]{8}_[0-9]{6}$'
    LOOP
        IF (to_date(substring(v_table_record.table_name from '.*_([0-9]{8})_[0-9]{6}$'), 'YYYYMMDD') < (now() - interval '30 days')::date) THEN
            EXECUTE format('DROP TABLE backup.%I', v_table_record.table_name);
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- 10. TRANSACTION FUNCTIONS (RPC) - ATOMIC OPERATIONS
-- =============================================================================

-- 10.1 Función para Actualizar Diagnóstico y Items de forma atómica
CREATE OR REPLACE FUNCTION public.fn_actualizar_diagnostico(
    p_orden_id UUID,
    p_diagnostico TEXT,
    p_recomendaciones TEXT,
    p_total_estimado DECIMAL,
    p_fecha_prometida TIMESTAMPTZ,
    p_kilometraje_ingreso INTEGER,
    p_estado public.ot_status,
    p_items JSONB,
    p_cliente_update JSONB DEFAULT NULL,
    p_vehiculo_update JSONB DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
    item JSONB;
    v_estado_actual public.ot_status;
BEGIN
    SELECT estado INTO v_estado_actual FROM public.ordenes_trabajo WHERE id = p_orden_id;

    IF v_estado_actual IN ('entregado', 'cancelado') THEN
         RAISE EXCEPTION 'CONCURRENCY_ERROR: No se puede editar una orden finalizada.';
    END IF;

    IF p_cliente_update IS NOT NULL THEN
        UPDATE public.clientes
        SET
            telefono = COALESCE((p_cliente_update->>'telefono'), telefono),
            email = COALESCE((p_cliente_update->>'email'), email),
            direccion = COALESCE((p_cliente_update->>'direccion'), direccion)
        WHERE id = (SELECT cliente_id FROM public.ordenes_trabajo WHERE id = p_orden_id);
    END IF;

    IF p_vehiculo_update IS NOT NULL THEN
        UPDATE public.vehiculos
        SET
            placa = COALESCE((p_vehiculo_update->>'placa'), placa),
            marca = COALESCE((p_vehiculo_update->>'marca'), marca),
            modelo = COALESCE((p_vehiculo_update->>'modelo'), modelo),
            color = COALESCE((p_vehiculo_update->>'color'), color),
            anio = COALESCE((p_vehiculo_update->>'anio')::INTEGER, anio),
            vin = COALESCE((p_vehiculo_update->>'vin'), vin)
        WHERE id = (SELECT vehiculo_id FROM public.ordenes_trabajo WHERE id = p_orden_id);
    END IF;

    UPDATE public.ordenes_trabajo
    SET
        diagnostico_tecnico = p_diagnostico,
        diagnostico_cliente = COALESCE(p_recomendaciones, diagnostico_cliente),
        total_estimado = p_total_estimado,
        fecha_prometida = p_fecha_prometida,
        kilometraje_ingreso = COALESCE(p_kilometraje_ingreso, kilometraje_ingreso),
        estado = p_estado,
        updated_at = now()
    WHERE id = p_orden_id;

    DELETE FROM public.ot_detalles WHERE ot_id = p_orden_id;

    IF jsonb_array_length(p_items) > 0 THEN
        FOR item IN SELECT * FROM jsonb_array_elements(p_items)
        LOOP
            INSERT INTO public.ot_detalles (
                ot_id, tipo, servicio_id, repuesto_id, cantidad, precio_unitario
            ) VALUES (
                p_orden_id,
                item->>'tipo',
                (item->>'servicio_id')::UUID,
                (item->>'repuesto_id')::UUID,
                COALESCE((item->>'cantidad')::DECIMAL, 1),
                (item->>'precio_unitario')::DECIMAL
            );
        END LOOP;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 10.2 Función para Crear Orden Completa (Cliente + Vehículo + Orden)
CREATE OR REPLACE FUNCTION public.fn_crear_orden_completa(
    p_organizacion_id UUID,
    p_recepcionista_id UUID,
    p_diagnostico_cliente TEXT,
    p_placa TEXT,
    p_datos_reniec JSONB
)
RETURNS UUID AS $$
DECLARE
    v_cliente_id UUID;
    v_vehiculo_id UUID;
    v_orden_id UUID;
BEGIN
    INSERT INTO public.clientes (
        organizacion_id, numero_documento, nombre_completo, direccion, tipo_documento
    ) VALUES (
        p_organizacion_id,
        p_datos_reniec->>'dni',
        p_datos_reniec->>'nombre_completo',
        p_datos_reniec->>'direccion',
        'DNI'
    ) ON CONFLICT (organizacion_id, numero_documento) DO NOTHING;

    SELECT id INTO v_cliente_id FROM public.clientes
    WHERE numero_documento = (p_datos_reniec->>'dni') AND organizacion_id = p_organizacion_id;

    INSERT INTO public.vehiculos (
        organizacion_id, placa, marca, modelo, color, anio
    ) VALUES (
        p_organizacion_id, p_placa, 'POR DEFINIR', 'POR DEFINIR', 'POR DEFINIR',
        EXTRACT(YEAR FROM now())::INTEGER
    ) ON CONFLICT (organizacion_id, placa) DO NOTHING;

    SELECT id INTO v_vehiculo_id FROM public.vehiculos
    WHERE placa = p_placa AND organizacion_id = p_organizacion_id;

    INSERT INTO public.vehiculo_clientes (organizacion_id, vehiculo_id, cliente_id, relacion, es_actual)
    VALUES (p_organizacion_id, v_vehiculo_id, v_cliente_id, 'propietario', true)
    ON CONFLICT (organizacion_id, vehiculo_id, cliente_id) DO NOTHING;

    INSERT INTO public.ordenes_trabajo (
        organizacion_id, cliente_id, vehiculo_id, recepcionista_id,
        estado, diagnostico_cliente, kilometraje_ingreso
    ) VALUES (
        p_organizacion_id, v_cliente_id, v_vehiculo_id, p_recepcionista_id,
        'pendiente', p_diagnostico_cliente, 0
    ) RETURNING id INTO v_orden_id;

    RETURN v_orden_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 10.3 Función para Completar Orden, Generar Factura y Pago Atómicamente
CREATE OR REPLACE FUNCTION public.fn_completar_orden_pago(
    p_orden_id UUID,
    p_cliente_update JSONB DEFAULT NULL,
    p_vehiculo_update JSONB DEFAULT NULL,
    p_orden_update JSONB DEFAULT NULL,
    p_facturacion JSONB DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_organizacion_id UUID;
    v_cliente_id UUID;
    v_vehiculo_id UUID;
    v_numero_orden INT;
    v_estado_actual public.ot_status;
    v_factura_id UUID;
    v_nuevo_correlativo INT;
    v_serie TEXT := 'B001';
    v_result JSONB;
BEGIN
    SELECT organizacion_id, cliente_id, vehiculo_id, numero_orden, estado
    INTO v_organizacion_id, v_cliente_id, v_vehiculo_id, v_numero_orden, v_estado_actual
    FROM public.ordenes_trabajo
    WHERE id = p_orden_id
    FOR UPDATE;

    IF v_organizacion_id IS NULL THEN
        RAISE EXCEPTION 'Orden no encontrada';
    END IF;

    IF v_estado_actual = 'entregado' THEN
        RAISE EXCEPTION 'CONCURRENCY_ERROR: Esta orden ya fue entregada por otro usuario.';
    END IF;

    IF p_cliente_update IS NOT NULL THEN
        UPDATE public.clientes
        SET
            telefono = COALESCE((p_cliente_update->>'telefono'), telefono),
            email = COALESCE((p_cliente_update->>'email'), email),
            direccion = COALESCE((p_cliente_update->>'direccion'), direccion)
        WHERE id = v_cliente_id;
    END IF;

    IF p_vehiculo_update IS NOT NULL THEN
        UPDATE public.vehiculos
        SET
            marca = COALESCE((p_vehiculo_update->>'marca'), marca),
            modelo = COALESCE((p_vehiculo_update->>'modelo'), modelo),
            color = COALESCE((p_vehiculo_update->>'color'), color),
            anio = COALESCE((p_vehiculo_update->>'anio')::INTEGER, anio),
            vin = COALESCE((p_vehiculo_update->>'vin'), vin)
        WHERE id = v_vehiculo_id;
    END IF;

    UPDATE public.ordenes_trabajo
    SET
        estado = 'entregado',
        diagnostico_tecnico = COALESCE((p_orden_update->>'diagnostico'), diagnostico_tecnico),
        total_estimado = COALESCE((p_orden_update->>'total_estimado')::DECIMAL, total_estimado),
        fecha_prometida = COALESCE((p_orden_update->>'fecha_prometida')::TIMESTAMPTZ, fecha_prometida),
        mecanico_asignado_id = COALESCE((p_orden_update->>'mecanico_id')::UUID, mecanico_asignado_id),
        updated_at = now()
    WHERE id = p_orden_id;

    IF (p_facturacion->>'generar_factura')::BOOLEAN THEN
        PERFORM pg_advisory_xact_lock(hashtext(v_organizacion_id::text || v_serie));

        SELECT COALESCE(MAX(correlativo), 0) + 1 INTO v_nuevo_correlativo
        FROM public.facturas
        WHERE organizacion_id = v_organizacion_id AND serie = v_serie;

        INSERT INTO public.facturas (
            organizacion_id, ot_id, cliente_id, serie, correlativo,
            subtotal, igv, total, estado_pago
        ) VALUES (
            v_organizacion_id, p_orden_id, v_cliente_id, v_serie, v_nuevo_correlativo,
            (p_facturacion->>'costo_total')::DECIMAL / 1.18,
            (p_facturacion->>'costo_total')::DECIMAL - ((p_facturacion->>'costo_total')::DECIMAL / 1.18),
            (p_facturacion->>'costo_total')::DECIMAL,
            'pagado'
        ) RETURNING id INTO v_factura_id;

        INSERT INTO public.pagos (
            factura_id, monto, metodo_pago, referencia_transaccion
        ) VALUES (
            v_factura_id,
            (p_facturacion->>'costo_total')::DECIMAL,
            (p_facturacion->>'metodo_pago')::public.payment_method,
            'Orden #' || v_numero_orden
        );
    END IF;

    v_result := jsonb_build_object(
        'success', true,
        'orden_id', p_orden_id,
        'factura_id', v_factura_id
    );

    RETURN v_result;

EXCEPTION WHEN OTHERS THEN
    RAISE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
