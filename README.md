
# Hotel SaaS MVP

Monorepo con frontend React/Vite, backend Node y base de datos PostgreSQL para un MVP hotelero SaaS/multitenant.

## Estructura principal

- `apps/frontend`: interfaz de usuario
- `apps/backend`: API local conectada a PostgreSQL
- `database`: scripts y documentacion de la capa de datos
- `docs`: notas de estructura y mantenimiento

## Requisitos

- Node.js
- pnpm
- PostgreSQL local

## Ejecucion local

1. Crea la base local `hotel_saas_mvp_local`
2. Carga los scripts:

```bash
psql -U postgres -d hotel_saas_mvp_local -f database/schema/hotel_saas_mvp_es.sql
psql -U postgres -d hotel_saas_mvp_local -f database/seeds/hotel_saas_mvp_demo_es.sql
```

3. Copia `.env.example` a `.env` y ajusta credenciales si hace falta.
4. Instala dependencias:

```bash
pnpm install
```

5. Inicia el proyecto:

```bash
pnpm dev
```

## Servicios

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:4000`

## Usuarios demo

- Cliente: `maria@example.com / cliente123`
- Superadministrador: `admin@saashotel.pe / superadmin123`
- Administrador: `admin@premier.pe / admin123`
- Recepcionista: `recepcion@premier.pe / recep123`

## Notas

- El backend ya no depende de `db.json` como fuente principal.
- El modelo MVP activo esta en `database/schema/hotel_saas_mvp_es.sql`.
- Los datos demo activos estan en `database/seeds/hotel_saas_mvp_demo_es.sql`.
- La checklist final de despliegue esta en `docs/despliegue-mvp-multitenant.md`.
  
