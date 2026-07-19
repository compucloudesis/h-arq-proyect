import { createServer } from "node:http";
import { pool, withTenant } from "./src/config/db.js";
import { DEFAULT_DB_NAME, PORT, TAX_RATE } from "./src/config/env.js";
import { getTenantContext, getTenantContextByCode, getTenantContextById } from "./src/services/tenant-service.js";
import { getBody, send } from "./src/utils/http.js";
import { getAuthUser, hashPassword, makeToken, publicUser, saveSession, verifyPassword } from "./src/utils/auth.js";
import { mapEmployeeRow, mapGuestRow, mapPaymentRow, mapReservationRow, mapRoomRow, toApiRole } from "./src/utils/mappers.js";
import {
  allowedPaymentStatuses,
  allowedPublicRoles,
  allowedReservationStatuses,
  allowedRoomStatuses,
  canWrite,
  collections,
  formatIsoDate,
  isValidDate,
  isValidEmail,
  normalizePaymentStatus,
  normalizeReservationStatus,
  normalizeRoomStatus,
  reservationOverlaps,
  validateRequired,
  writeMethods,
} from "./src/utils/validation.js";

const contacts = [];

async function findAuthCandidate(email, tenantId = null) {
  const { rows } = await pool.query(
    `
      SELECT u.id,
             u.correo,
             u.hash_contrasena,
             u.nombres,
             u.apellidos,
             u.telefono,
             u.numero_documento,
             u.estado,
             u.fecha_creacion,
             u.es_superadministrador,
             ui.inquilino_id,
             ui.sede_principal_id,
             COALESCE(r.codigo, CASE WHEN u.es_superadministrador THEN 'SUPERADMINISTRADOR' ELSE 'USUARIO_FINAL' END) AS rol_codigo
        FROM hotel_mvp.usuarios u
         LEFT JOIN hotel_mvp.usuarios_inquilino ui
           ON ui.usuario_id = u.id
          AND ($2::uuid IS NULL OR ui.inquilino_id = $2)
         LEFT JOIN hotel_mvp.usuario_roles ur
           ON ur.usuario_id = u.id
          AND ur.inquilino_id = ui.inquilino_id
        LEFT JOIN hotel_mvp.roles r
          ON r.id = ur.rol_id
       WHERE LOWER(u.correo) = LOWER($1)
         AND (($2::uuid IS NULL AND (ui.inquilino_id IS NOT NULL OR u.es_superadministrador = TRUE)) OR ui.inquilino_id = $2 OR u.es_superadministrador = TRUE)
       ORDER BY CASE COALESCE(r.codigo, '')
                  WHEN 'SUPERADMINISTRADOR' THEN 1
                  WHEN 'ADMINISTRADOR_INQUILINO' THEN 2
                  WHEN 'RECEPCIONISTA' THEN 3
                  ELSE 4
                END
       LIMIT 1
    `,
    [email, tenantId]
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    email: row.correo,
    passwordHash: row.hash_contrasena,
    name: row.nombres,
    lastName: row.apellidos,
    phone: row.telefono,
    dni: row.numero_documento,
    status: row.estado,
    createdAt: row.fecha_creacion,
    tenantId: row.inquilino_id || tenantId,
    propertyId: row.sede_principal_id || null,
    roleCode: row.rol_codigo,
    role: toApiRole(row.rol_codigo, row.es_superadministrador),
  };
}

async function getCustomerForUser(client, user, tenantId) {
  const { rows } = await client.query(
    `
      SELECT id,
             nombres,
             apellidos,
             correo,
             numero_documento,
             telefono,
             nacionalidad,
             estado,
             fecha_creacion
        FROM hotel_mvp.clientes
       WHERE inquilino_id = $4
         AND (
           usuario_id = $1
           OR LOWER(COALESCE(correo, '')) = LOWER($2)
           OR numero_documento = $3
         )
       ORDER BY CASE WHEN usuario_id = $1 THEN 1 ELSE 2 END
       LIMIT 1
    `,
    [user.id, user.email, user.dni, tenantId]
  );
  return rows[0] || null;
}

async function listRooms(client, tenantId) {
  const { rows } = await client.query(`
    SELECT numero, nombre, tipo, capacidad, precio, piso, estado, amenidades, imagen, descripcion
      FROM hotel_mvp.resumen_habitaciones
     WHERE inquilino_id = $1
     ORDER BY numero::INTEGER
  `, [tenantId]);
  return rows.map(mapRoomRow);
}

async function findRoomByApiId(client, apiId, tenantId) {
  const roomNumber = Number(apiId);
  if (!Number.isInteger(roomNumber)) return null;
  const { rows } = await client.query(
    `
      SELECT h.id,
             h.numero,
             h.piso,
             h.estado,
             h.sede_id,
             h.tipo_habitacion_id,
             th.nombre,
             th.tipo,
             th.capacidad,
             th.precio_base,
             th.amenidades,
             th.imagen_principal_url,
             th.descripcion
        FROM hotel_mvp.habitaciones h
        JOIN hotel_mvp.tipos_habitacion th
          ON th.id = h.tipo_habitacion_id
       WHERE h.inquilino_id = $2
         AND h.numero = $1::TEXT
       LIMIT 1
    `,
    [String(roomNumber), tenantId]
  );
  return rows[0] || null;
}

async function listGuests(client, tenantId) {
  const { rows } = await client.query(`
    SELECT id, nombre_completo, correo, telefono, tipo_documento, numero_documento, nacionalidad,
           estado, fecha_creacion, cantidad_reservas, total_gastado
      FROM hotel_mvp.resumen_clientes
     WHERE inquilino_id = $1
     ORDER BY fecha_creacion ASC
  `, [tenantId]);
  return rows.map(mapGuestRow);
}

async function findGuestByApiId(client, apiId, tenantId) {
  const dni = String(apiId || "");
  if (!dni) return null;
  const { rows } = await client.query(
    `
      SELECT c.id,
             c.nombres,
             c.apellidos,
             c.correo,
             c.telefono,
             c.numero_documento,
             c.nacionalidad,
             c.estado,
             c.fecha_creacion
        FROM hotel_mvp.clientes c
       WHERE c.inquilino_id = $2
         AND c.numero_documento = $1
       LIMIT 1
    `,
    [dni, tenantId]
  );
  return rows[0] || null;
}

async function listEmployees(client, tenantId) {
  const { rows } = await client.query(`
    SELECT u.id,
           u.nombres,
           u.apellidos,
           u.correo,
           u.telefono,
           u.numero_documento,
           u.fecha_creacion,
           ui.estado,
           r.codigo AS rol_codigo
      FROM hotel_mvp.usuarios u
      JOIN hotel_mvp.usuarios_inquilino ui
        ON ui.usuario_id = u.id
      JOIN hotel_mvp.usuario_roles ur
        ON ur.usuario_id = u.id
       AND ur.inquilino_id = ui.inquilino_id
      JOIN hotel_mvp.roles r
        ON r.id = ur.rol_id
     WHERE ui.inquilino_id = $1
       AND r.codigo IN ('ADMINISTRADOR_INQUILINO', 'RECEPCIONISTA')
     ORDER BY u.fecha_creacion ASC
  `, [tenantId]);
  return rows.map(mapEmployeeRow);
}

async function listReservations(client, tenantId) {
  const { rows } = await client.query(`
    SELECT rr.codigo_reserva, rr.estado, rr.fecha_entrada, rr.fecha_salida, rr.cantidad_huespedes,
           rr.total, rr.cliente, rr.habitacion_id, rr.nombre_habitacion, rr.numero_habitacion,
           rr.noches, rr.metodo_pago, r.fecha_creacion, c.numero_documento
      FROM hotel_mvp.resumen_reservas rr
      JOIN hotel_mvp.reservas r
        ON r.codigo_reserva = rr.codigo_reserva
      JOIN hotel_mvp.clientes c
        ON c.id = rr.cliente_id
     WHERE rr.inquilino_id = $1
     ORDER BY r.fecha_creacion DESC
  `, [tenantId]);
  return rows.map(mapReservationRow);
}

async function findReservationByCode(client, code, tenantId) {
  const { rows } = await client.query(
    `
      SELECT r.id,
             r.codigo_reserva,
             r.estado,
             r.fecha_entrada,
             r.fecha_salida,
             r.cantidad_huespedes,
             r.total,
             r.servicios_extra,
             r.observaciones,
             r.cliente_id,
             c.numero_documento,
             rr.habitacion_id,
             rr.tipo_habitacion_id,
             h.numero AS numero_habitacion,
             th.capacidad,
             th.nombre,
             th.precio_base
        FROM hotel_mvp.reservas r
        JOIN hotel_mvp.clientes c
          ON c.id = r.cliente_id
        JOIN hotel_mvp.reserva_habitaciones rr
          ON rr.reserva_id = r.id
        JOIN hotel_mvp.habitaciones h
          ON h.id = rr.habitacion_id
        JOIN hotel_mvp.tipos_habitacion th
          ON th.id = rr.tipo_habitacion_id
        WHERE r.inquilino_id = $2
          AND r.codigo_reserva = $1
        LIMIT 1
    `,
    [code, tenantId]
  );
  return rows[0] || null;
}

