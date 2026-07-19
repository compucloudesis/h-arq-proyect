BEGIN;

SET search_path TO hotel_mvp, public;

DELETE FROM pagos;
DELETE FROM reserva_habitaciones;
DELETE FROM reservas;
DELETE FROM metodos_pago;
DELETE FROM habitaciones;
DELETE FROM tipos_habitacion;
DELETE FROM clientes;
DELETE FROM usuario_roles;
DELETE FROM usuarios_inquilino;
DELETE FROM suscripciones;
DELETE FROM sedes;
DELETE FROM inquilinos;

DELETE FROM usuarios
WHERE correo IN (
  'admin@saashotel.pe',
  'admin@premier.pe',
  'recepcion@premier.pe',
  'maria@example.com',
  'ninarodrigo7@gmail.com',
  'julia@hotelnorte.pe'
)
OR es_superadministrador = FALSE;

SELECT setval('secuencia_codigo_reserva', 1, false);
SELECT setval('secuencia_codigo_pago', 1, false);

COMMIT;
