# Estructura recomendada del MVP

## Estado actual

El proyecto ya funciona como monorepo simple:

- `apps/frontend`: interfaz Vite/React
- `apps/backend`: API Node conectada a PostgreSQL
- `database/`: scripts y documentacion SQL

## Estructura objetivo inmediata

```text
proyecto_sistemas_expertos/
├─ apps/
│  ├─ backend/
│  │  ├─ server.js
│  │  ├─ package.json
│  │  └─ README.md
│  └─ frontend/
│     ├─ src/
│     ├─ package.json
│     └─ vite.config.ts
├─ database/
│  └─ README.md
├─ docs/
│  └─ estructura-mvp.md
├─ .env.example
├─ package.json
└─ pnpm-workspace.yaml
```

## Refactor recomendado siguiente

### Backend

- `apps/backend/src/config/`
- `apps/backend/src/routes/`
- `apps/backend/src/services/`
- `apps/backend/src/repositories/`
- `apps/backend/src/utils/`

### Frontend

- `apps/frontend/src/features/auth/`
- `apps/frontend/src/features/rooms/`
- `apps/frontend/src/features/reservations/`
- `apps/frontend/src/features/payments/`
- `apps/frontend/src/features/dashboard/`
- `apps/frontend/src/components/shared/`

## Prioridad

1. Mantener estable el MVP
2. Separar backend por capas
3. Separar frontend por features
4. Consolidar esquema, seeds y legacy dentro de `database/`
