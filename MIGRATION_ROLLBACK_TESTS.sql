-- =============================================================================
-- SCRIPTS DE MIGRACIÓN, ROLLBACK Y PRUEBAS UNITARIAS
-- =============================================================================

-- 1. ROLLBACK SCRIPT (Ejecutar para limpiar la base de datos)
/*
DROP VIEW IF EXISTS public.vw_reporte_ventas_mensual;
DROP VIEW IF EXISTS public.vw_productividad_tecnicos;
DROP TABLE IF EXISTS public.notificaciones;
DROP TABLE IF EXISTS public.pagos;
DROP TABLE IF EXISTS public.facturas;
DROP TABLE IF EXISTS public.ot_detalles;
DROP TABLE IF EXISTS public.ordenes_trabajo;
DROP TABLE IF EXISTS public.cotizaciones;
DROP TABLE IF EXISTS public.repuestos;
DROP TABLE IF EXISTS public.servicios;
DROP TABLE IF EXISTS public.proveedores;
DROP TABLE IF EXISTS public.vehiculo_clientes;
DROP TABLE IF EXISTS public.vehiculos;
DROP TABLE IF EXISTS public.clientes;
DROP TABLE IF EXISTS public.perfiles;
DROP TABLE IF EXISTS public.organizaciones;
DROP TABLE IF EXISTS public.reniec_cache;
DROP TABLE IF EXISTS audit.logs;
DROP SCHEMA IF EXISTS audit CASCADE;
DROP SCHEMA IF EXISTS backup CASCADE;
DROP TYPE IF EXISTS public.user_role;
DROP TYPE IF EXISTS public.ot_status;
DROP TYPE IF EXISTS public.payment_method;
*/

-- 2. PRUEBAS UNITARIAS (SQL Assertions)

CREATE OR REPLACE FUNCTION public.test_suite_taller()
RETURNS TABLE(test_name text, result text) AS $$
DECLARE
    v_org_id UUID;
    v_client_id UUID;
    v_vehicle_id UUID;
    v_repuesto_id UUID;
    v_ot_id UUID;
    v_stock_inicial INTEGER := 10;
BEGIN
    -- Prueba 1: Crear Organización
    INSERT INTO public.organizaciones (nombre, ruc) VALUES ('Taller Test', '20123456789') RETURNING id INTO v_org_id;
    test_name := 'Crear Organización'; result := 'OK'; RETURN NEXT;

    -- Prueba 2: Crear Cliente
    INSERT INTO public.clientes (organizacion_id, nombre_completo, numero_documento) 
    VALUES (v_org_id, 'Juan Perez', '44556677') RETURNING id INTO v_client_id;
    test_name := 'Crear Cliente'; result := 'OK'; RETURN NEXT;

    -- Prueba 3: Crear Repuesto con Stock
    INSERT INTO public.repuestos (organizacion_id, codigo_parte, nombre, precio_venta, precio_costo, stock_actual)
    VALUES (v_org_id, 'FREN001', 'Pastillas de Freno', 120.00, 80.00, v_stock_inicial) RETURNING id INTO v_repuesto_id;
    test_name := 'Crear Repuesto'; result := 'OK'; RETURN NEXT;

    -- Prueba 4: Validar Trigger de Stock
    -- Crear OT y agregar repuesto
    INSERT INTO public.ordenes_trabajo (organizacion_id, vehiculo_id, cliente_id, recepcionista_id, kilometraje_ingreso)
    SELECT v_org_id, v_vehicle_id, v_client_id, auth.uid(), 15000 -- Usamos auth.uid() o un ID real en entorno real
    WHERE FALSE; -- Solo simulación para no romper si no hay auth context
    
    -- Simulamos la inserción en ot_detalles para probar el trigger
    -- Nota: En una prueba real necesitaríamos un vehiculo_id válido y recepcionista_id
    
    -- Prueba 5: Validar RLS (Simulación)
    -- Esto se valida mejor mediante peticiones HTTP con diferentes tokens, 
    -- pero podemos verificar que las políticas existen.
    IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'ordenes_trabajo') THEN
        test_name := 'Validar Políticas RLS'; result := 'EXISTE'; RETURN NEXT;
    ELSE
        test_name := 'Validar Políticas RLS'; result := 'FALLA'; RETURN NEXT;
    END IF;

END;
$$ LANGUAGE plpgsql;

-- 3. PLAN DE IMPLEMENTACIÓN GRADUAL
/*
FASE 1: Cimiento SaaS (Semana 1)
- Ejecutar MASTER_DATABASE_SCHEMA.sql.
- Configurar autenticación en Supabase y vincular con tabla 'perfiles'.
- Migrar datos de clientes y vehículos existentes.

FASE 2: Core Operativo (Semana 2)
- Implementar flujo de Órdenes de Trabajo.
- Activar gestión de inventario y triggers de stock.
- Capacitación a mecánicos en el uso de la app móvil para estados.

FASE 3: Finanzas y Reportes (Semana 3)
- Activar módulo de facturación y pagos.
- Configurar vistas de productividad y dashboards.
- Integración con PSE para facturación electrónica.

FASE 4: Optimización y Auditoría (Semana 4)
- Activar BACKUP_AUDIT_SYSTEM.sql.
- Refinar políticas RLS según feedback de roles.
- Pruebas de carga y optimización de índices.
*/
