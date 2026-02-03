# 🛠️ Guía de Implementación: Taller Mecánico SaaS

Esta guía detalla la arquitectura de la base de datos y cómo utilizar los scripts SQL maestros para desplegar un sistema de taller mecánico robusto, multi-tenant y preparado para integraciones con RENIEC.

## 📊 Diagrama de Entidad-Relación (ERD)

A continuación se muestra la estructura visual de las tablas y sus relaciones:

```mermaid
erDiagram
    ORGANIZACIONES ||--o{ PERFILES : "tiene"
    ORGANIZACIONES ||--o{ CLIENTES : "gestiona"
    ORGANIZACIONES ||--o{ VEHICULOS : "registra"
    ORGANIZACIONES ||--o{ PROVEEDORES : "gestiona"
    ORGANIZACIONES ||--o{ REPUESTOS : "almacena"
    ORGANIZACIONES ||--o{ SERVICIOS : "ofrece"
    ORGANIZACIONES ||--o{ COTIZACIONES : "genera"
    ORGANIZACIONES ||--o{ ORDENES_TRABAJO : "opera"
    
    CLIENTES ||--o{ VEHICULO_CLIENTES : "vinculado_a"
    VEHICULOS ||--o{ VEHICULO_CLIENTES : "vinculado_a"
    
    CLIENTES ||--o{ COTIZACIONES : "solicita"
    VEHICULOS ||--o{ COTIZACIONES : "cotiza"
    
    COTIZACIONES ||--o| ORDENES_TRABAJO : "se_convierte_en"
    
    CLIENTES ||--o{ ORDENES_TRABAJO : "solicita"
    VEHICULOS ||--o{ ORDENES_TRABAJO : "ingresa"
    
    ORDENES_TRABAJO ||--o{ OT_DETALLES : "contiene"
    PERFILES ||--o{ ORDENES_TRABAJO : "asigna/recibe"
    PERFILES ||--o{ OT_DETALLES : "ejecuta"
    
    PROVEEDORES ||--o{ REPUESTOS : "suministra"
    REPUESTOS ||--o{ OT_DETALLES : "se_usa_en"
    SERVICIOS ||--o{ OT_DETALLES : "se_aplica_en"
    
    ORDENES_TRABAJO ||--o| FACTURAS : "genera"
    FACTURAS ||--o{ PAGOS : "recibe"
    
    CLIENTES }|..|| RENIEC_CACHE : "valida_DNI"
```

## 👑 Gestión de SuperAdmin y Seguridad

Como dueño de la plataforma SaaS, tienes control total.

### 1. Upgrade a SuperAdmin
Para convertir tu cuenta en SuperAdmin (acceso global), ejecuta esto en Supabase:
```sql
UPDATE public.perfiles 
SET rol = 'super_admin', organizacion_id = NULL 
WHERE id = 'be73b15a-0870-40f1-9091-06be625dc90a';
```

### 2. Registro Profesional
El formulario de registro ha sido actualizado para capturar **DNI y Teléfono** obligatoriamente, eliminando valores `NULL` innecesarios.
- **Roles Ocultos**: `super_admin` y `admin` no aparecen en el registro público.
- **Flujo SaaS**: El registro público en el Login ha sido ocultado por seguridad. Los nuevos usuarios deben ser creados por un Admin desde el panel interno o mediante un link de invitación.

## 📂 Estructura de Scripts SQL

He organizado la lógica en 3 archivos principales, cada uno con una responsabilidad clara:

### 1. [MASTER_DATABASE_SCHEMA.sql](file:///c:/wamp64/www/Taller_Mecanico/MASTER_DATABASE_SCHEMA.sql)
**Propósito:** Es el corazón del sistema. Define toda la estructura de tablas, tipos de datos y seguridad.
- **Multi-tenancy:** Implementa la tabla `organizaciones` para que múltiples talleres puedan usar la misma base de datos de forma aislada.
- **RENIEC Ready:** Incluye la tabla `reniec_cache` para almacenar datos de consultas previas (DNI/RUC), ahorrando costos de API y mejorando la velocidad de respuesta.
- **Gestión de Usuarios:** Vincula los usuarios de Supabase Auth con `perfiles` detallados y roles (`admin`, `mecanico`, etc.).
- **Seguridad (RLS):** Activa el *Row Level Security* para garantizar que un taller nunca vea los datos de otro.

