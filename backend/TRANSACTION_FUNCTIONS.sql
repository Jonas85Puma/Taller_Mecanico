-- =============================================================================
-- TRANSACTION FUNCTIONS (RPC)
-- =============================================================================
-- Execute this script in your Supabase SQL Editor to enable atomic transactions
-- for critical operations.

-- 1. Función para Actualizar Diagnóstico y Items de forma atómica
-- Se usa en DiagnosticModal
CREATE OR REPLACE FUNCTION public.fn_actualizar_diagnostico(
    p_orden_id UUID,
    p_diagnostico TEXT,
    p_recomendaciones TEXT,
    p_total_estimado DECIMAL,
    p_fecha_prometida TIMESTAMPTZ,
    p_kilometraje_ingreso INTEGER,
    p_estado public.ot_status,
    p_items JSONB, -- Array de objetos {tipo, id_servicio, id_repuesto, cantidad, precio}
    p_cliente_update JSONB DEFAULT NULL,
    p_vehiculo_update JSONB DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
    item JSONB;
    v_estado_actual public.ot_status;
BEGIN
    SELECT estado INTO v_estado_actual FROM public.ordenes_trabajo WHERE id = p_orden_id;

    -- Concurrency Guard
    IF v_estado_actual IN ('entregado', 'cancelado') THEN
         RAISE EXCEPTION 'CONCURRENCY_ERROR: No se puede editar una orden finalizada.';
    END IF;
    -- 1. Actualizar Cliente si se envía
    IF p_cliente_update IS NOT NULL THEN
        UPDATE public.clientes
        SET 
            telefono = COALESCE((p_cliente_update->>'telefono'), telefono),
            email = COALESCE((p_cliente_update->>'email'), email),
            direccion = COALESCE((p_cliente_update->>'direccion'), direccion)
        WHERE id = (SELECT cliente_id FROM public.ordenes_trabajo WHERE id = p_orden_id);
    END IF;

    -- 2. Actualizar Vehículo si se envía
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

    -- 3. Actualizar Orden de Trabajo
    UPDATE public.ordenes_trabajo
    SET 
        diagnostico_tecnico = p_diagnostico,
        diagnostico_cliente = COALESCE(p_recomendaciones, diagnostico_cliente), -- Asumiendo que recomendaciones va aquí o en un campo nuevo si existiera
        total_estimado = p_total_estimado,
        fecha_prometida = p_fecha_prometida,
        kilometraje_ingreso = COALESCE(p_kilometraje_ingreso, kilometraje_ingreso),
        estado = p_estado,
        updated_at = now()
    WHERE id = p_orden_id;

    -- 4. Reemplazar Items (Borrar y Crear)
    -- Primero borrar existentes
    DELETE FROM public.ot_detalles WHERE ot_id = p_orden_id;

    -- Insertar nuevos
    IF jsonb_array_length(p_items) > 0 THEN
        FOR item IN SELECT * FROM jsonb_array_elements(p_items)
        LOOP
            INSERT INTO public.ot_detalles (
                ot_id,
                tipo,
                servicio_id,
                repuesto_id,
                cantidad,
                precio_unitario
                -- subtotal se calcula automáticamente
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

-- 2. Función para Crear Orden Completa (Cliente + Vehículo + Orden)
-- Se usa en GenerateOrderModal
CREATE OR REPLACE FUNCTION public.fn_crear_orden_completa(
    p_organizacion_id UUID,
    p_recepcionista_id UUID,
    p_diagnostico_cliente TEXT,
    p_placa TEXT,
    p_datos_reniec JSONB -- {dni, nombre_completo, direccion}
)
RETURNS UUID AS $$
DECLARE
    v_cliente_id UUID;
    v_vehiculo_id UUID;
    v_orden_id UUID;
BEGIN
    -- 1. Buscar o Crear Cliente (Upsert Pattern: Safe for Concurrency)
    INSERT INTO public.clientes (
        organizacion_id, 
        numero_documento, 
        nombre_completo, 
        direccion,
        tipo_documento
    ) VALUES (
        p_organizacion_id,
        p_datos_reniec->>'dni',
        p_datos_reniec->>'nombre_completo',
        p_datos_reniec->>'direccion',
        'DNI'
    ) ON CONFLICT (organizacion_id, numero_documento) DO NOTHING;

    -- Recuperar ID (Ahora seguro existe)
    SELECT id INTO v_cliente_id FROM public.clientes 
    WHERE numero_documento = (p_datos_reniec->>'dni') AND organizacion_id = p_organizacion_id;

    -- 2. Buscar o Crear Vehículo (Upsert Pattern)
    INSERT INTO public.vehiculos (
        organizacion_id,
        placa,
        marca,
        modelo,
        color,
        anio
    ) VALUES (
        p_organizacion_id,
        p_placa,
        'POR DEFINIR',
        'POR DEFINIR',
        'POR DEFINIR',
        EXTRACT(YEAR FROM now())::INTEGER
    ) ON CONFLICT (organizacion_id, placa) DO NOTHING;

    -- Recuperar ID
    SELECT id INTO v_vehiculo_id FROM public.vehiculos 
    WHERE placa = p_placa AND organizacion_id = p_organizacion_id;

    -- 3. Crear Relación (Upsert)
    INSERT INTO public.vehiculo_clientes (organizacion_id, vehiculo_id, cliente_id, relacion, es_actual)
    VALUES (p_organizacion_id, v_vehiculo_id, v_cliente_id, 'propietario', true)
    ON CONFLICT (organizacion_id, vehiculo_id, cliente_id) DO NOTHING;

    -- 4. Crear Orden
    INSERT INTO public.ordenes_trabajo (
        organizacion_id,
        cliente_id,
        vehiculo_id,
        recepcionista_id,
        estado,
        diagnostico_cliente,
        kilometraje_ingreso
    ) VALUES (
        p_organizacion_id,
        v_cliente_id,
        v_vehiculo_id,
        p_recepcionista_id,
        'pendiente',
        p_diagnostico_cliente,
        0
    ) RETURNING id INTO v_orden_id;

    RETURN v_orden_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Función para Completar Orden, Generar Factura y Pago Atómicamente
-- Se usa en CompleteOrderModal (vía backend)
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
    -- 0. Obtener datos actuales con bloqueo FOR UPDATE para evitar que otro usuario la cierre
    SELECT organizacion_id, cliente_id, vehiculo_id, numero_orden, estado
    INTO v_organizacion_id, v_cliente_id, v_vehiculo_id, v_numero_orden, v_estado_actual
    FROM public.ordenes_trabajo 
    WHERE id = p_orden_id
    FOR UPDATE; -- << LOCK PESSIMISTIC

    IF v_organizacion_id IS NULL THEN
        RAISE EXCEPTION 'Orden no encontrada';
    END IF;

    -- VALIDATION: Concurrency Check
    IF v_estado_actual = 'entregado' THEN
        RAISE EXCEPTION 'CONCURRENCY_ERROR: Esta orden ya fue entregada por otro usuario.';
    END IF;

    -- 1. Actualizar Cliente
    IF p_cliente_update IS NOT NULL THEN
        UPDATE public.clientes
        SET 
            telefono = COALESCE((p_cliente_update->>'telefono'), telefono),
            email = COALESCE((p_cliente_update->>'email'), email),
            direccion = COALESCE((p_cliente_update->>'direccion'), direccion)
        WHERE id = v_cliente_id;
    END IF;

    -- 2. Actualizar Vehículo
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

    -- 3. Actualizar Orden (Completar)
    UPDATE public.ordenes_trabajo
    SET 
        estado = 'entregado',
        diagnostico_tecnico = COALESCE((p_orden_update->>'diagnostico'), diagnostico_tecnico),
        total_estimado = COALESCE((p_orden_update->>'total_estimado')::DECIMAL, total_estimado),
        fecha_prometida = COALESCE((p_orden_update->>'fecha_prometida')::TIMESTAMPTZ, fecha_prometida),
        mecanico_asignado_id = COALESCE((p_orden_update->>'mecanico_id')::UUID, mecanico_asignado_id),
        updated_at = now()
    WHERE id = p_orden_id;

    -- 4. Generar Factura y Pago (Si aplica)
    IF (p_facturacion->>'generar_factura')::BOOLEAN THEN
        
        -- << CRITICAL SECTION START >>
        -- Bloqueo Exclusivo para asegurar correlativos secuenciales (Gap-less)
        -- Usamos el ID de organización + Serie como clave de bloqueo
        PERFORM pg_advisory_xact_lock(hashtext(v_organizacion_id::text || v_serie));

        SELECT COALESCE(MAX(correlativo), 0) + 1 INTO v_nuevo_correlativo
        FROM public.facturas
        WHERE organizacion_id = v_organizacion_id AND serie = v_serie;

        INSERT INTO public.facturas (
            organizacion_id,
            ot_id,
            cliente_id,
            serie,
            correlativo,
            subtotal,
            igv,
            total,
            estado_pago
        ) VALUES (
            v_organizacion_id,
            p_orden_id,
            v_cliente_id,
            v_serie,
            v_nuevo_correlativo,
            (p_facturacion->>'costo_total')::DECIMAL / 1.18,
            (p_facturacion->>'costo_total')::DECIMAL - ((p_facturacion->>'costo_total')::DECIMAL / 1.18),
            (p_facturacion->>'costo_total')::DECIMAL,
            'pagado'
        ) RETURNING id INTO v_factura_id;
        -- << CRITICAL SECTION END >>

        -- Registrar Pago
        INSERT INTO public.pagos (
            factura_id,
            monto,
            metodo_pago,
            referencia_transaccion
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