async function listPayments(client, tenantId) {
  const { rows } = await client.query(`
    SELECT codigo_pago, codigo_reserva, cliente, monto, detalle_metodo, estado, fecha_operacion
      FROM hotel_mvp.resumen_pagos
     WHERE inquilino_id = $1
     ORDER BY fecha_operacion DESC, codigo_pago DESC
  `, [tenantId]);
  return rows.map(mapPaymentRow);
}

async function syncRoomStatus(client, habitacionId) {
  const room = await client.query(
    `SELECT estado FROM hotel_mvp.habitaciones WHERE id = $1 LIMIT 1`,
    [habitacionId]
  );
  if (!room.rows[0] || room.rows[0].estado === "mantenimiento") return;

  const { rows } = await client.query(
    `
      SELECT r.estado
        FROM hotel_mvp.reserva_habitaciones rh
        JOIN hotel_mvp.reservas r
          ON r.id = rh.reserva_id
       WHERE rh.habitacion_id = $1
         AND r.estado IN ('pendiente', 'confirmada', 'en_curso')
       ORDER BY CASE r.estado
                  WHEN 'en_curso' THEN 1
                  WHEN 'confirmada' THEN 2
                  ELSE 3
                END,
                r.fecha_entrada ASC
       LIMIT 1
    `,
    [habitacionId]
  );

  const nextStatus = rows[0]?.estado === "en_curso"
    ? "ocupada"
    : rows[0]
      ? "reservada"
      : "disponible";

  await client.query(`UPDATE hotel_mvp.habitaciones SET estado = $2 WHERE id = $1`, [habitacionId, nextStatus]);
}

function calculateReservationTotal(room, nights, services) {
  const base = Number(room.precio_base) * nights;
  const extras = (services.desayuno ? 15 * nights : 0) + (services.lavanderia ? 25 : 0) + (services.transporte ? 50 : 0);
  return Math.round((base + extras) * (1 + TAX_RATE));
}

function calculateNightsFromDates(checkIn, checkOut) {
  return Math.max(1, Math.round((new Date(`${checkOut}T00:00:00`).getTime() - new Date(`${checkIn}T00:00:00`).getTime()) / 86400000));
}

async function validateReservationBody(client, tenantId, body, existingCode = null) {
  const required = validateRequired(body, ["roomId", "checkIn", "checkOut", "guests"]);
  if (required) return { error: required };
  if (!isValidDate(body.checkIn) || !isValidDate(body.checkOut)) return { error: "Fechas invalidas" };
  if (body.checkOut <= body.checkIn) return { error: "El check-out debe ser posterior al check-in" };

  const room = await findRoomByApiId(client, body.roomId, tenantId);
  if (!room) return { error: "Habitacion no encontrada" };
  if (room.estado === "mantenimiento") return { error: "La habitacion esta en mantenimiento" };

  const guests = Number(body.guests);
  const nights = calculateNightsFromDates(body.checkIn, body.checkOut);
  if (!Number.isInteger(guests) || guests < 1) return { error: "Cantidad de huespedes invalida" };
  if (guests > Number(room.capacidad)) return { error: "La habitacion no tiene capacidad suficiente" };

  const status = normalizeReservationStatus(body.status);
  if (!allowedReservationStatuses.has(status)) return { error: "Estado de reserva invalido" };

  const { rows } = await client.query(
    `
      SELECT r.codigo_reserva, r.fecha_entrada, r.fecha_salida, r.estado
        FROM hotel_mvp.reserva_habitaciones rh
        JOIN hotel_mvp.reservas r
          ON r.id = rh.reserva_id
       WHERE rh.habitacion_id = $1
         AND r.estado <> 'cancelada'
         AND ($2::TEXT IS NULL OR r.codigo_reserva <> $2)
    `,
    [room.id, existingCode]
  );

  const hasOverlap = rows.some((reservation) => reservationOverlaps(body.checkIn, body.checkOut, reservation.fecha_entrada, reservation.fecha_salida));
  if (hasOverlap) return { error: "La habitacion no esta disponible en esas fechas" };

  return {
    room,
    nights,
    status,
    total: calculateReservationTotal(room, nights, body.services || {}),
  };
}

async function validateReservationPatchBody(client, tenantId, reservation, body) {
  const nextStatus = normalizeReservationStatus(body.status ?? reservation.estado);
  if (!allowedReservationStatuses.has(nextStatus)) {
    return { error: "Estado de reserva invalido" };
  }

  const changesAffectStay = ["roomId", "checkIn", "checkOut", "guests", "services"].some((key) => key in body);
  if (!changesAffectStay) {
    return { status: nextStatus };
  }

  const nextPayload = {
    roomId: body.roomId ?? Number(reservation.numero_habitacion),
    checkIn: body.checkIn ?? reservation.fecha_entrada,
    checkOut: body.checkOut ?? reservation.fecha_salida,
    guests: body.guests ?? reservation.cantidad_huespedes,
    status: nextStatus,
    services: body.services ?? reservation.servicios_extra ?? {},
  };

  const validation = await validateReservationBody(client, tenantId, nextPayload, reservation.codigo_reserva);
  if (validation.error) return validation;
  return { ...validation, status: nextStatus, nextPayload };
}

function validateRoomBody(body) {
  const required = validateRequired(body, ["number", "name", "type", "capacity", "price", "floor", "status"]);
  if (required) return required;
  const status = normalizeRoomStatus(body.status);
  if (!allowedRoomStatuses.has(status)) return "Estado de habitacion invalido";
  if (Number(body.capacity) < 1 || Number(body.price) < 0) return "Capacidad o precio invalido";
  return null;
}

function isTransitionAllowed(currentStatus, nextStatus) {
  if (currentStatus === nextStatus) return true;
  const allowedTransitions = {
    pendiente: new Set(["confirmada", "cancelada"]),
    confirmada: new Set(["en_curso", "cancelada"]),
    en_curso: new Set(["finalizada"]),
    finalizada: new Set([]),
    cancelada: new Set([]),
  };
  return allowedTransitions[currentStatus]?.has(nextStatus) || false;
}

async function getReservationPaymentsSummary(client, reservationId) {
  const { rows } = await client.query(
    `
      SELECT
        COALESCE(SUM(monto) FILTER (WHERE estado = 'completado'), 0)::NUMERIC AS total_completado,
        COUNT(*) FILTER (WHERE estado = 'pendiente')::INT AS pagos_pendientes,
        COUNT(*) FILTER (WHERE estado = 'completado')::INT AS pagos_completados
      FROM hotel_mvp.pagos
      WHERE reserva_id = $1
    `,
    [reservationId]
  );
  return rows[0];
}

async function validateReservationStatusChange(client, reservation, nextStatus, body = {}) {
  const currentStatus = reservation.estado;
  if (!isTransitionAllowed(currentStatus, nextStatus)) {
    return `No se puede cambiar la reserva de ${currentStatus} a ${nextStatus}`;
  }

  if (nextStatus === "cancelada") {
    const payments = await getReservationPaymentsSummary(client, reservation.id);
    if (Number(payments.total_completado || 0) > 0) {
      return "No se puede cancelar una reserva con pagos completados. Registra un reembolso o ajusta el pago primero";
    }
  }

  if (nextStatus === "en_curso") {
    const today = new Date().toISOString().slice(0, 10);
    if (today < reservation.fecha_entrada) {
      return "No se puede hacer check-in antes de la fecha de entrada";
    }
  }

  if (nextStatus === "finalizada") {
    const today = new Date().toISOString().slice(0, 10);
    if (today < reservation.fecha_entrada) {
      return "No se puede hacer check-out antes de la fecha de entrada";
    }
  }

  return null;
}

