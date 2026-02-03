# Requisitos Funcionales y Auditoría de Arquitectura - Taller Mecánico SaaS

## 1. Auditoría de la Arquitectura Actual
El sistema actual presenta una base sólida basada en Supabase (PostgreSQL + Auth) con un frontend en React 19. Sin embargo, la auditoría identifica las siguientes áreas de mejora para escalar a un modelo SaaS:
- **Multi-tenancy**: Se requiere un identificador de `organizacion_id` o `sucursal_id` en todas las tablas críticas para aislar datos entre diferentes talleres.
- **Normalización**: Faltan entidades para la gestión de empleados (separados de usuarios auth), proveedores y una estructura más robusta de facturación electrónica.
- **Seguridad**: Se debe profundizar en las políticas RLS para garantizar que un mecánico solo vea sus órdenes asignadas, mientras un administrador vea todo.

## 2. Especificaciones de Módulos Funcionales

### A. Gestión de Vehículos y Clientes
- **Ingreso de Vehículos**: Captura de datos técnicos (VIN, Placa, Marca, Modelo, Año, Color) y estado inicial (nivel de combustible, kilometraje, fotos de recepción).
- **Historial Clínico**: Registro cronológico de todas las intervenciones, repuestos instalados y técnicos que atendieron el vehículo.

### B. Órdenes de Trabajo (OT) y Seguimiento
- **Workflow de Estados**: `Pendiente` -> `Diagnóstico` -> `Presupuestado` -> `Aprobado` -> `En Reparación` -> `Control de Calidad` -> `Listo para Entrega` -> `Entregado`.
- **Asignación Dinámica**: Capacidad de asignar uno o más técnicos a una OT y registrar tiempos de labor.

### C. Inventario y Proveedores
- **Control de Stock**: Alertas de stock mínimo, gestión de categorías (lubricantes, frenos, motor, etc.).
- **Gestión de Compras**: Registro de facturas de proveedores para actualizar inventario y costos promedio.

### D. Facturación y Finanzas
- **Cotizaciones**: Generación de presupuestos formales con validez temporal.
- **Facturación Electrónica**: Generación de comprobantes (Factura, Boleta) conformes a normativas locales (IGV/IVA), incluyendo firma digital y códigos QR.
- **Cuentas por Cobrar**: Seguimiento de pagos parciales, créditos a clientes y saldos pendientes.

### E. Productividad y Métricas
- **KPIs de Empleados**: Horas facturadas vs. horas trabajadas, eficiencia por tipo de servicio.
- **Métricas de Taller**: Tiempo promedio de reparación (Cycle Time), ticket promedio, servicios más solicitados.

## 3. Requisitos No Funcionales (Supabase)
- **RLS (Row Level Security)**: Aislamiento total por sucursal.
- **Auditoría**: Registro de "quién cambió qué y cuándo" en todas las tablas maestras.
- **Notificaciones**: Triggers para enviar correos/WhatsApp al cambiar el estado de una OT.
- **Optimización**: Índices GIST para búsquedas de texto y B-Tree para claves foráneas.
