# Panel SDO — Backend API (NestJS 12)

API REST en TypeScript (ESM) con NestJS 12, validación mediante Zod (`StandardSchemaValidationPipe`), autenticación JWT en cookie `httpOnly` (`sdo_token`), control de roles y CRUD completo sobre **Clientes** (`customers`) y **Usuarios** (`users`).

## Requisitos

- Node.js 20+
- npm

## Instalación y ejecución

```bash
npm install
```

### Desarrollo (puerto 3001 recomendado junto al frontend)
```powershell
$env:PORT=3001; npm run start:dev
```

### Producción
```bash
npm run build
PORT=3001 JWT_SECRET=tu-secreto-seguro COOKIE_SECURE=true npm run start:prod
```

Copia `.env.example` a `.env` si necesitas personalizar variables de entorno (`PORT`, `JWT_SECRET`, `CORS_ORIGIN`, `COOKIE_SECURE`, `COOKIE_SAME_SITE`, `DATA_DIR`).

## Endpoints principales (`/api`)

### Salud
- `GET /api` *(público)* — Estado del servicio.

### Autenticación (`/api/auth`)
- `POST /api/auth/register` *(público)* — Registro de usuario nuevo (`name`, `email`, `password`). Emite cookie `sdo_token` y devuelve `{ user, token }`.
- `POST /api/auth/login` *(público)* — Inicio de sesión. Emite cookie `sdo_token` y devuelve `{ user, token }`.
- `POST /api/auth/logout` *(público)* — Cierra sesión y limpia la cookie.
- `GET /api/auth/me` — Usuario autenticado actual.
- `PATCH /api/auth/me` — Actualizar nombre y correo del usuario actual.
- `POST /api/auth/me/password` — Cambiar contraseña.

### Dashboard (`/api/dashboard`)
- `GET /api/dashboard/summary` — KPIs, serie de ingresos recurrentes, distribución por plan/estado, clientes recientes y actividad.

### Clientes — CRUD (`/api/customers`)
- `GET /api/customers` — Listado con búsqueda, filtros (`status`, `plan`), ordenamiento y paginación.
- `GET /api/customers/:id` — Detalle de un cliente.
- `POST /api/customers` — Crear cliente.
- `PATCH /api/customers/:id` — Actualizar cliente.
- `DELETE /api/customers/:id` — Eliminar cliente.

### Usuarios — CRUD Admin (`/api/users`, requiere rol `admin`)
- `GET /api/users` — Listado paginado con búsqueda y filtro de rol.
- `POST /api/users` — Crear usuario.
- `PATCH /api/users/:id` — Actualizar usuario, rol o estado activo.
- `DELETE /api/users/:id` — Eliminar usuario.

## Cuentas iniciales (seed)
- **Administrador**: `admin@demo.com` / `Admin123!`
- **Usuario**: `ana@demo.com` / `Usuario123!`

> En desarrollo y producción los datos se persisten en archivos JSON dentro de `data/` (ignorado por Git). Durante las pruebas (`Vitest`) la persistencia en disco se desactiva automáticamente.

## Pruebas y calidad

```bash
npm test            # Pruebas unitarias (Vitest)
npm run test:e2e    # Pruebas end-to-end (Supertest + Vitest)
npm run lint        # oxlint --type-aware
npx tsc --noEmit    # Verificación de tipos
npm run build       # Compilación a dist/
```
