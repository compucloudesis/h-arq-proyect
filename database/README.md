# Base de datos

Esta carpeta centraliza la referencia del modelo de datos del proyecto.

## Archivos vigentes del MVP

- `schema/hotel_saas_mvp_es.sql`: esquema MVP en espanol para PostgreSQL
- `seeds/hotel_saas_mvp_demo_es.sql`: datos demo para pruebas locales

## Archivos historicos o de referencia

- `legacy/hotel_saas_postgresql.sql`
- `legacy/hotel_saas_postgresql_completo.sql`
- `legacy/Estructura del documento de arquitectura de software.pdf`

## Orden recomendado de carga local

```bash
psql -U postgres -d hotel_saas_mvp_local -f database/schema/hotel_saas_mvp_es.sql
psql -U postgres -d hotel_saas_mvp_local -f database/seeds/hotel_saas_mvp_demo_es.sql
```

## Reset del entorno demo

Para volver a un estado estable del MVP multitenant:

```bash
psql -U postgres -d hotel_saas_mvp_local -f database/seeds/reset_demo_state.sql
psql -U postgres -d hotel_saas_mvp_local -f database/seeds/hotel_saas_mvp_demo_es.sql
```

## Estructura actual

- `database/schema/`: esquema activo del MVP
- `database/seeds/`: datos demo o semillas
- `database/legacy/`: scripts anteriores o de referencia