async function handleAuth(req, res, parts, tenant) {
  if (req.method === "POST" && parts[1] === "login") {
    const body = await getBody(req);
    const user = await findAuthCandidate(body.email, tenant?.inquilino_id || null);
    if (!user || !verifyPassword(user, body.password)) {
      return send(res, 401, { error: "Credenciales incorrectas" });
    }
    const token = makeToken(user);
      const sessionUser = {
        ...user,
      tenantId: user.tenantId || tenant?.inquilino_id || null,
      propertyId: user.propertyId || tenant?.sede_id || null,
    };
    saveSession(token, sessionUser);
    return send(res, 200, { token, user: publicUser(sessionUser) });
  }

  if (req.method === "POST" && parts[1] === "register") {
    const body = await getBody(req);
    const error = validateRequired(body, ["name", "lastName", "dni", "phone", "email", "password"]);
    if (error) return send(res, 400, { error });
    if (!isValidEmail(body.email)) return send(res, 400, { error: "Correo invalido" });
    if (String(body.password).length < 6) return send(res, 400, { error: "La contrasena debe tener al menos 6 caracteres" });

    const { stored } = hashPassword(body.password);

      if (!tenant?.inquilino_id) {
        return send(res, 400, { error: "Debes indicar un tenant valido para el registro" });
      }

      const created = await withTenant(tenant.inquilino_id, null, async (client) => {
      const duplicateEmail = await client.query(
        `
          SELECT 1
          FROM hotel_mvp.usuarios u
          JOIN hotel_mvp.usuarios_inquilino ui ON ui.usuario_id = u.id
          WHERE ui.inquilino_id = $1
            AND LOWER(u.correo) = LOWER($2)
          LIMIT 1
        `,
        [tenant.inquilino_id, body.email]
      );
      if (duplicateEmail.rows[0]) {
        throw new Error("El correo ya esta registrado");
      }

      const duplicateDni = await client.query(`SELECT 1 FROM hotel_mvp.clientes WHERE inquilino_id = $1 AND numero_documento = $2 LIMIT 1`, [tenant.inquilino_id, body.dni]);
      if (duplicateDni.rows[0]) {
        throw new Error("El DNI ya esta registrado");
      }

      const userInsert = await client.query(
        `
          INSERT INTO hotel_mvp.usuarios (
            correo, hash_contrasena, nombres, apellidos, telefono,
            tipo_documento, numero_documento, estado, correo_verificado_en
          )
          VALUES ($1, $2, $3, $4, $5, 'DNI', $6, 'activo', NOW())
          RETURNING id, correo, nombres, apellidos, telefono, numero_documento, estado, fecha_creacion
        `,
        [body.email, stored, body.name, body.lastName, body.phone, body.dni]
      );
      const user = userInsert.rows[0];

      await client.query(
        `
          INSERT INTO hotel_mvp.usuarios_inquilino (inquilino_id, usuario_id, sede_principal_id, estado)
          VALUES ($1, $2, $3, 'activo')
        `,
        [tenant.inquilino_id, user.id, tenant.sede_id]
      );

      await client.query(
        `
          INSERT INTO hotel_mvp.clientes (
            inquilino_id, usuario_id, nombres, apellidos, correo,
            telefono, tipo_documento, numero_documento, nacionalidad, estado
          )
          VALUES ($1, $2, $3, $4, $5, $6, 'DNI', $7, $8, 'activo')
        `,
        [tenant.inquilino_id, user.id, body.name, body.lastName, body.email, body.phone, body.dni, body.nationality || "Peruana"]
      );

      await client.query(
        `
          INSERT INTO hotel_mvp.usuario_roles (inquilino_id, usuario_id, rol_id, sede_id)
          SELECT $1, $2, id, $3
            FROM hotel_mvp.roles
           WHERE codigo = 'USUARIO_FINAL'
        `,
        [tenant.inquilino_id, user.id, tenant.sede_id]
      );

      return {
        id: user.numero_documento,
        name: user.nombres,
        lastName: user.apellidos,
        dni: user.numero_documento,
        phone: user.telefono,
        email: user.correo,
        role: allowedPublicRoles.has(body.role) ? body.role : "cliente",
        status: user.estado,
        createdAt: user.fecha_creacion,
      };
    });

    return send(res, 201, { user: created });
  }

  return send(res, 404, { error: "Ruta de autenticacion no encontrada" });
}

async function handleRooms(req, res, id, tenant, user) {
  return withTenant(tenant.inquilino_id, user?.id || null, async (client) => {
    if (req.method === "GET" && !id) {
      return send(res, 200, await listRooms(client, tenant.inquilino_id));
    }

    const room = id ? await findRoomByApiId(client, id, tenant.inquilino_id) : null;

    if (req.method === "GET" && id) {
      if (!room) return send(res, 404, { error: "Registro no encontrado" });
      return send(res, 200, mapRoomRow({
        numero: room.numero,
        nombre: room.nombre,
        tipo: room.tipo,
        capacidad: room.capacidad,
        precio: room.precio_base,
        piso: room.piso,
        estado: room.estado,
        amenidades: room.amenidades,
        imagen: room.imagen_principal_url,
        descripcion: room.descripcion,
      }));
    }

    if (req.method === "POST") {
      const body = await getBody(req);
      const error = validateRoomBody(body);
      if (error) return send(res, 400, { error });

      const existing = await findRoomByApiId(client, body.number, tenant.inquilino_id);
      if (existing) return send(res, 409, { error: "Ya existe una habitacion con ese numero" });

      const typeCode = `TIPO-${String(body.number)}`;
      const typeInsert = await client.query(
        `
          INSERT INTO hotel_mvp.tipos_habitacion (
            inquilino_id, sede_id, codigo, nombre, tipo, descripcion,
            capacidad, precio_base, amenidades, imagen_principal_url, imagenes
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11::jsonb)
          RETURNING id
        `,
        [
          tenant.inquilino_id,
          tenant.sede_id,
          typeCode,
          body.name,
          body.type,
          body.description || "",
          Number(body.capacity),
          Number(body.price),
          JSON.stringify(body.amenities || []),
          body.image || "",
          JSON.stringify(body.image ? [body.image] : []),
        ]
      );

      await client.query(
        `
          INSERT INTO hotel_mvp.habitaciones (
            inquilino_id, sede_id, tipo_habitacion_id, numero, piso, estado, notas
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7)
        `,
        [tenant.inquilino_id, tenant.sede_id, typeInsert.rows[0].id, String(body.number), String(body.floor), normalizeRoomStatus(body.status), body.description || null]
      );

      const created = await findRoomByApiId(client, body.number, tenant.inquilino_id);
      return send(res, 201, mapRoomRow({
        numero: created.numero,
        nombre: created.nombre,
        tipo: created.tipo,
        capacidad: created.capacidad,
        precio: created.precio_base,
        piso: created.piso,
        estado: created.estado,
        amenidades: created.amenidades,
        imagen: created.imagen_principal_url,
        descripcion: created.descripcion,
      }));
    }

    if ((req.method === "PUT" || req.method === "PATCH") && id) {
      if (!room) return send(res, 404, { error: "Registro no encontrado" });
      const body = await getBody(req);
      const nextRoom = {
        number: body.number ?? Number(room.numero),
        name: body.name ?? room.nombre,
        type: body.type ?? room.tipo,
        capacity: body.capacity ?? room.capacidad,
        price: body.price ?? room.precio_base,
        floor: body.floor ?? room.piso,
        status: body.status ?? room.estado,
      };
      const error = validateRoomBody(nextRoom);
      if (error) return send(res, 400, { error });

      if (String(nextRoom.number) !== String(room.numero)) {
        const duplicate = await findRoomByApiId(client, nextRoom.number, tenant.inquilino_id);
        if (duplicate) return send(res, 409, { error: "Ya existe una habitacion con ese numero" });
      }

      await client.query(
        `
          UPDATE hotel_mvp.tipos_habitacion
             SET nombre = $2,
                 tipo = $3,
                 descripcion = $4,
                 capacidad = $5,
                 precio_base = $6,
                 amenidades = $7::jsonb,
                 imagen_principal_url = $8,
                 imagenes = $9::jsonb
           WHERE id = $1
        `,
        [
          room.tipo_habitacion_id,
          nextRoom.name,
          nextRoom.type,
          body.description ?? room.descripcion ?? "",
          Number(nextRoom.capacity),
          Number(nextRoom.price),
          JSON.stringify(body.amenities ?? room.amenidades ?? []),
          body.image ?? room.imagen_principal_url ?? "",
          JSON.stringify(body.image ? [body.image] : room.imagen_principal_url ? [room.imagen_principal_url] : []),
        ]
      );

      await client.query(
        `
          UPDATE hotel_mvp.habitaciones
             SET numero = $2,
                 piso = $3,
                 estado = $4,
                 notas = $5
           WHERE id = $1
        `,
        [room.id, String(nextRoom.number), String(nextRoom.floor), normalizeRoomStatus(nextRoom.status), body.description ?? room.descripcion ?? null]
      );

      const updated = await findRoomByApiId(client, nextRoom.number, tenant.inquilino_id);
      return send(res, 200, mapRoomRow({
        numero: updated.numero,
        nombre: updated.nombre,
        tipo: updated.tipo,
        capacidad: updated.capacidad,
        precio: updated.precio_base,
        piso: updated.piso,
        estado: updated.estado,
        amenidades: updated.amenidades,
        imagen: updated.imagen_principal_url,
        descripcion: updated.descripcion,
      }));
    }

    if (req.method === "DELETE" && id) {
      if (!room) return send(res, 404, { error: "Registro no encontrado" });
      const hasReservations = await client.query(
        `SELECT 1 FROM hotel_mvp.reserva_habitaciones WHERE habitacion_id = $1 LIMIT 1`,
        [room.id]
      );
      if (hasReservations.rows[0]) {
        return send(res, 400, { error: "No se puede eliminar una habitacion con reservas asociadas" });
      }
      await client.query(`DELETE FROM hotel_mvp.habitaciones WHERE id = $1`, [room.id]);
      await client.query(`DELETE FROM hotel_mvp.tipos_habitacion WHERE id = $1`, [room.tipo_habitacion_id]);
      return send(res, 200, { id: Number(room.numero) });
    }

    return send(res, 405, { error: "Metodo no permitido" });
  });
}

