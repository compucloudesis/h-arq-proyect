import { formatIsoDate } from "./validation.js";

export function toApiRole(roleCode, isSuperadmin = false) {
  if (isSuperadmin || roleCode === "SUPERADMINISTRADOR") return "superadmin";
  if (roleCode === "ADMINISTRADOR_INQUILINO") return "admin";
  if (roleCode === "RECEPCIONISTA") return "recepcionista";
  return "cliente";
}

export function toEmployeeRole(roleCode) {
  return roleCode === "ADMINISTRADOR_INQUILINO" || roleCode === "SUPERADMINISTRADOR" ? "Administrador" : "Recepcionista";
}

export function mapRoomRow(row) {
  return {
    id: Number(row.numero),
    number: Number(row.numero),
    name: row.nombre,
    type: row.tipo,
    capacity: Number(row.capacidad),
    price: Number(row.precio),
    floor: Number(row.piso || 0),
    status: row.estado,
    amenities: Array.isArray(row.amenidades) ? row.amenidades : [],
    image: row.imagen,
    description: row.descripcion,
  };
}

export function mapGuestRow(row) {
  return {
    id: Number(row.numero_documento),
    name: row.nombre_completo,
    dni: row.numero_documento,
    email: row.correo,
    phone: row.telefono,
    nationality: row.nacionalidad || "Peruana",
    reservations: Number(row.cantidad_reservas || 0),
    totalSpent: Number(row.total_gastado || 0),
    status: row.estado,
    createdAt: row.fecha_creacion,
  };
}

export function mapEmployeeRow(row) {
  return {
    id: Number(row.numero_documento),
    name: `${row.nombres} ${row.apellidos}`.trim(),
    role: toEmployeeRole(row.rol_codigo),
    email: row.correo,
    phone: row.telefono,
    status: row.estado,
    createdAt: row.fecha_creacion,
  };
}

export function mapReservationRow(row) {
  return {
    id: row.codigo_reserva,
    guestId: row.numero_documento ? Number(row.numero_documento) : undefined,
    guest: row.cliente,
    roomId: Number(row.numero_habitacion),
    room: `${row.nombre_habitacion} ${row.numero_habitacion}`,
    checkIn: formatIsoDate(row.fecha_entrada),
    checkOut: formatIsoDate(row.fecha_salida),
    nights: Number(row.noches),
    guests: Number(row.cantidad_huespedes),
    total: Number(row.total),
    status: row.estado,
    method: row.metodo_pago || "Pago en recepcion",
    createdAt: row.fecha_creacion,
  };
}

export function mapPaymentRow(row) {
  return {
    id: row.codigo_pago,
    reservationId: row.codigo_reserva,
    guest: row.cliente,
    amount: Number(row.monto),
    method: row.detalle_metodo || "No especificado",
    status: row.estado,
    date: formatIsoDate(row.fecha_operacion),
  };
}
