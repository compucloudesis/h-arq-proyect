// ─── Admin Types ─────────────────────────────────────────────────────────────

export type AdminRoomStatus = "disponible" | "ocupada" | "mantenimiento" | "reservada";
export type AdminReservationStatus = "confirmada" | "pendiente" | "finalizada" | "cancelada";
export type PaymentStatus = "completado" | "pendiente" | "reembolsado";
export type EmployeeRole = "Administrador" | "Recepcionista";
export type EmployeeStatus = "activo" | "vacaciones" | "inactivo";
export type GuestStatus = "activo" | "inactivo";

export type AdminRoom = {
  id: number;
  number: number;
  name: string;
  type: string;
  capacity: number;
  price: number;
  floor: number;
  status: AdminRoomStatus;
  amenities: string[];
  image: string;
  description: string;
};

export type AdminGuest = {
  id: number;
  name: string;
  initials: string;
  dni: string;
  email: string;
  phone: string;
  nationality: string;
  reservations: number;
  totalSpent: number;
  status: GuestStatus;
  since: string;
};

export type AdminEmployee = {
  id: number;
  name: string;
  initials: string;
  role: EmployeeRole;
  email: string;
  phone: string;
  status: EmployeeStatus;
  since: string;
};

export type AdminReservation = {
  id: string;
  guest: string;
  guestInitials: string;
  room: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  total: number;
  status: AdminReservationStatus;
};

export type AdminPayment = {
  id: string;
  guest: string;
  reservation: string;
  amount: number;
  method: string;
  date: string;
  status: PaymentStatus;
};

// ─── Chart Data ───────────────────────────────────────────────────────────────

export const CHART_RESERVATIONS = [
  { mes: "Ene", reservas: 42 }, { mes: "Feb", reservas: 58 },
  { mes: "Mar", reservas: 35 }, { mes: "Abr", reservas: 67 },
  { mes: "May", reservas: 71 }, { mes: "Jun", reservas: 85 },
  { mes: "Jul", reservas: 79 }, { mes: "Ago", reservas: 92 },
  { mes: "Sep", reservas: 68 }, { mes: "Oct", reservas: 74 },
  { mes: "Nov", reservas: 55 }, { mes: "Dic", reservas: 89 },
];

export const CHART_INCOME = [
  { mes: "Ene", ingresos: 18400 }, { mes: "Feb", ingresos: 24800 },
  { mes: "Mar", ingresos: 15200 }, { mes: "Abr", ingresos: 29600 },
  { mes: "May", ingresos: 32100 }, { mes: "Jun", ingresos: 38500 },
  { mes: "Jul", ingresos: 35200 }, { mes: "Ago", ingresos: 42800 },
  { mes: "Sep", ingresos: 31500 }, { mes: "Oct", ingresos: 33900 },
  { mes: "Nov", ingresos: 25600 }, { mes: "Dic", ingresos: 48750 },
];

export const CHART_ROOM_TYPES = [
  { name: "Individual", value: 32, color: "#355C7D" },
  { name: "Doble", value: 28, color: "#6C5B7B" },
  { name: "Matrimonial", value: 24, color: "#C06C84" },
  { name: "Familiar", value: 10, color: "#F67280" },
  { name: "Suite", value: 6, color: "#F8B195" },
];

export const CHART_OCCUPATION = [
  { mes: "Ene", ocupacion: 68 }, { mes: "Feb", ocupacion: 78 },
  { mes: "Mar", ocupacion: 55 }, { mes: "Abr", ocupacion: 82 },
  { mes: "May", ocupacion: 89 }, { mes: "Jun", ocupacion: 94 },
  { mes: "Jul", ocupacion: 91 }, { mes: "Ago", ocupacion: 96 },
  { mes: "Sep", ocupacion: 79 }, { mes: "Oct", ocupacion: 83 },
  { mes: "Nov", ocupacion: 71 }, { mes: "Dic", ocupacion: 88 },
];

