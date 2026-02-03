-- =============================================================================
-- SISTEMA DE RESPALDO Y AUDITORÍA AVANZADA
-- =============================================================================

-- 1. Función para realizar un snapshot de una tabla al esquema backup
CREATE OR REPLACE FUNCTION backup.create_table_snapshot(p_table_name text)
RETURNS void AS $$
BEGIN
    EXECUTE format('CREATE TABLE IF NOT EXISTS backup.%I_%s AS SELECT * FROM public.%I', 
                   p_table_name, to_char(now(), 'YYYYMMDD_HH24MISS'), p_table_name);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Proceso automatizado para respaldar tablas críticas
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

-- 3. Función para limpiar backups antiguos (más de 30 días)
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
        -- Extraer fecha del nombre de la tabla
        IF (to_date(substring(v_table_record.table_name from '.*_([0-9]{8})_[0-9]{6}$'), 'YYYYMMDD') < (now() - interval '30 days')::date) THEN
            EXECUTE format('DROP TABLE backup.%I', v_table_record.table_name);
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Notificaciones Automáticas (Simulación mediante tabla de notificaciones)
CREATE TABLE IF NOT EXISTS public.notificaciones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organizacion_id UUID REFERENCES public.organizaciones(id),
    usuario_id UUID REFERENCES public.perfiles(id),
    tipo TEXT, -- 'whatsapp', 'email', 'push'
    mensaje TEXT NOT NULL,
    leido BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Trigger para notificar cambio de estado en OT
CREATE OR REPLACE FUNCTION public.fn_notify_ot_status_change()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.estado IS DISTINCT FROM NEW.estado THEN
        INSERT INTO public.notificaciones (organizacion_id, usuario_id, tipo, mensaje)
        VALUES (
            NEW.organizacion_id, 
            NEW.cliente_id, -- Notificar al cliente (asumiendo que tiene perfil)
            'push', 
            format('Su vehículo con placa %s ha cambiado al estado: %s', 
                   (SELECT placa FROM public.vehiculos WHERE id = NEW.vehiculo_id), 
                   NEW.estado)
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_notify_ot_status AFTER UPDATE ON public.ordenes_trabajo
FOR EACH ROW EXECUTE FUNCTION public.fn_notify_ot_status_change();