async function handleGuests(req, res, id, tenant, user) {
  return withTenant(tenant.inquilino_id, user?.id || null, async (client) => {
    if (req.method === "GET" && !id) {
      return send(res, 200, await listGuests(client, tenant.inquilino_id));
    }

    const guest = id ? await findGuestByApiId(client, id, tenant.inquilino_id) : null;

    if (req.method === "GET" && id) {
      if (!guest) return send(res, 404, { error: "Registro no encontrado" });
      return send(res, 200, mapGuestRow({
        numero_documento: guest.numero_documento,
        nombre_completo: `${guest.nombres} ${guest.apellidos}`.trim(),
        correo: guest.correo,
        telefono: guest.telefono,
        nacionalidad: guest.nacionalidad,
        estado: guest.estado,
        fecha_creacion: guest.fecha_creacion,
        cantidad_reservas: 0,
        total_gastado: 0,
      }));
    }

    if (req.method === "POST") {
      const body = await getBody(req);
      const error = validateRequired(body, ["name", "dni", "email", "phone"]);
      if (error) return send(res, 400, { error });
      if (!isValidEmail(body.email)) return send(res, 400, { error: "Correo invalido" });

      const duplicate = await client.query(
        `SELECT 1 FROM hotel_mvp.clientes WHERE numero_documento = $1 OR LOWER(correo) = LOWER($2) LIMIT 1`,
        [body.dni, body.email]
      );
      if (duplicate.rows[0]) return send(res, 409, { error: "El huesped ya existe" });

      const [nombres, ...rest] = String(body.name).trim().split(/\s+/);
      const apellidos = rest.join(" ") || "-";

      await client.query(
        `
          INSERT INTO hotel_mvp.clientes (
            inquilino_id, nombres, apellidos, correo, telefono,
            tipo_documento, numero_documento, nacionalidad, estado
          )
          VALUES ($1, $2, $3, $4, $5, 'DNI', $6, $7, $8)
        `,
        [tenant.inquilino_id, nombres, apellidos, body.email, body.phone, body.dni, body.nationality || "Peruana", body.status || "activo"]
      );

      const created = await findGuestByApiId(client, body.dni, tenant.inquilino_id);
      return send(res, 201, mapGuestRow({
        numero_documento: created.numero_documento,
        nombre_completo: `${created.nombres} ${created.apellidos}`.trim(),
        correo: created.correo,
        telefono: created.telefono,
        nacionalidad: created.nacionalidad,
        estado: created.estado,
        fecha_creacion: created.fecha_creacion,
        cantidad_reservas: 0,
        total_gastado: 0,
      }));
    }

    return send(res, 405, { error: "Metodo no permitido" });
  });
}

async function handleEmployees(req, res, id, tenant, user) {
  return withTenant(tenant.inquilino_id, user?.id || null, async (client) => {
    if (req.method === "GET" && !id) {
      return send(res, 200, await listEmployees(client, tenant.inquilino_id));
    }

    if (req.method === "POST") {
      const body = await getBody(req);
      const error = validateRequired(body, ["name", "role", "email", "phone", "status"]);
      if (error) return send(res, 400, { error });
      if (!isValidEmail(body.email)) return send(res, 400, { error: "Correo invalido" });

      const [nombres, ...rest] = String(body.name).trim().split(/\s+/);
      const apellidos = rest.join(" ") || "-";
      const roleCode = body.role === "Administrador" ? "ADMINISTRADOR_INQUILINO" : "RECEPCIONISTA";
      const generatedDni = String(Date.now()).slice(-8);
      const { stored } = hashPassword(`temporal-${generatedDni}`);

      const created = await client.query(
        `
          INSERT INTO hotel_mvp.usuarios (
            correo, hash_contrasena, nombres, apellidos, telefono,
            tipo_documento, numero_documento, estado, correo_verificado_en
          )
          VALUES ($1, $2, $3, $4, $5, 'DNI', $6, $7, NOW())
          RETURNING id, correo, nombres, apellidos, telefono, numero_documento, estado, fecha_creacion
        `,
        [body.email, stored, nombres, apellidos, body.phone, generatedDni, body.status]
      );
      const createdUser = created.rows[0];

      await client.query(
        `INSERT INTO hotel_mvp.usuarios_inquilino (inquilino_id, usuario_id, sede_principal_id, estado) VALUES ($1, $2, $3, $4)`,
        [tenant.inquilino_id, createdUser.id, tenant.sede_id, body.status]
      );
      await client.query(
        `
          INSERT INTO hotel_mvp.usuario_roles (inquilino_id, usuario_id, rol_id, sede_id)
          SELECT $1, $2, id, $3 FROM hotel_mvp.roles WHERE codigo = $4
        `,
        [tenant.inquilino_id, createdUser.id, tenant.sede_id, roleCode]
      );

      return send(res, 201, mapEmployeeRow({ ...createdUser, rol_codigo: roleCode }));
    }

    if (req.method === "DELETE" && id) {
      const employee = await client.query(
        `SELECT id FROM hotel_mvp.usuarios WHERE numero_documento = $1 LIMIT 1`,
        [String(id)]
      );
      if (!employee.rows[0]) return send(res, 404, { error: "Registro no encontrado" });
      const employeeId = employee.rows[0].id;
      await client.query(`DELETE FROM hotel_mvp.usuario_roles WHERE usuario_id = $1 AND inquilino_id = $2`, [employeeId, tenant.inquilino_id]);
      await client.query(`DELETE FROM hotel_mvp.usuarios_inquilino WHERE usuario_id = $1 AND inquilino_id = $2`, [employeeId, tenant.inquilino_id]);
      await client.query(`DELETE FROM hotel_mvp.usuarios WHERE id = $1`, [employeeId]);
      return send(res, 200, { id: Number(id) });
    }

    return send(res, 405, { error: "Metodo no permitido" });
  });
}

