-- =============================================================================
-- SCRIPT DE POBLADO Y LÓGICA DE STOCK (TALLER MECÁNICO)
-- Autor: Antigravity
-- Descripción: 
-- 1. Inserta datos de prueba realistas (Proveedores, Servicios, Repuestos).
-- 2. Implementa lógica de descuento de stock solo al COMPLETAR orden.
-- =============================================================================

-- 1. LIMPIEZA PREVIA (Opcional, comentar si se quiere mantener data)
-- TRUNCATE TABLE public.ot_detalles CASCADE;
-- TRUNCATE TABLE public.repuestos CASCADE;
-- TRUNCATE TABLE public.servicios CASCADE;
-- TRUNCATE TABLE public.proveedores CASCADE;

-- 2. INSERTAR ORGANIZACIÓN (Si no existe, usar la primera encontrada para los inserts)
DO $$
DECLARE
    org_id UUID;
BEGIN
    SELECT id INTO org_id FROM public.organizaciones LIMIT 1;
    
    -- Si no hay organización, crear una dummy
    IF org_id IS NULL THEN
        INSERT INTO public.organizaciones (nombre, ruc) VALUES ('Taller Demo', '20123456789') RETURNING id INTO org_id;
    END IF;

    -- 3. INSERTAR PROVEEDORES
    INSERT INTO public.proveedores (organizacion_id, razon_social, ruc, contacto_nombre, telefono, email, direccion)
    VALUES 
        (org_id, 'Importaciones Bosch S.A.C.', '20555555551', 'Carlos Distribuidor', '999888777', 'ventas@boschpe.com', 'Av. La Marina 123'),
        (org_id, 'Repuestos Toyota Perú', '20100000001', 'Ana Toyota', '987654321', 'contacto@toyotape.com', 'Av. Javier Prado 456'),
        (org_id, 'Lubricantes Vistony', '20600000001', 'Luis Aceites', '951753852', 'pedidos@vistony.com', 'Panamericana Norte Km 20');

    -- 4. INSERTAR SERVICIOS (Mano de Obra)
    INSERT INTO public.servicios (organizacion_id, nombre, descripcion, precio_estandar, tiempo_estimado_minutos)
    VALUES
        (org_id, 'Cambio de Aceite y Filtro', 'Servicio completo de cambio de aceite, filtro de aceite y revisión de niveles.', 35.00, 45),
        (org_id, 'Diagnóstico Computarizado', 'Escaneo de ECU con scanner OBD2 multimarca e informe de fallas.', 80.00, 30),
        (org_id, 'Afinamiento de Motor (4 cil)', 'Limpieza de inyectores, cambio de bujías, filtros y revisión general.', 150.00, 120),
        (org_id, 'Cambio de Pastillas de Freno (Eje Delantero)', 'Reemplazo de pastillas, rectificado de discos (externo) y purga.', 60.00, 90),
        (org_id, 'Alineación y Balanceo', 'Alineación computarizada y balanceo de 4 ruedas.', 70.00, 60),
        (org_id, 'Revisión General 5,000 KM', 'Inspección de 20 puntos de seguridad, frenos y suspensión.', 50.00, 60),
        (org_id, 'Lavado de Salón', 'Limpieza profunda de tapicería y tablero.', 120.00, 180);

    -- 5. INSERTAR REPUESTOS (Inventario)
    -- Asumiendo IDs de proveedores insertados arriba (subqueries para obtenerlos)
    
    -- Aceites y Fluidos
    INSERT INTO public.repuestos (organizacion_id, proveedor_id, codigo_parte, nombre, descripcion, marca, precio_venta, precio_costo, stock_actual, stock_minimo, ubicacion)
    VALUES
        (org_id, (SELECT id FROM public.proveedores WHERE razon_social LIKE '%Vistony%' LIMIT 1), 'ACE-10W30-GL', 'Aceite 10W-30 Galón', 'Aceite semisintético para motor gasolinero', 'Vistony', 85.00, 50.00, 20, 5, 'Estante A1'),
        (org_id, (SELECT id FROM public.proveedores WHERE razon_social LIKE '%Vistony%' LIMIT 1), 'ACE-20W50-QT', 'Aceite 20W-50 Cuarto', 'Aceite mineral alto kilometraje', 'Castrol', 25.00, 15.00, 50, 10, 'Estante A2'),
        (org_id, (SELECT id FROM public.proveedores WHERE razon_social LIKE '%Bosch%' LIMIT 1), 'LIQ-FREN-DOT4', 'Líquido de Frenos DOT4', 'Botella 350ml', 'Bosch', 18.00, 10.00, 30, 5, 'Estante A3');

    -- Filtros
    INSERT INTO public.repuestos (organizacion_id, proveedor_id, codigo_parte, nombre, descripcion, marca, precio_venta, precio_costo, stock_actual, stock_minimo, ubicacion)
    VALUES
        (org_id, (SELECT id FROM public.proveedores WHERE razon_social LIKE '%Toyota%' LIMIT 1), 'FIL-ACE-TOY-1', 'Filtro de Aceite Toyota Yaris/Corolla', 'Original Toyota', 'Toyota', 35.00, 20.00, 15, 3, 'Estante B1'),
        (org_id, (SELECT id FROM public.proveedores WHERE razon_social LIKE '%Bosch%' LIMIT 1), 'FIL-AIR-GEN', 'Filtro de Aire Universal', 'Compatible con varios modelos', 'Bosch', 28.00, 14.00, 20, 5, 'Estante B2');

    -- Frenos
    INSERT INTO public.repuestos (organizacion_id, proveedor_id, codigo_parte, nombre, descripcion, marca, precio_venta, precio_costo, stock_actual, stock_minimo, ubicacion)
    VALUES
        (org_id, (SELECT id FROM public.proveedores WHERE razon_social LIKE '%Bosch%' LIMIT 1), 'PAS-FRE-DEL-CER', 'Pastillas de Freno Cerámicas (Juego)', 'Eje delantero, alta duración', 'Bosch', 120.00, 70.00, 8, 2, 'Estante C1'),
        (org_id, (SELECT id FROM public.proveedores WHERE razon_social LIKE '%Toyota%' LIMIT 1), 'DIS-FRE-VEN', 'Disco de Freno Ventilado', 'Unidad delantera', 'Freibook', 150.00, 90.00, 4, 2, 'Estante C2');

    -- Encendido
    INSERT INTO public.repuestos (organizacion_id, proveedor_id, codigo_parte, nombre, descripcion, marca, precio_venta, precio_costo, stock_actual, stock_minimo, ubicacion)
    VALUES
        (org_id, (SELECT id FROM public.proveedores WHERE razon_social LIKE '%Bosch%' LIMIT 1), 'BUJ-IRIDIUM', 'Bujía Iridium', 'Larga duración, precio unitario', 'NGK', 45.00, 25.00, 40, 4, 'Estante D1');

