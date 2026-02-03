# 🔧 Sistema de Gestión de Taller Mecánico

Sistema completo para la gestión de un taller mecánico, desarrollado con tecnologías modernas.

## 🚀 Stack Tecnológico

### Frontend
- **React 18** - Biblioteca de interfaz de usuario
- **TypeScript** - Tipado estático para JavaScript
- **Vite** - Herramienta de construcción y desarrollo
- **Tailwind CSS** - Framework de CSS utilitario
- **Shadcn/ui** - Componentes de UI reutilizables
- **Lucide React** - Iconos

### Backend (Próximamente)
- **Node.js** - Entorno de ejecución
- **Express.js** - Framework web
- **PostgreSQL** - Base de datos
- **Prisma** - ORM

### DevOps
- **Docker** - Contenedorización
- **Docker Compose** - Orquestación de contenedores

## 📁 Estructura del Proyecto

```
Taller_Mecanico/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/           # Componentes base de Shadcn/ui
│   │   │   ├── dashboard/    # Componentes del dashboard
│   │   │   ├── forms/        # Formularios
│   │   │   └── layout/       # Componentes de layout
│   │   ├── pages/            # Páginas de la aplicación
│   │   ├── hooks/            # Custom hooks
│   │   ├── types/            # Definiciones de tipos TypeScript
│   │   └── lib/              # Utilidades y configuraciones
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
└── README.md
```

## 🛠️ Instalación y Configuración

### Prerrequisitos
- Node.js 20.19+ o 22.12+
- Docker y Docker Compose
- Git

### Instalación Local

1. **Clonar el repositorio**
   ```bash
   git clone <repository-url>
   cd Taller_Mecanico
   ```

2. **Instalar dependencias del frontend**
   ```bash
   cd frontend
   npm install
   ```

3. **Ejecutar en modo desarrollo**
   ```bash
   npm run dev
   ```

   La aplicación estará disponible en: http://localhost:5173

### Instalación con Docker

1. **Construir y ejecutar con Docker Compose**
   ```bash
   docker-compose up --build
   ```

2. **Comandos útiles de Docker**
   ```bash
   # Ejecutar en segundo plano
   docker-compose up -d
   
   # Detener servicios
   docker-compose down
   
   # Ver logs
   docker-compose logs -f frontend
   ```

## 📋 Funcionalidades Planificadas

### Fase 1: Configuración Base ✅
- [x] Configuración de React + TypeScript + Vite
- [x] Integración de Tailwind CSS
- [x] Configuración de Shadcn/ui
- [x] Configuración de Docker
- [x] Estructura de carpetas base

### Fase 2: Autenticación y Layout (En desarrollo)
- [ ] Sistema de autenticación
- [ ] Layout principal con navegación
- [ ] Páginas base (Dashboard, Login)
- [ ] Componentes de UI personalizados

### Fase 3: Gestión de Órdenes de Trabajo
- [ ] CRUD de órdenes de trabajo
- [ ] Estados de órdenes (Pendiente, En Proceso, Completada)
- [ ] Asignación de técnicos
- [ ] Seguimiento de tiempo

### Fase 4: Gestión de Clientes
- [ ] CRUD de clientes
- [ ] Gestión de vehículos por cliente
- [ ] Historial de servicios
- [ ] Información de contacto

### Fase 5: Inventario
- [ ] CRUD de repuestos
- [ ] Control de stock
- [ ] Alertas de stock bajo
- [ ] Gestión de proveedores

### Fase 6: Reportes y Analytics
- [ ] Dashboard con métricas
- [ ] Reportes de ventas
- [ ] Análisis de rendimiento
- [ ] Exportación de datos

## 🎨 Guía de Desarrollo

### Componentes UI
Utilizamos Shadcn/ui para componentes base. Para crear nuevos componentes:

```bash
# Instalar un componente de Shadcn/ui
npx shadcn-ui@latest add button
```

### Estilos
- Usar Tailwind CSS para estilos
- Seguir el sistema de design tokens configurado
- Utilizar las variables CSS definidas para temas

### Rutas Absolutas
El proyecto está configurado con rutas absolutas usando `@/`:

```typescript
// ✅ Correcto
import { Button } from '@/components/ui/button'

// ❌ Evitar
import { Button } from '../../../components/ui/button'
```

## 🐳 Docker

### Desarrollo
```bash
# Ejecutar solo el frontend
docker-compose up frontend

# Ejecutar con base de datos
docker-compose up frontend postgres
```

### Producción
```bash
# Build para producción
npm run build

# Preview de producción
npm run preview
```

## 🤝 Contribución

1. Fork el proyecto
2. Crear una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abrir un Pull Request

## 📝 Licencia

Este proyecto está bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para detalles.

## 📞 Contacto

Para preguntas o sugerencias sobre el proyecto, por favor abre un issue en el repositorio.

---

**Estado del Proyecto:** 🚧 En Desarrollo Activo

**Última Actualización:** Diciembre 2024