async function handleReservations(req, res, id, tenant, user) {
  return withTenant(tenant.inquilino_id, user?.id || null, async (client) => {
    if (req.method === "GET" && !id) {
      return send(res, 200, await listReservations(client, tenant.inquilino_id));
    }

    const reservation = id ? await findReservationByCode(client, id, tenant.inquilino_id) : null;

    if (req.method === "GET" && id) {
      if (!reservation) return send(res, 404, { error: "Registro no encontrado" });
      const payments = await client.query(
        `SELECT detalle_metodo FROM hotel_mvp.pagos WHERE reserva_id = $1 ORDER BY fecha_creacion DESC LIMIT 1`,
        [reservation.id]
      );
      return send(res, 200, {
        id: reservation.codigo_reserva,
        guestId: Number(reservation.numero_documento),
        guest: null,
        roomId: Number(reservation.numero_habitacion),
        room: `${reservation.nombre} ${reservation.numero_habitacion}`,
        checkIn: formatIsoDate(reservation.fecha_entrada),
        checkOut: formatIsoDate(reservation.fecha_salida),
        nights: calculateNightsFromDates(formatIsoDate(reservation.fecha_entrada), formatIsoDate(reservation.fecha_salida)),
        guests: Number(reservation.cantidad_huespedes),
        total: Number(reservation.total),
        status: reservation.estado,
        method: payments.rows[0]?.detalle_metodo || "Pago en recepcion",
      });
    }

    if (req.method === "POST") {
      const body = await getBody(req);
      const validation = await validateReservationBody(client, tenant.inquilino_id, body);
      if (validation.error) return send(res, 400, { error: validation.error });

      let guest = null;
      if (user?.role === "cliente") {
        guest = await getCustomerForUser(client, user, tenant.inquilino_id);
      } else if (body.guestId) {
        guest = await findGuestByApiId(client, body.guestId, tenant.inquilino_id);
      }
      if (!guest) return send(res, 400, { error: "Huesped no encontrado" });

      const reservationInsert = await client.query(
        `
          INSERT INTO hotel_mvp.reservas (
            inquilino_id, sede_id, cliente_id, estado, origen, fecha_entrada,
            fecha_salida, cantidad_huespedes, subtotal, impuestos, total,
            servicios_extra, observaciones, creada_por,
            confirmada_en, inicio_estadia_en, cancelada_en
          )
          VALUES (
            $1, $2, $3, $4::hotel_mvp.estado_reserva, 'web', $5, $6, $7, $8, $9, $10,
            $11::jsonb, $12, $13,
            CASE WHEN $4::text = 'confirmada' THEN NOW() ELSE NULL END,
            CASE WHEN $4::text = 'en_curso' THEN NOW() ELSE NULL END,
            CASE WHEN $4::text = 'cancelada' THEN NOW() ELSE NULL END
          )
          RETURNING id, codigo_reserva, fecha_creacion
        `,
        [
          tenant.inquilino_id,
          tenant.sede_id,
          guest.id,
          validation.status,
          body.checkIn,
          body.checkOut,
          Number(body.guests),
          Number(validation.total) / (1 + TAX_RATE),
          Number(validation.total) - Number(validation.total) / (1 + TAX_RATE),
          validation.total,
          JSON.stringify(body.services || {}),
          body.observaciones || null,
          user?.id || null,
        ]
      );
      const createdReservation = reservationInsert.rows[0];

      await client.query(
        `
          INSERT INTO hotel_mvp.reserva_habitaciones (
            inquilino_id, reserva_id, habitacion_id, tipo_habitacion_id,
            tarifa_noche, noches, cantidad_huespedes, subtotal
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        `,
        [
          tenant.inquilino_id,
          createdReservation.id,
          validation.room.id,
          validation.room.tipo_habitacion_id,
          Number(validation.room.precio_base),
          validation.nights,
          Number(body.guests),
          Number(validation.room.precio_base) * validation.nights,
        ]
      );

      await syncRoomStatus(client, validation.room.id);
      const saved = await findReservationByCode(client, createdReservation.codigo_reserva, tenant.inquilino_id);
      return send(res, 201, {
        id: saved.codigo_reserva,
        guestId: Number(saved.numero_documento),
        guest: `${guest.nombres} ${guest.apellidos}`.trim(),
        roomId: Number(saved.numero_habitacion),
        room: `${saved.nombre} ${saved.numero_habitacion}`,
        checkIn: formatIsoDate(saved.fecha_entrada),
        checkOut: formatIsoDate(saved.fecha_salida),
        nights: validation.nights,
        guests: Number(saved.cantidad_huespedes),
        total: Number(saved.total),
        status: saved.estado,
        createdAt: createdReservation.fecha_creacion,
      });
    }

    if ((req.method === "PUT" || req.method === "PATCH") && id) {
      if (!reservation) return send(res, 404, { error: "Registro no encontrado" });
      const body = await getBody(req);

      const validation = await validateReservationPatchBody(client, tenant.inquilino_id, reservation, body);
      if (validation.error) return send(res, 400, { error: validation.error });

      const nextPayload = validation.nextPayload || {
        roomId: Number(reservation.numero_habitacion),
        checkIn: reservation.fecha_entrada,
        checkOut: reservation.fecha_salida,
        guests: reservation.cantidad_huespedes,
        services: reservation.servicios_extra ?? {},
      };
      const nextStatus = validation.status;
      const statusError = await validateReservationStatusChange(client, reservation, nextStatus, body);
      if (statusError) return send(res, 400, { error: statusError });

      const previousRoomId = reservation.habitacion_id;
      await client.query(
        `
          UPDATE hotel_mvp.reservas
             SET estado = $2::hotel_mvp.estado_reserva,
                 fecha_entrada = $3,
                 fecha_salida = $4,
                 cantidad_huespedes = $5,
                 subtotal = $6,
                 impuestos = $7,
                 total = $8,
                 servicios_extra = $9::jsonb,
                 observaciones = COALESCE($10, observaciones),
                 motivo_cancelacion = CASE WHEN $2::text = 'cancelada' THEN COALESCE($11, motivo_cancelacion) ELSE NULL END,
                 confirmada_en = CASE WHEN $2::text = 'confirmada' AND confirmada_en IS NULL THEN NOW() ELSE confirmada_en END,
                 inicio_estadia_en = CASE WHEN $2::text = 'en_curso' AND inicio_estadia_en IS NULL THEN NOW() ELSE inicio_estadia_en END,
                 fin_estadia_en = CASE WHEN $2::text = 'finalizada' AND fin_estadia_en IS NULL THEN NOW() ELSE fin_estadia_en END,
                 cancelada_en = CASE WHEN $2::text = 'cancelada' AND cancelada_en IS NULL THEN NOW() ELSE cancelada_en END
           WHERE id = $1
        `,
        [
          reservation.id,
          nextStatus,
          nextPayload.checkIn,
          nextPayload.checkOut,
          Number(nextPayload.guests),
          Number(validation.total ?? reservation.total) / (1 + TAX_RATE),
          Number(validation.total ?? reservation.total) - Number(validation.total ?? reservation.total) / (1 + TAX_RATE),
          Number(validation.total ?? reservation.total),
          JSON.stringify(nextPayload.services || {}),
          body.observaciones ?? null,
          body.motivoCancelacion ?? null,
        ]
      );

      const effectiveNights = validation.nights ?? calculateNightsFromDates(nextPayload.checkIn, nextPayload.checkOut);
      const effectiveRoomId = validation.room?.id ?? reservation.habitacion_id;

      if (validation.room) {
        await client.query(
          `
            UPDATE hotel_mvp.reserva_habitaciones
               SET habitacion_id = $2,
                   tipo_habitacion_id = $3,
                   tarifa_noche = $4,
                   noches = $5,
                   cantidad_huespedes = $6,
                   subtotal = $7
             WHERE reserva_id = $1
          `,
          [
            reservation.id,
            effectiveRoomId,
            validation.room.tipo_habitacion_id,
            Number(validation.room.precio_base),
            effectiveNights,
            Number(nextPayload.guests),
            Number(validation.room.precio_base) * effectiveNights,
          ]
        );
      }

      await syncRoomStatus(client, effectiveRoomId);
      if (previousRoomId !== effectiveRoomId) {
        await syncRoomStatus(client, previousRoomId);
      }

      const saved = await findReservationByCode(client, id, tenant.inquilino_id);
      return send(res, 200, {
        id: saved.codigo_reserva,
        guestId: Number(saved.numero_documento),
        roomId: Number(saved.numero_habitacion),
        room: `${saved.nombre} ${saved.numero_habitacion}`,
        checkIn: formatIsoDate(saved.fecha_entrada),
        checkOut: formatIsoDate(saved.fecha_salida),
        nights: effectiveNights,
        guests: Number(saved.cantidad_huespedes),
        total: Number(saved.total),
        status: saved.estado,
      });
    }

    if (req.method === "DELETE" && id) {
      if (!reservation) return send(res, 404, { error: "Registro no encontrado" });
      await client.query(`DELETE FROM hotel_mvp.reservas WHERE id = $1`, [reservation.id]);
      await syncRoomStatus(client, reservation.habitacion_id);
      return send(res, 200, { id });
    }

    return send(res, 405, { error: "Metodo no permitido" });
  });
}

async function handlePayments(req, res, id, tenant, user) {
  return withTenant(tenant.inquilino_id, user?.id || null, async (client) => {
    if (req.method === "GET" && !id) {
      return send(res, 200, await listPayments(client, tenant.inquilino_id));
    }

    if (req.method === "POST") {
      const body = await getBody(req);
      const error = validateRequired(body, ["reservationId", "amount", "method", "status"]);
      if (error) return send(res, 400, { error });
      const status = normalizePaymentStatus(body.status);
      if (!allowedPaymentStatuses.has(status)) return send(res, 400, { error: "Estado de pago invalido" });

      const reservation = await findReservationByCode(client, body.reservationId, tenant.inquilino_id);
      if (!reservation) return send(res, 400, { error: "Reserva no encontrada" });
      if (reservation.estado === "cancelada") {
        return send(res, 400, { error: "No se pueden registrar pagos para una reserva cancelada" });
      }

      const paymentSummary = await getReservationPaymentsSummary(client, reservation.id);
      const totalCompleted = Number(paymentSummary.total_completado || 0);
      const amount = Number(body.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        return send(res, 400, { error: "Monto invalido" });
      }
      if (status === "completado" && totalCompleted >= Number(reservation.total)) {
        return send(res, 400, { error: "La reserva ya se encuentra completamente pagada" });
      }
      if (status === "completado" && totalCompleted + amount > Number(reservation.total)) {
        return send(res, 400, { error: "El pago excede el total pendiente de la reserva" });
      }

      let methodId = null;
      const methodCode = String(body.method || "").toLowerCase();
      const methodLookup = await client.query(
        `SELECT id FROM hotel_mvp.metodos_pago WHERE codigo = $1 LIMIT 1`,
        [methodCode]
      );
      if (methodLookup.rows[0]) methodId = methodLookup.rows[0].id;

      const insert = await client.query(
        `
          INSERT INTO hotel_mvp.pagos (
            inquilino_id, sede_id, reserva_id, metodo_pago_id, estado,
            monto, detalle_metodo, pagado_en, notas, creado_por
          )
          VALUES ($1, $2, $3, $4, $5::hotel_mvp.estado_pago, $6, $7, CASE WHEN $5::text = 'completado' THEN NOW() ELSE NULL END, $8, $9)
          RETURNING codigo_pago, fecha_creacion
        `,
        [tenant.inquilino_id, tenant.sede_id, reservation.id, methodId, status, amount, body.method, body.notes || null, user?.id || null]
      );

      const payment = await client.query(
        `SELECT codigo_pago, codigo_reserva, cliente, monto, detalle_metodo, estado, fecha_operacion FROM hotel_mvp.resumen_pagos WHERE codigo_pago = $1`,
        [insert.rows[0].codigo_pago]
      );
      return send(res, 201, mapPaymentRow(payment.rows[0]));
    }

    return send(res, 405, { error: "Metodo no permitido" });
  });
}

async function handleContacts(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "Metodo no permitido" });
  const body = await getBody(req);
  const error = validateRequired(body, ["nombre", "email", "mensaje"]);
  if (error) return send(res, 400, { error });
  if (!isValidEmail(body.email)) return send(res, 400, { error: "Correo invalido" });
  const item = { ...body, id: contacts.length + 1, createdAt: new Date().toISOString() };
  contacts.push(item);
  return send(res, 201, item);
}