// ─── Admin Mock Data ──────────────────────────────────────────────────────────

export const ADMIN_ROOMS: AdminRoom[] = [
  { id: 1, number: 101, name: "Habitación Individual", type: "individual", capacity: 1, price: 90, floor: 1, status: "disponible", amenities: ["wifi", "tv", "bath", "ac"], image: "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600&h=400&fit=crop&auto=format", description: "Habitación acogedora para el viajero solitario." },
  { id: 2, number: 102, name: "Habitación Individual Plus", type: "individual", capacity: 1, price: 100, floor: 1, status: "disponible", amenities: ["wifi", "tv", "bath", "ac"], image: "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=600&h=400&fit=crop&auto=format", description: "Individual con vistas a la ciudad y escritorio amplio." },
  { id: 3, number: 201, name: "Habitación Doble", type: "doble", capacity: 2, price: 140, floor: 2, status: "ocupada", amenities: ["wifi", "tv", "bath", "ac"], image: "https://images.unsplash.com/photo-1590490360182-c33d57733427?w=600&h=400&fit=crop&auto=format", description: "Dos camas individuales, perfecta para compañeros de viaje." },
  { id: 4, number: 202, name: "Habitación Matrimonial", type: "matrimonial", capacity: 2, price: 170, floor: 2, status: "reservada", amenities: ["wifi", "tv", "bath", "ac", "kitchen"], image: "https://images.unsplash.com/photo-1505693314120-0d443867891c?w=600&h=400&fit=crop&auto=format", description: "Cama king size con cocina equipada." },
  { id: 5, number: 301, name: "Suite Familiar", type: "familiar", capacity: 4, price: 280, floor: 3, status: "disponible", amenities: ["wifi", "tv", "bath", "ac", "kitchen", "parking"], image: "https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=600&h=400&fit=crop&auto=format", description: "Amplia suite con sala de estar y cocina completa." },
  { id: 6, number: 401, name: "Suite Premium", type: "suite", capacity: 2, price: 420, floor: 4, status: "mantenimiento", amenities: ["wifi", "tv", "bath", "ac", "kitchen", "parking"], image: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&h=400&fit=crop&auto=format", description: "Suite de lujo con jacuzzi y terraza panorámica." },
];

export const ADMIN_GUESTS: AdminGuest[] = [
  { id: 1, name: "María González", initials: "MG", dni: "87654321", email: "maria@example.com", phone: "+51 999 123 456", nationality: "Peruana", reservations: 4, totalSpent: 1540, status: "activo", since: "2024-03-10" },
  { id: 2, name: "Carlos Rodríguez", initials: "CR", dni: "76543210", email: "carlos@example.com", phone: "+51 988 234 567", nationality: "Peruano", reservations: 2, totalSpent: 731, status: "activo", since: "2024-06-22" },
  { id: 3, name: "Sofía Vargas", initials: "SV", dni: "43210987", email: "sofia@example.com", phone: "+51 955 567 890", nationality: "Boliviana", reservations: 6, totalSpent: 3240, status: "activo", since: "2023-11-05" },
  { id: 4, name: "Ana Flores", initials: "AF", dni: "65432109", email: "ana@example.com", phone: "+51 977 345 678", nationality: "Peruana", reservations: 1, totalSpent: 212, status: "activo", since: "2025-01-18" },
  { id: 5, name: "Juan Pérez", initials: "JP", dni: "54321098", email: "juan@example.com", phone: "+51 966 456 789", nationality: "Chileno", reservations: 3, totalSpent: 1240, status: "inactivo", since: "2024-01-30" },
];

export const ADMIN_EMPLOYEES: AdminEmployee[] = [
  { id: 1, name: "Roberto Mamani", initials: "RM", role: "Administrador", email: "roberto@premier.pe", phone: "+51 952 111 222", status: "activo", since: "2023-01-15" },
  { id: 2, name: "Lucía Torres", initials: "LT", role: "Recepcionista", email: "lucia@premier.pe", phone: "+51 953 333 444", status: "activo", since: "2023-03-20" },
  { id: 3, name: "Miguel Quispe", initials: "MQ", role: "Recepcionista", email: "miguel@premier.pe", phone: "+51 954 555 666", status: "activo", since: "2023-06-01" },
  { id: 4, name: "Carmen Huanca", initials: "CH", role: "Recepcionista", email: "carmen@premier.pe", phone: "+51 955 777 888", status: "vacaciones", since: "2022-11-10" },
];

export const ADMIN_RECENT_RESERVATIONS: AdminReservation[] = [
  { id: "PRE-2025-041", guest: "Sofía Vargas", guestInitials: "SV", room: "Suite Familiar 301", checkIn: "2025-07-08", checkOut: "2025-07-12", nights: 4, guests: 4, total: 1324, status: "confirmada" },
  { id: "PRE-2025-040", guest: "Carlos Rodríguez", guestInitials: "CR", room: "Hab. Matrimonial 202", checkIn: "2025-07-07", checkOut: "2025-07-09", nights: 2, guests: 2, total: 401, status: "confirmada" },
  { id: "PRE-2025-039", guest: "Ana Flores", guestInitials: "AF", room: "Hab. Individual 101", checkIn: "2025-07-07", checkOut: "2025-07-08", nights: 1, guests: 1, total: 106, status: "finalizada" },
  { id: "PRE-2025-038", guest: "Juan Pérez", guestInitials: "JP", room: "Suite Premium 401", checkIn: "2025-07-06", checkOut: "2025-07-10", nights: 4, guests: 2, total: 1982, status: "cancelada" },
  { id: "PRE-2025-037", guest: "María González", guestInitials: "MG", room: "Hab. Matrimonial 202", checkIn: "2025-07-10", checkOut: "2025-07-13", nights: 3, guests: 2, total: 602, status: "pendiente" },
];

export const ADMIN_PAYMENTS: AdminPayment[] = [
  { id: "PAG-2025-041", guest: "Sofía Vargas", reservation: "PRE-2025-041", amount: 1324, method: "Visa ****4321", date: "2025-07-08", status: "completado" },
  { id: "PAG-2025-040", guest: "Carlos Rodríguez", reservation: "PRE-2025-040", amount: 401, method: "Yape", date: "2025-07-07", status: "completado" },
  { id: "PAG-2025-039", guest: "Ana Flores", reservation: "PRE-2025-039", amount: 106, method: "Efectivo", date: "2025-07-07", status: "completado" },
  { id: "PAG-2025-038", guest: "Juan Pérez", reservation: "PRE-2025-038", amount: 1982, method: "Mastercard ****8901", date: "2025-07-06", status: "reembolsado" },
];

// ─── Status Config ────────────────────────────────────────────────────────────

export const ROOM_STATUS_CONFIG: Record<AdminRoomStatus, { bg: string; text: string; dot: string; label: string }> = {
  disponible: { bg: "bg-emerald-100", text: "text-emerald-700", dot: "bg-emerald-500", label: "Disponible" },
  ocupada: { bg: "bg-red-100", text: "text-red-600", dot: "bg-red-500", label: "Ocupada" },
  mantenimiento: { bg: "bg-amber-100", text: "text-amber-700", dot: "bg-amber-500", label: "Mantenimiento" },
  reservada: { bg: "bg-blue-100", text: "text-blue-700", dot: "bg-blue-500", label: "Reservada" },
};

export const PAYMENT_STATUS_CONFIG: Record<PaymentStatus, { bg: string; text: string; label: string }> = {
  completado: { bg: "bg-emerald-100", text: "text-emerald-700", label: "Completado" },
  pendiente: { bg: "bg-amber-100", text: "text-amber-700", label: "Pendiente" },
  reembolsado: { bg: "bg-purple-100", text: "text-purple-700", label: "Reembolsado" },
};