### 2. [BACKUP_AUDIT_SYSTEM.sql](file:///c:/wamp64/www/Taller_Mecanico/BACKUP_AUDIT_SYSTEM.sql)
**Propósito:** Gestión de la integridad y persistencia a largo plazo.
- **Auditoría:** Registra cada cambio (Insert, Update, Delete) en una tabla centralizada, guardando el valor anterior y el nuevo para trazabilidad total.
- **Snapshots:** Funciones para crear copias de seguridad rápidas de tablas críticas dentro de un esquema separado (`backup`).
- **Notificaciones:** Automatiza alertas cuando una orden de trabajo cambia de estado (ej: de "En Reparación" a "Listo para Entrega").

### 3. [MIGRATION_ROLLBACK_TESTS.sql](file:///c:/wamp64/www/Taller_Mecanico/MIGRATION_ROLLBACK_TESTS.sql)
**Propósito:** Herramientas para el ciclo de vida del desarrollo.
- **Rollback:** Scripts para limpiar la base de datos de forma segura en caso de errores durante el despliegue.
- **Pruebas Unitarias:** Una suite de pruebas SQL para validar que los triggers de stock y las relaciones funcionen correctamente antes de ir a producción.
- **Plan de Implementación:** Hoja de ruta sugerida para el despliegue gradual.

---

## 🚀 Cómo Implementar en Supabase

Sigue este orden exacto en el **SQL Editor** de Supabase:

1.  **Ejecutar `MASTER_DATABASE_SCHEMA.sql`**: Creará las tablas y la seguridad básica.
2.  **Ejecutar `BACKUP_AUDIT_SYSTEM.sql`**: Activará el sistema de logs y auditoría.
3.  **Configurar Trigger de Auth (Opcional)**: Descomenta las últimas líneas de `MASTER_DATABASE_SCHEMA.sql` si tienes permisos de superusuario para vincular el registro de usuarios automáticamente.
4.  **Validar con `MIGRATION_ROLLBACK_TESTS.sql`**: Ejecuta la función `test_suite_taller()` para confirmar que todo está OK.

---

## 🔍 Auditoría de Negocio (SaaS + RENIEC)

He realizado una segunda revisión exhaustiva para asegurar que el sistema cubra todas las necesidades de un SaaS:

| Requisito | Estado | Implementación |
| :--- | :--- | :--- |
| **Aislamiento de Datos** | ✅ Excelente | RLS configurado por `organizacion_id` en todas las tablas. |
| **Integración RENIEC** | ✅ Optimizado | Tabla `reniec_cache` añadida para evitar re-consultas costosas. |
| **Multi-Sucursal** | ✅ Soportado | La tabla `organizaciones` permite escalar a múltiples sedes. |
| **Flujo de Trabajo** | ✅ Completo | Workflow de 9 estados desde `pendiente` hasta `entregado`. |
| **Control de Stock** | ✅ Automatizado | Trigger `tr_update_stock_on_ot` descuenta inventario automáticamente. |
| **Facturación** | ✅ Preparado | Estructura lista para facturación electrónica (Serie, Correlativo, IGV). |
| **Trazabilidad** | ✅ Alta | Esquema `audit` registra quién, qué y cuándo se modificó algo. |

### Sugerencias de Escalabilidad:
- **Gestión de Suscripciones:** Para el SaaS, puedes usar el campo `configuracion` en la tabla `organizaciones` para guardar el plan actual (Básico, Pro, Premium) y limitar funciones en el frontend.
- **Fotos de Recepción:** Se recomienda usar el **Storage de Supabase** y guardar las URLs en una tabla relacionada a la orden de trabajo para documentar el estado visual del vehículo al ingresar.