async function getPublicTenantBranding(tenantCode) {
  const { rows } = await pool.query(
    `
      SELECT codigo, nombre_comercial, configuracion
      FROM hotel_mvp.inquilinos
      WHERE codigo = $1
      LIMIT 1
    `,
    [tenantCode]
  );
  if (!rows[0]) throw new Error("Inquilino no encontrado");
  const branding = rows[0].configuracion?.branding || {};
  return {
    tenantCode: rows[0].codigo,
    nombrePublico: branding.nombre_publico || rows[0].nombre_comercial,
    ubicacionCorta: branding.ubicacion_corta || "Perú",
    heroTitulo: branding.hero_titulo || `Bienvenido a ${rows[0].nombre_comercial}`,
    heroSubtitulo: branding.hero_subtitulo || "Reserva tu estadía con una experiencia hotelera moderna.",
    descripcionCorta: branding.descripcion_corta || rows[0].nombre_comercial,
    direccionPublica: branding.direccion_publica || "",
    telefonoContacto: branding.telefono_contacto || "",
    correoContacto: branding.correo_contacto || "",
    footerTexto: branding.footer_texto || `© 2025 ${rows[0].nombre_comercial}. Todos los derechos reservados.`,
    logoLetra: branding.logo_letra || rows[0].nombre_comercial?.[0] || "H",
    logoTexto: branding.logo_texto || rows[0].nombre_comercial || "Hotel",
    colorPrimario: branding.color_primario || "#355C7D",
    colorSecundario: branding.color_secundario || "#C06C84",
    ventajas: Array.isArray(branding.ventajas) ? branding.ventajas : [],
    galeria: Array.isArray(branding.galeria) ? branding.galeria : [],
    testimonios: Array.isArray(branding.testimonios) ? branding.testimonios : [],
    ubicacionTitulo: branding.ubicacion_titulo || "¿Dónde estamos?",
    ubicacionDescripcion: branding.ubicacion_descripcion || "",
    imagenesHome: Array.isArray(branding.imagenes_home) ? branding.imagenes_home : [],
  };
}

function requireSuperadmin(res, user) {
  if (!user) {
    send(res, 401, { error: "Sesion requerida" });
    return false;
  }
  if (user.role !== "superadmin") {
    send(res, 403, { error: "Solo el superadministrador puede acceder a esta ruta" });
    return false;
  }
  return true;
}

async function getPlatformDashboard() {
  const [tenants, subscriptions, users] = await Promise.all([
    pool.query(`SELECT COUNT(*)::INT AS total, COUNT(*) FILTER (WHERE estado = 'activo')::INT AS activos FROM hotel_mvp.inquilinos`),
    pool.query(`SELECT COUNT(*)::INT AS total, COUNT(*) FILTER (WHERE estado = 'activa')::INT AS activas FROM hotel_mvp.suscripciones`),
    pool.query(`SELECT COUNT(*)::INT AS total FROM hotel_mvp.usuarios WHERE es_superadministrador = FALSE`),
  ]);
  return {
    inquilinosTotal: tenants.rows[0].total,
    inquilinosActivos: tenants.rows[0].activos,
    suscripcionesActivas: subscriptions.rows[0].activas,
    usuariosPlataforma: users.rows[0].total,
  };
}

async function listPlatformPlans() {
  const { rows } = await pool.query(`
    SELECT id, codigo, nombre, descripcion, precio_mensual, precio_anual, max_sedes, max_usuarios, max_habitaciones, activo
    FROM hotel_mvp.planes
    ORDER BY precio_mensual ASC, nombre ASC
  `);
  return rows;
}

async function listPlatformTenants() {
  const { rows } = await pool.query(`
    SELECT i.id,
           i.codigo,
           i.nombre_legal,
           i.nombre_comercial,
           i.correo,
           i.telefono,
           i.estado,
           i.fecha_creacion,
           p.nombre AS plan,
           p.codigo AS plan_codigo,
           s.nombre AS sede_principal,
           s.ciudad,
           admin.correo AS administrador_correo,
           admin.nombres || ' ' || admin.apellidos AS administrador_nombre
      FROM hotel_mvp.inquilinos i
      LEFT JOIN hotel_mvp.planes p ON p.id = i.plan_id
      LEFT JOIN hotel_mvp.sedes s ON s.inquilino_id = i.id AND s.es_principal = TRUE
      LEFT JOIN LATERAL (
        SELECT u.correo, u.nombres, u.apellidos
        FROM hotel_mvp.usuarios_inquilino ui
        JOIN hotel_mvp.usuario_roles ur ON ur.usuario_id = ui.usuario_id AND ur.inquilino_id = ui.inquilino_id
        JOIN hotel_mvp.roles r ON r.id = ur.rol_id AND r.codigo = 'ADMINISTRADOR_INQUILINO'
        JOIN hotel_mvp.usuarios u ON u.id = ui.usuario_id
        WHERE ui.inquilino_id = i.id
        ORDER BY ui.fecha_creacion ASC
        LIMIT 1
      ) admin ON TRUE
      ORDER BY i.fecha_creacion DESC
  `);
  return rows;
}

async function getPlatformTenantDetail(tenantId) {
  const { rows } = await pool.query(
    `
      SELECT i.id,
             i.codigo,
             i.nombre_legal,
             i.nombre_comercial,
             i.documento_fiscal,
             i.correo,
             i.telefono,
             i.estado,
             i.moneda_codigo,
             i.pais_codigo,
             i.zona_horaria,
             i.fecha_creacion,
             i.fecha_actualizacion,
             p.nombre AS plan,
             p.codigo AS plan_codigo,
             p.precio_mensual,
             p.precio_anual,
             s.nombre AS sede_principal,
             s.ciudad,
             s.region,
             s.direccion_linea1,
             s.hora_entrada,
             s.hora_salida,
             sub.estado AS suscripcion_estado,
             sub.ciclo_facturacion,
             sub.fecha_inicio,
             sub.fecha_siguiente_cobro,
             sub.monto,
             admin.correo AS administrador_correo,
             admin.nombres || ' ' || admin.apellidos AS administrador_nombre,
             metrics.usuarios_total,
             metrics.habitaciones_total,
             metrics.clientes_total,
             metrics.reservas_total,
             metrics.sedes_activas,
             metrics.max_sedes
        FROM hotel_mvp.inquilinos i
        LEFT JOIN hotel_mvp.planes p ON p.id = i.plan_id
        LEFT JOIN hotel_mvp.sedes s ON s.inquilino_id = i.id AND s.es_principal = TRUE
        LEFT JOIN LATERAL (
          SELECT estado, ciclo_facturacion, fecha_inicio, fecha_siguiente_cobro, monto
          FROM hotel_mvp.suscripciones
          WHERE inquilino_id = i.id
          ORDER BY fecha_creacion DESC
          LIMIT 1
        ) sub ON TRUE
        LEFT JOIN LATERAL (
          SELECT u.correo, u.nombres, u.apellidos
          FROM hotel_mvp.usuarios_inquilino ui
          JOIN hotel_mvp.usuario_roles ur ON ur.usuario_id = ui.usuario_id AND ur.inquilino_id = ui.inquilino_id
          JOIN hotel_mvp.roles r ON r.id = ur.rol_id AND r.codigo = 'ADMINISTRADOR_INQUILINO'
          JOIN hotel_mvp.usuarios u ON u.id = ui.usuario_id
          WHERE ui.inquilino_id = i.id
          ORDER BY ui.fecha_creacion ASC
          LIMIT 1
        ) admin ON TRUE
        LEFT JOIN LATERAL (
          SELECT
            (SELECT COUNT(*)::INT FROM hotel_mvp.usuarios_inquilino ui WHERE ui.inquilino_id = i.id) AS usuarios_total,
            (SELECT COUNT(*)::INT FROM hotel_mvp.habitaciones h WHERE h.inquilino_id = i.id) AS habitaciones_total,
            (SELECT COUNT(*)::INT FROM hotel_mvp.clientes c WHERE c.inquilino_id = i.id) AS clientes_total,
            (SELECT COUNT(*)::INT FROM hotel_mvp.reservas r WHERE r.inquilino_id = i.id) AS reservas_total,
            (SELECT COUNT(*)::INT FROM hotel_mvp.sedes s2 WHERE s2.inquilino_id = i.id AND s2.activa = TRUE) AS sedes_activas,
            (SELECT p2.max_sedes FROM hotel_mvp.planes p2 WHERE p2.id = i.plan_id) AS max_sedes
        ) metrics ON TRUE
       WHERE i.id = $1
       LIMIT 1
    `,
    [tenantId]
  );
  if (!rows[0]) throw new Error("Inquilino no encontrado");
  return rows[0];
}

async function listPlatformTenantBranches(tenantId) {
  const { rows } = await pool.query(
    `
      SELECT id, codigo, nombre, descripcion, correo, telefono, ciudad, region, direccion_linea1, es_principal, activa, fecha_creacion
      FROM hotel_mvp.sedes
      WHERE inquilino_id = $1
      ORDER BY es_principal DESC, fecha_creacion ASC
    `,
    [tenantId]
  );
  return rows;
}

