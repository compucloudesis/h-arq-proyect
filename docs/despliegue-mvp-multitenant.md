# Checklist de despliegue del MVP multitenant

## Alcance del MVP

Roles incluidos en esta version:

- `superadmin`
- `admin`
- `recepcionista`
- `cliente`

Capacidades principales incluidas:

- autenticacion
- habitaciones
- reservas
- pagos
- dashboard operativo
- plataforma SaaS para superadministrador
- gestion de inquilinos

## 1. Predeploy

### Base de datos

- [ ] PostgreSQL disponible y accesible
- [ ] base creada para el entorno objetivo
- [ ] esquema cargado con `database/schema/hotel_saas_mvp_es.sql`
- [ ] datos base o seed controlado cargados con `database/seeds/hotel_saas_mvp_demo_es.sql` si aplica
- [ ] si el entorno fue usado en pruebas, ejecutar `database/seeds/reset_demo_state.sql` y volver a cargar el seed demo
- [ ] confirmar que existe al menos un `superadmin`
- [ ] confirmar que existe al menos un inquilino activo de prueba

### Variables de entorno

- [ ] `.env` configurado desde `.env.example`
- [ ] `DB_HOST` correcto
- [ ] `DB_PORT` correcto
- [ ] `DB_NAME` correcto
- [ ] `DB_USER` correcto
- [ ] `DB_PASSWORD` correcto
- [ ] `HOTEL_TENANT_CODE` definido para entorno demo si se necesita
- [ ] `PORT` correcto para backend

### Build

- [ ] `npm --prefix apps/frontend run build` compila sin errores
- [ ] backend arranca sin errores
- [ ] `GET /api/health` responde correctamente

## 2. Smoke test funcional minimo

### Superadministrador

- [ ] login con `admin@saashotel.pe`
- [ ] acceso al dashboard de plataforma
- [ ] ver listado de inquilinos
- [ ] ver planes
- [ ] crear inquilino manualmente
- [ ] cambiar estado de un inquilino
- [ ] abrir detalle de un inquilino

### Administrador

- [ ] login con `admin@premier.pe`
- [ ] ver dashboard administrativo
- [ ] ver habitaciones
- [ ] ver reservas
- [ ] crear reserva manual
- [ ] cancelar una reserva valida
- [ ] ver pagos

### Recepcionista

- [ ] login con `recepcion@premier.pe`
- [ ] ver reservas
- [ ] registrar pago pendiente
- [ ] ver huespedes
- [ ] cerrar sesion correctamente

### Cliente

- [ ] login con `maria@example.com`
- [ ] ver habitaciones
- [ ] crear reserva
- [ ] completar flujo de pago en recepcion o pago confirmado
- [ ] ver `Mis Reservas`
- [ ] cerrar sesion correctamente

## 3. Reglas criticas a confirmar

- [ ] no se puede reservar una habitacion ocupada en el mismo rango
- [ ] no se puede cancelar una reserva con pagos completados
- [ ] no se puede registrar pago sobre una reserva cancelada
- [ ] no se puede sobrepasar el total de la reserva con pagos completados
- [ ] no se puede pasar de `pendiente` a `finalizada` directamente
- [ ] mensajes amigables aparecen en UI para errores criticos

## 4. Postdeploy

- [ ] revisar logs del backend
- [ ] revisar consola del navegador en flujo basico
- [ ] validar que frontend consume el backend correcto
- [ ] validar que el tenant demo visible corresponde al entorno esperado
- [ ] confirmar que no hay datos de prueba no deseados

## 5. Riesgos conocidos del MVP

- las sesiones siguen siendo de nivel MVP; si el backend reinicia, las sesiones en memoria se pierden
- no hay impersonacion de superadmin hacia el panel del inquilino
- no hay gestion avanzada de multiples sedes
- no hay pipeline formal de migraciones aun

## 6. Criterio de salida

Se considera listo para despliegue controlado si:

- frontend compila
- backend responde salud y rutas principales
- los cuatro roles pueden iniciar sesion
- superadmin puede gestionar inquilinos
- admin, recepcionista y cliente completan sus flujos base
- las reglas criticas de reserva y pago se cumplen

## 7. Credenciales demo sugeridas

- `admin@saashotel.pe / superadmin123`
- `admin@premier.pe / admin123`
- `recepcion@premier.pe / recep123`
- `maria@example.com / cliente123`
