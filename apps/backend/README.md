# Backend Hotel Premier

API REST local para el sistema de reservas del Hotel Premier.

## Ejecutar

```bash
cp .env.example .env
```

Completa tus credenciales de PostgreSQL en `.env` y luego ejecuta:

```bash
pnpm run backend
```

El servidor queda disponible en:

```txt
http://localhost:4000
```

## Base de datos local

Base esperada por defecto:

```txt
hotel_saas_mvp_local
```

Scripts SQL relacionados:

```txt
../../database/schema/hotel_saas_mvp_es.sql
../../database/seeds/hotel_saas_mvp_demo_es.sql
```

## Usuarios demo

```txt
Superadministrador: admin@saashotel.pe / superadmin123
Cliente:        maria@example.com / cliente123
Administrador: admin@premier.pe / admin123
Recepcionista: recepcion@premier.pe / recep123
```

## Rutas principales

```txt
GET    /api/health
POST   /api/auth/login
POST   /api/auth/register
GET    /api/dashboard
GET    /api/availability?checkIn=2026-07-10&checkOut=2026-07-13&guests=2

GET    /api/rooms
POST   /api/rooms
GET    /api/rooms/:id
PATCH  /api/rooms/:id
DELETE /api/rooms/:id

GET    /api/guests
POST   /api/guests
GET    /api/reservations
POST   /api/reservations
GET    /api/payments
POST   /api/payments
GET    /api/employees
POST   /api/contacts
```

Para operaciones de escritura protegidas, primero inicia sesion y usa:

```txt
Authorization: Bearer TU_TOKEN
```

El backend ahora consulta PostgreSQL usando el esquema `hotel_mvp`.