async function createPlatformTenantBranch(tenantId, body) {
  const error = validateRequired(body, ["codigo", "nombre"]);
  if (error) throw new Error(error);

  const tenantDetail = await getPlatformTenantDetail(tenantId);
  const maxSedes = tenantDetail.max_sedes;
  const sedesActivas = Number(tenantDetail.sedes_activas || 0);
  if (maxSedes !== null && maxSedes !== undefined && sedesActivas >= Number(maxSedes)) {
    throw new Error(`Este plan permite hasta ${maxSedes} sedes activas`);
  }

  const duplicateCode = await pool.query(`SELECT 1 FROM hotel_mvp.sedes WHERE inquilino_id = $1 AND codigo = $2 LIMIT 1`, [tenantId, body.codigo]);
  if (duplicateCode.rows[0]) throw new Error("Ya existe una sede con ese codigo");

  if (body.esPrincipal) {
    await pool.query(`UPDATE hotel_mvp.sedes SET es_principal = FALSE WHERE inquilino_id = $1`, [tenantId]);
  }

  const { rows } = await pool.query(
    `
      INSERT INTO hotel_mvp.sedes (
        inquilino_id, codigo, nombre, descripcion, correo, telefono,
        direccion_linea1, ciudad, region, pais_codigo, es_principal, activa
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'PE',$10,TRUE)
      RETURNING id, codigo, nombre, descripcion, correo, telefono, ciudad, region, direccion_linea1, es_principal, activa, fecha_creacion
    `,
    [tenantId, body.codigo, body.nombre, body.descripcion || null, body.correo || null, body.telefono || null, body.direccion || null, body.ciudad || null, body.region || null, Boolean(body.esPrincipal)]
  );
  return rows[0];
}

async function createPlatformTenant(body) {
  const error = validateRequired(body, ["codigo", "nombreLegal", "correo", "planCodigo", "sedeNombre", "adminNombre", "adminApellido", "adminCorreo", "adminPassword"]);
  if (error) throw new Error(error);
  if (!isValidEmail(body.correo) || !isValidEmail(body.adminCorreo)) throw new Error("Correo invalido");
  if (String(body.adminPassword).length < 6) throw new Error("La contrasena del administrador debe tener al menos 6 caracteres");

  const { stored } = hashPassword(body.adminPassword);
  return withTenant(null, null, async (client) => {
    const planLookup = await client.query(`SELECT id, precio_mensual FROM hotel_mvp.planes WHERE codigo = $1 LIMIT 1`, [body.planCodigo]);
    if (!planLookup.rows[0]) throw new Error("Plan no encontrado");
    const plan = planLookup.rows[0];

    const duplicateTenant = await client.query(`SELECT 1 FROM hotel_mvp.inquilinos WHERE codigo = $1 LIMIT 1`, [body.codigo]);
    if (duplicateTenant.rows[0]) throw new Error("Ya existe un inquilino con ese codigo");
    const tenantInsert = await client.query(
      `INSERT INTO hotel_mvp.inquilinos (plan_id, codigo, nombre_legal, nombre_comercial, documento_fiscal, correo, telefono, estado, moneda_codigo, pais_codigo, zona_horaria)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'PEN','PE','America/Lima')
       RETURNING id, codigo, nombre_legal, nombre_comercial, estado, fecha_creacion`,
      [plan.id, body.codigo, body.nombreLegal, body.nombreComercial || body.nombreLegal, body.documentoFiscal || null, body.correo, body.telefono || null, body.estado || "activo"]
    );
    const tenant = tenantInsert.rows[0];

    await client.query(
      `INSERT INTO hotel_mvp.suscripciones (inquilino_id, plan_id, estado, ciclo_facturacion, fecha_inicio, fecha_siguiente_cobro, monto)
       VALUES ($1,$2,'activa','mensual',NOW(), NOW() + INTERVAL '30 days', $3)`,
      [tenant.id, plan.id, plan.precio_mensual]
    );

    const sedeInsert = await client.query(
      `INSERT INTO hotel_mvp.sedes (inquilino_id, codigo, nombre, descripcion, correo, telefono, ciudad, region, pais_codigo, es_principal, activa)
       VALUES ($1,'PRINCIPAL',$2,$3,$4,$5,$6,$7,'PE',TRUE,TRUE)
       RETURNING id, nombre`,
      [tenant.id, body.sedeNombre, body.sedeDescripcion || null, body.correo, body.telefono || null, body.ciudad || null, body.region || null]
    );
    const sede = sedeInsert.rows[0];

    const userInsert = await client.query(
      `INSERT INTO hotel_mvp.usuarios (correo, hash_contrasena, nombres, apellidos, telefono, tipo_documento, numero_documento, estado, correo_verificado_en)
       VALUES ($1,$2,$3,$4,$5,'DNI',$6,'activo',NOW())
       RETURNING id, correo, nombres, apellidos`,
      [body.adminCorreo, stored, body.adminNombre, body.adminApellido, body.adminTelefono || null, body.adminDni || `ADM-${Date.now()}`]
    );
    const adminUser = userInsert.rows[0];

    await client.query(`INSERT INTO hotel_mvp.usuarios_inquilino (inquilino_id, usuario_id, sede_principal_id, estado) VALUES ($1,$2,$3,'activo')`, [tenant.id, adminUser.id, sede.id]);
    await client.query(
      `INSERT INTO hotel_mvp.usuario_roles (inquilino_id, usuario_id, rol_id, sede_id)
       SELECT $1, $2, id, $3 FROM hotel_mvp.roles WHERE codigo = 'ADMINISTRADOR_INQUILINO'`,
      [tenant.id, adminUser.id, sede.id]
    );

    return {
      id: tenant.id,
      codigo: tenant.codigo,
      nombreLegal: tenant.nombre_legal,
      nombreComercial: tenant.nombre_comercial,
      estado: tenant.estado,
      sedePrincipal: sede.nombre,
      administradorCorreo: adminUser.correo,
      administradorNombre: `${adminUser.nombres} ${adminUser.apellidos}`,
      fechaCreacion: tenant.fecha_creacion,
    };
  });
}

async function updatePlatformTenant(tenantId, body) {
  const nextStatus = String(body.estado || "").trim().toLowerCase();
  if (!nextStatus) throw new Error("Debes indicar el nuevo estado del inquilino");
  if (!["prueba", "activo", "suspendido", "cancelado"].includes(nextStatus)) {
    throw new Error("Estado de inquilino invalido");
  }

  const { rows } = await pool.query(
    `
      UPDATE hotel_mvp.inquilinos
         SET estado = $2::hotel_mvp.estado_inquilino,
             fecha_actualizacion = NOW()
       WHERE id = $1
       RETURNING id, codigo, nombre_legal, nombre_comercial, estado, fecha_actualizacion
    `,
    [tenantId, nextStatus]
  );

  if (!rows[0]) throw new Error("Inquilino no encontrado");

  if (nextStatus === "cancelado") {
    await pool.query(
      `UPDATE hotel_mvp.suscripciones SET estado = 'cancelada' WHERE inquilino_id = $1 AND estado <> 'cancelada'`,
      [tenantId]
    );
  } else if (nextStatus === "suspendido") {
    await pool.query(
      `UPDATE hotel_mvp.suscripciones SET estado = 'suspendida' WHERE inquilino_id = $1 AND estado = 'activa'`,
      [tenantId]
    );
  } else if (nextStatus === "activo") {
    await pool.query(
      `UPDATE hotel_mvp.suscripciones SET estado = 'activa' WHERE inquilino_id = $1 AND estado IN ('prueba', 'suspendida')`,
      [tenantId]
    );
  } else if (nextStatus === "prueba") {
    await pool.query(
      `UPDATE hotel_mvp.suscripciones SET estado = 'prueba' WHERE inquilino_id = $1 AND estado <> 'cancelada'`,
      [tenantId]
    );
  }

  return rows[0];
}

async function editPlatformTenant(tenantId, body) {
  const error = validateRequired(body, ["nombreLegal", "correo", "planCodigo", "sedeNombre"]);
  if (error) throw new Error(error);
  if (!isValidEmail(body.correo)) throw new Error("Correo invalido");

  const planLookup = await pool.query(`SELECT id FROM hotel_mvp.planes WHERE codigo = $1 LIMIT 1`, [body.planCodigo]);
  if (!planLookup.rows[0]) throw new Error("Plan no encontrado");

  const tenantLookup = await pool.query(`SELECT id FROM hotel_mvp.inquilinos WHERE id = $1 LIMIT 1`, [tenantId]);
  if (!tenantLookup.rows[0]) throw new Error("Inquilino no encontrado");

  const { rows } = await pool.query(
    `
      UPDATE hotel_mvp.inquilinos
         SET plan_id = $2,
             nombre_legal = $3,
             nombre_comercial = $4,
             documento_fiscal = $5,
             correo = $6,
             telefono = $7,
             fecha_actualizacion = NOW()
       WHERE id = $1
       RETURNING id, codigo, nombre_legal, nombre_comercial, correo, telefono, estado, fecha_actualizacion
    `,
    [tenantId, planLookup.rows[0].id, body.nombreLegal, body.nombreComercial || body.nombreLegal, body.documentoFiscal || null, body.correo, body.telefono || null]
  );

  await pool.query(
    `
      UPDATE hotel_mvp.sedes
         SET nombre = $2,
             descripcion = $3,
             ciudad = $4,
             region = $5,
             direccion_linea1 = $6,
             telefono = $7,
             correo = $8,
             fecha_actualizacion = NOW()
       WHERE inquilino_id = $1
         AND es_principal = TRUE
    `,
    [tenantId, body.sedeNombre, body.sedeDescripcion || null, body.ciudad || null, body.region || null, body.direccion || null, body.telefono || null, body.correo]
  );

  await pool.query(
    `
      UPDATE hotel_mvp.suscripciones
         SET plan_id = $2,
             monto = COALESCE((SELECT precio_mensual FROM hotel_mvp.planes WHERE id = $2), monto),
             fecha_actualizacion = NOW()
       WHERE inquilino_id = $1
    `,
    [tenantId, planLookup.rows[0].id]
  );

  return rows[0];
}

