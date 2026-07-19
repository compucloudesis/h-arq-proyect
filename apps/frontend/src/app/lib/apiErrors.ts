const FRIENDLY_API_ERRORS: Array<[RegExp, string]> = [
  [/No se puede cambiar la reserva de pendiente a finalizada/i, "Debes registrar primero el check-in antes de completar el check-out."],
  [/No se puede cambiar la reserva de confirmada a finalizada/i, "Debes registrar primero el check-in antes de completar el check-out."],
  [/No se puede cambiar la reserva de .* a cancelada/i, "La reserva ya no puede cancelarse desde su estado actual."],
  [/No se puede cancelar una reserva con pagos completados/i, "No puedes cancelar esta reserva porque ya tiene pagos registrados."],
  [/La reserva ya se encuentra completamente pagada/i, "Esta reserva ya fue pagada por completo."],
  [/El pago excede el total pendiente de la reserva/i, "El monto ingresado supera el saldo pendiente de la reserva."],
  [/No se pueden registrar pagos para una reserva cancelada/i, "No puedes registrar pagos en una reserva cancelada."],
  [/La habitacion no esta disponible en esas fechas/i, "La habitación ya no está disponible en las fechas seleccionadas."],
  [/No se puede hacer check-in antes de la fecha de entrada/i, "Todavía no corresponde registrar el check-in para esta reserva."],
  [/No se puede hacer check-out antes de la fecha de entrada/i, "Todavía no corresponde registrar el check-out para esta reserva."],
  [/Estado de reserva invalido/i, "El estado solicitado no es válido para esta reserva."],
  [/Estado de pago invalido/i, "El estado de pago enviado no es válido."],
  [/Habitacion no encontrada/i, "La habitación seleccionada ya no está disponible."],
  [/Huesped no encontrado/i, "No se encontró el huésped seleccionado."],
  [/Monto invalido/i, "Ingresa un monto de pago válido."],
  [/Fechas invalidas/i, "Revisa las fechas ingresadas e inténtalo nuevamente."],
];

export function mapApiErrorToMessage(message: string) {
  const normalized = String(message || "No se pudo completar la solicitud").trim();
  for (const [pattern, friendly] of FRIENDLY_API_ERRORS) {
    if (pattern.test(normalized)) return friendly;
  }
  return normalized;
}