EXCEPTION 
    WHEN OTHERS THEN 
        RAISE NOTICE 'Error al insertar datos (posiblemente ya existan): %', SQLERRM;
END $$;


-- 6. LÓGICA DE STOCK INTELIGENTE
-- Eliminar trigger anterior si existe (el que descontaba inmediatamente)
DROP TRIGGER IF EXISTS tr_update_stock_on_ot_insert ON public.ot_detalles;
DROP FUNCTION IF EXISTS public.fn_update_stock_on_ot;

-- Nueva Función: Descontar stock SOLO cuando la orden se marca como ENTREGADO (o equivalente final)
CREATE OR REPLACE FUNCTION public.fn_descontar_stock_al_completar()
RETURNS TRIGGER AS $$
DECLARE
    detalle RECORD;
BEGIN
    -- Verificar si el estado cambió a 'entregado' (o estado final que defina el negocio)
    -- Y que el estado anterior NO haya sido ya 'entregado' (para evitar doble descuento)
    IF NEW.estado = 'entregado' AND OLD.estado != 'entregado' THEN
        
        -- Recorrer los detalles de la orden
        FOR detalle IN 
            SELECT * FROM public.ot_detalles 
            WHERE ot_id = NEW.id AND tipo = 'repuesto' AND repuesto_id IS NOT NULL
        LOOP
            -- Descontar del inventario
            UPDATE public.repuestos
            SET stock_actual = stock_actual - detalle.cantidad
            WHERE id = detalle.repuesto_id;
            
            -- Opcional: Registrar alerta si stock < 0 o stock < minimo (se puede hacer con otro trigger en repuestos)
        END LOOP;
        
    END IF;

    -- Opcional: Si se cancela la orden o se reabre, ¿devolver stock?
    -- Por simplicidad, asumiremos que si pasa de 'entregado' a otro estado, REVIERTE el stock.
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

-- Crear Trigger en ordenes_trabajo
DROP TRIGGER IF EXISTS trg_gestionar_stock_final ON public.ordenes_trabajo;

CREATE TRIGGER trg_gestionar_stock_final
AFTER UPDATE ON public.ordenes_trabajo
FOR EACH ROW
EXECUTE FUNCTION public.fn_descontar_stock_al_completar();

-- 7. Actualizar Recomendaciones si falta (Idempotente)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='ordenes_trabajo' AND column_name='recomendaciones') THEN
        ALTER TABLE public.ordenes_trabajo ADD COLUMN recomendaciones TEXT;
    END IF;
END $$;