async function handlePlatform(req, res, parts, user) {
  if (!requireSuperadmin(res, user)) return;

  if (parts[1] === "dashboard" && req.method === "GET") {
    return send(res, 200, await getPlatformDashboard());
  }
  if (parts[1] === "plans" && req.method === "GET") {
    return send(res, 200, await listPlatformPlans());
  }
  if (parts[1] === "tenants" && parts[2] && parts[3] === "branches" && req.method === "GET") {
    return send(res, 200, await listPlatformTenantBranches(parts[2]));
  }
  if (parts[1] === "tenants" && parts[2] && parts[3] === "branches" && req.method === "POST") {
    const body = await getBody(req);
    return send(res, 201, await createPlatformTenantBranch(parts[2], body));
  }
  if (parts[1] === "tenants" && parts[2] && req.method === "GET") {
    return send(res, 200, await getPlatformTenantDetail(parts[2]));
  }
  if (parts[1] === "tenants" && req.method === "GET") {
    return send(res, 200, await listPlatformTenants());
  }
  if (parts[1] === "tenants" && req.method === "POST") {
    const body = await getBody(req);
    return send(res, 201, await createPlatformTenant(body));
  }
  if (parts[1] === "tenants" && parts[2] && req.method === "PATCH") {
    const body = await getBody(req);
    if (Object.keys(body).length === 1 && body.estado) {
      return send(res, 200, await updatePlatformTenant(parts[2], body));
    }
    return send(res, 200, await editPlatformTenant(parts[2], body));
  }

  return send(res, 404, { error: "Ruta de plataforma no encontrada" });
}

async function getDashboard(tenant, user) {
  return withTenant(tenant.inquilino_id, user?.id || null, async (client) => {
    const [rooms, guests, reservations, payments] = await Promise.all([
      client.query(`SELECT COUNT(*)::INT AS total, COUNT(*) FILTER (WHERE estado = 'disponible')::INT AS disponibles FROM hotel_mvp.habitaciones WHERE inquilino_id = $1`, [tenant.inquilino_id]),
      client.query(`SELECT COUNT(*)::INT AS total FROM hotel_mvp.clientes WHERE inquilino_id = $1`, [tenant.inquilino_id]),
      client.query(`SELECT COUNT(*)::INT AS activas FROM hotel_mvp.reservas WHERE inquilino_id = $1 AND estado IN ('confirmada', 'pendiente', 'en_curso')`, [tenant.inquilino_id]),
      client.query(`
        SELECT COALESCE(SUM(monto) FILTER (WHERE estado = 'completado'), 0)::NUMERIC AS ingresos,
               COUNT(*) FILTER (WHERE estado = 'pendiente')::INT AS pendientes
          FROM hotel_mvp.pagos
         WHERE inquilino_id = $1
      `, [tenant.inquilino_id]),
    ]);

      const recentReservations = await listReservations(client, tenant.inquilino_id);
    return {
      roomsTotal: rooms.rows[0].total,
      roomsAvailable: rooms.rows[0].disponibles,
      activeReservations: reservations.rows[0].activas,
      guestsTotal: guests.rows[0].total,
      income: Number(payments.rows[0].ingresos),
      pendingPayments: payments.rows[0].pendientes,
      recentReservations: recentReservations.slice(0, 5),
    };
  });
}

async function getAvailability(tenant, user, searchParams) {
  return withTenant(tenant.inquilino_id, user?.id || null, async (client) => {
    const rooms = await listRooms(client, tenant.inquilino_id);
    const reservations = await listReservations(client, tenant.inquilino_id);
    const checkIn = searchParams.get("checkIn");
    const checkOut = searchParams.get("checkOut");
    const guests = Number(searchParams.get("guests") || 1);

    return rooms.filter((room) => {
      if (room.capacity < guests || room.status === "mantenimiento") return false;
      if (!checkIn || !checkOut) return room.status === "disponible";

      const hasOverlap = reservations.some((reservation) => {
        if (reservation.roomId !== room.id || reservation.status === "cancelada") return false;
        return reservationOverlaps(checkIn, checkOut, reservation.checkIn, reservation.checkOut);
      });

      return !hasOverlap;
    });
  });
}

async function getUserReservations(tenant, user) {
  return withTenant(tenant.inquilino_id, user?.id || null, async (client) => {
    const customer = await getCustomerForUser(client, user, tenant.inquilino_id);
    if (!customer) return [];
    const { rows } = await client.query(
      `
        SELECT rr.codigo_reserva, rr.estado, rr.fecha_entrada, rr.fecha_salida, rr.cantidad_huespedes,
               rr.total, rr.cliente, rr.habitacion_id, rr.nombre_habitacion, rr.numero_habitacion,
               rr.noches, rr.metodo_pago, r.fecha_creacion, c.numero_documento
          FROM hotel_mvp.resumen_reservas rr
          JOIN hotel_mvp.reservas r ON r.codigo_reserva = rr.codigo_reserva
          JOIN hotel_mvp.clientes c ON c.id = rr.cliente_id
         WHERE rr.cliente_id = $1
         ORDER BY r.fecha_creacion DESC
      `,
      [customer.id]
    );
    return rows.map(mapReservationRow);
  });
}

async function handleCollection(req, res, collection, id, tenant, user) {
  if (writeMethods.has(req.method) && !canWrite(collection, user)) {
    return send(res, 403, { error: "No autorizado para esta operacion" });
  }

  if (collection === "rooms") return handleRooms(req, res, id, tenant, user);
  if (collection === "guests") return handleGuests(req, res, id, tenant, user);
  if (collection === "employees") return handleEmployees(req, res, id, tenant, user);
  if (collection === "reservations") return handleReservations(req, res, id, tenant, user);
  if (collection === "payments") return handlePayments(req, res, id, tenant, user);
  if (collection === "contacts") return handleContacts(req, res);
  return send(res, 404, { error: "Recurso no encontrado" });
}

async function resolveTenantForRequest(url, user, isAuthRoute = false) {
  if (user?.tenantId) {
    return await getTenantContextById(user.tenantId);
  }

  const tenantCode = url.searchParams.get("tenant") || url.searchParams.get("tenantCode") || (isAuthRoute ? null : undefined);
  if (tenantCode) {
    return await getTenantContextByCode(tenantCode);
  }

  if (isAuthRoute) {
    return null;
  }

  return await getTenantContext();
}

const server = createServer(async (req, res) => {
  try {
    if (req.method === "OPTIONS") return send(res, 204, {});

    const url = new URL(req.url || "/", `http://${req.headers.host}`);
    const parts = url.pathname.split("/").filter(Boolean);

    if (parts[0] !== "api") return send(res, 404, { error: "Usa rutas que empiecen con /api" });
    if (parts[1] === "health") return send(res, 200, { ok: true, service: "hotel-premier-api", database: DEFAULT_DB_NAME });

    const user = getAuthUser(req);

    if (parts[1] === "auth") {
      const tenant = await resolveTenantForRequest(url, null, true);
      return await handleAuth(req, res, parts.slice(1), tenant);
    }

    if (parts[1] === "platform") {
      return await handlePlatform(req, res, parts.slice(1), user);
    }

    if (parts[1] === "public" && parts[2] === "tenant-branding" && req.method === "GET") {
      const tenantCode = url.searchParams.get("tenant") || url.searchParams.get("tenantCode") || "HOTEL-DEMO";
      return send(res, 200, await getPublicTenantBranding(tenantCode));
    }

    const tenant = await resolveTenantForRequest(url, user, false);

    if (parts[1] === "dashboard" && req.method === "GET") {
      return send(res, 200, await getDashboard(tenant, user));
    }
    if (parts[1] === "availability" && req.method === "GET") {
      return send(res, 200, await getAvailability(tenant, user, url.searchParams));
    }
    if (parts[1] === "my" && parts[2] === "reservations" && req.method === "GET") {
      if (!user) return send(res, 401, { error: "Sesion requerida" });
      return send(res, 200, await getUserReservations(tenant, user));
    }
    if (collections.has(parts[1])) return await handleCollection(req, res, parts[1], parts[2], tenant, user);

    return send(res, 404, { error: "Ruta no encontrada" });
  } catch (error) {
    return send(res, 500, { error: error.message || "Error interno del servidor" });
  }
});

server.listen(PORT, () => {
  console.log(`Backend listo en http://localhost:${PORT} usando PostgreSQL ${DEFAULT_DB_NAME}`);
});
