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

### 2.3 Estrategia de Datos Flexible: Metadata (JSONB)
Para evitar crear cientos de columnas para cada pequeña preferencia (ej: `terms_accepted`, `theme_preference`, `last_tutorial_step`), usamos columnas `metadata` de tipo `JSONB`.

**¿Por qué Metadata y no columnas individuales?**
1.  **Flexibilidad:** Podemos agregar "fecha de aceptación" + "versión" + "ip" sin cambiar la tabla.
2.  **Limpieza:** La tabla `perfiles` se mantiene ligera con solo los datos core (ID, Nombre, Rol).
3.  **Consultas:** Postgres permite indexar JSONB, por lo que es igual de rápido buscar: `WHERE metadata->>'terms_accepted' = 'true'`.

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

### 4. Transacciones Atómicas (Integrado en MASTER_DATABASE_SCHEMA.sql)
**Propósito:** Asegurar la integridad financiera y de datos en operaciones críticas.
- **`fn_actualizar_diagnostico`:** Actualiza orden, cliente, vehículo y reemplaza items en un solo paso. Evita órdenes corruptas.
- **`fn_completar_orden_pago`:** Garantiza que al completar una orden, se genere factura y pago en el mismo instante, evitando huecos en correlativos o pagos huérfanos.
- **`fn_crear_orden_completa`:** Simplifica el onboarding permitiendo crear Cliente + Vehículo + Orden en una sola llamada desde el frontend.

### 5. Estrategia de Arquitectura SaaS: ¿Una o Varias Bases de Datos?
**Decisión Actual:** Monolito Multi-tenant (Una sola BD con RLS).
Esta es la arquitectura estándar para SaaS modernos (Slack, Notion, Discord usan variantes de esto) debido a:

| Característica | Una Sola BD (Actual) | Una BD por Cliente |
| :--- | :--- | :--- |
| **Costo (Supabase)** | $25/mes total (aprox) | $25/mes **por cliente** |
| **Mantenimiento** | 1 Migración actualiza a todos | N Migraciones manuales |
| **Onboarding** | Instantáneo (Insert SQL) | Lento (Provisionar Proyecto) |
| **Analítica** | Simple (SUM global) | Compleja (ETL externo) |

**Mitigación de Riesgos (Tus preocupaciones):**
1.  **"Si cae, caen todos":** Se mitiga con **Point-in-Time Recovery (PITR)** de Supabase PRO. Puedes "rebobinar" la base de datos al segundo exacto antes de un error.
2.  **Seguridad:** RLS es estricto. Un error de código no puede filtrar datos porque la base de datos lo bloquea a nivel de motor.
3.  **Plan Futuro (Enterprise):** Si consigues un cliente gigante (ej: Toyota Perú) que pague >$500/mes, a ese cliente sí le creas su propia instancia aislada conectada al mismo frontend.

### 6. ¿Qué pasa si un cliente quiere algo "Especial"? (El Dilema del SaaS)
**Pregunta:** "Un cliente quiere un campo extra en la factura, pero el resto no."
**Respuesta:** En SaaS, evitas alterar la base de datos por capricho de un cliente. Tienes 2 salidas:

#### A. La Salida Técnica: Columnas JSONB ("Metadata")
En lugar de agregar columnas `cliente_favorito_color`, `tipo_sangre_chofer`, etc., agregas una sola columna `metadata (JSONB)` a tus tablas.
- Cliente A guarda: `{ "chofer": "Juan" }`
- Cliente B guarda: `{ "codigo_interno_sap": "123" }`
- **Ventaja:** Todos comparten la misma tabla, pero cada uno guarda datos distintos sin romper nada.

#### B. La Salida de Negocio: "Producto vs Proyecto"
- **Mindset Software Factory:** "Sí señor, lo programo para mañana". (Terminas con un sistema Frankenstein inmantinible).
- **Mindset SaaS:** "Evaluaremos si esa función sirve para *todos* nuestros clientes. Si es así, la agregamos al roadmap".
    - Tu objetivo es vender un **Producto Estándar** (como Netflix o Gmail), no hacer "sastrería a medida". Si un cliente necesita cambios profundos de estructura, quizás necesita contratar desarrollo a medida, no un SaaS de $25.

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

### 🔍 FAQ Arquitectura: Sucursales y Concurrencia

#### ¿Qué pasa si 100 talleres crean órdenes al mismo tiempo?
El sistema lo soporta sin problemas.
- **PostgreSQL:** Es una base de datos diseñada para manejar miles de transacciones por segundo.
- **Aislamiento de Bloqueos:** El script `CONCURRENCY_CONTROL.sql` usa bloqueos inteligentes. Si el Taller A está generando la Factura #50, **solo bloquea al Taller A**. El Taller B puede generar sus propias facturas en paralelo sin esperar ni un milisegundo. Los bloqueos son por `organizacion_id`.

#### ¿Cómo manejo varias sucursales (Multi-Sede)?
**Modelo Actual:** 1 Organización = 1 Sede Física.
- **Razón:** Los inventarios son físicos. Un repuesto en "Lima" no existe mágicamente en "Arequipa". Separarlos en `organizaciones` distintas previene errores de stock cruzado.
- **Gestión:** Un mismo **Dueño** (Usuario) puede tener acceso a múltiples organizaciones ("Taller Lima", "Taller Arequipa").
- **Vinculación:** Actualmente no hay una "Súper-Organización Padre" en la base de datos. Si requieres reportes consolidados (Suma de todas las ventas de todas las sucursales), se recomienda un Dashboard externo de Business Intelligence en el futuro.

### Sugerencias de Escalabilidad:
- **Gestión de Suscripciones:** Para el SaaS, puedes usar el campo `configuracion` en la tabla `organizaciones` para guardar el plan actual (Básico, Pro, Premium) y limitar funciones en el frontend.
- **Fotos de Recepción:** Se recomienda usar el **Storage de Supabase** y guardar las URLs en una tabla relacionada a la orden de trabajo para documentar el estado visual del vehículo al ingresar.
