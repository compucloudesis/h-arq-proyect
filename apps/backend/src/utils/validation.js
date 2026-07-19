export const collections = new Set(["rooms", "guests", "employees", "reservations", "payments", "contacts"]);
export const writeMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);
export const allowedPublicRoles = new Set(["cliente"]);
export const allowedRoomStatuses = new Set(["disponible", "ocupada", "reservada", "mantenimiento"]);
export const allowedReservationStatuses = new Set(["confirmada", "pendiente", "finalizada", "cancelada", "en_curso"]);
export const allowedPaymentStatuses = new Set(["completado", "pendiente", "reembolsado"]);

export function validateRequired(data, fields) {
  const missing = fields.filter((field) => data[field] === undefined || data[field] === "");
  return missing.length ? `Campos requeridos: ${missing.join(", ")}` : null;
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || ""));
}

export function isValidDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || "")) && !Number.isNaN(new Date(`${value}T00:00:00`).getTime());
}

export function reservationOverlaps(aCheckIn, aCheckOut, bCheckIn, bCheckOut) {
  return aCheckIn < bCheckOut && aCheckOut > bCheckIn;
}

export function normalizeReservationStatus(value) {
  return String(value || "pendiente").trim().toLowerCase().replace(/-/g, "_");
}

export function normalizeRoomStatus(value) {
  return String(value || "disponible").trim().toLowerCase();
}

export function normalizePaymentStatus(value) {
  return String(value || "pendiente").trim().toLowerCase();
}

export function formatIsoDate(value) {
  if (!value) return null;
  return new Date(value).toISOString().slice(0, 10);
}

export function canWrite(collection, user) {
  if (collection === "contacts") return true;
  if (!user) return false;
  if (user.role === "superadmin") return true;
  if (user.role === "admin") return true;
  if (user.role === "recepcionista") return ["guests", "reservations", "payments", "employees"].includes(collection);
  return ["reservations", "payments"].includes(collection);
}
