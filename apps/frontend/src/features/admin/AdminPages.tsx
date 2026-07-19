import { useEffect, useState, ElementType } from "react";
import {
  BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import {
  BedDouble, Users, Calendar, TrendingUp, Wifi, Tv, Bath,
  Wind, UtensilsCrossed, Car, Plus, Pencil, Trash2,
  LayoutGrid, List, Search, Check, ArrowRight, ArrowLeft,
  CreditCard, Mail, Phone, X, Eye, EyeOff, Shield, Star,
  ChevronLeft, ChevronRight, ChevronDown, Download, Printer,
  Filter, Clock, FileText, Globe, Lock, Palette, UserCog,
  Bell, BarChart2, CheckCircle, MapPin, Building2, AlertTriangle,
  Banknote, Smartphone,
} from "lucide-react";
import {
  CHART_RESERVATIONS, CHART_INCOME, CHART_ROOM_TYPES, CHART_OCCUPATION,
  ADMIN_ROOMS, ADMIN_GUESTS, ADMIN_EMPLOYEES,
  ADMIN_RECENT_RESERVATIONS, ADMIN_PAYMENTS,
  AdminRoom, AdminGuest, AdminEmployee, AdminReservation, AdminPayment,
} from "./adminData";
import { AdminLayout, Modal, RoomStatusBadge, AdminStatusBadge, StatCard, AdminMiniCalendar } from "./AdminLayout";
import { mapApiErrorToMessage } from "../../app/lib/apiErrors";

function cn(...classes: (string | undefined | false | null)[]) {
  return classes.filter(Boolean).join(" ");
}

function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split("-");
  const months = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
  return `${day} ${months[parseInt(month) - 1]} ${year}`;
}

const AMENITY_INFO: Record<string, { icon: ElementType; label: string }> = {
  wifi: { icon: Wifi, label: "WiFi" },
  tv: { icon: Tv, label: "TV" },
  bath: { icon: Bath, label: "Baño privado" },
  ac: { icon: Wind, label: "Aire acond." },
  kitchen: { icon: UtensilsCrossed, label: "Cocina" },
  parking: { icon: Car, label: "Parking" },
};

const TOOLTIP_STYLE = {
  borderRadius: "12px",
  border: "1px solid #e5e7eb",
  boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
  padding: "8px 12px",
  fontSize: "12px",
};

const INPUT_CLS = "w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20 focus:border-[#355C7D]/20 bg-white";
const LABEL_CLS = "block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5";
const API_BASE = "/api";

async function apiRequest<T>(path: string, token: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    window.dispatchEvent(new CustomEvent("premier:session-expired"));
  }
  if (!res.ok) throw new Error(mapApiErrorToMessage(data.error || "No se pudo completar la solicitud"));
  return data as T;
}

function initials(name: string) {
  return name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
}

function guestFromApi(guest: any): AdminGuest {
  return {
    id: guest.id,
    name: guest.name,
    initials: initials(guest.name),
    dni: guest.dni,
    email: guest.email,
    phone: guest.phone,
    nationality: guest.nationality || "Peruana",
    reservations: guest.reservations || 0,
    totalSpent: guest.totalSpent || 0,
    status: guest.status || "activo",
    since: (guest.createdAt || new Date().toISOString()).slice(0, 10),
  };
}

function employeeFromApi(employee: any): AdminEmployee {
  return {
    id: employee.id,
    name: employee.name,
    initials: initials(employee.name),
    role: employee.role || "Recepcionista",
    email: employee.email,
    phone: employee.phone,
    status: employee.status || "activo",
    since: (employee.createdAt || new Date().toISOString()).slice(0, 10),
  };
}

function reservationFromApi(reservation: any): AdminReservation {
  return {
    id: reservation.id,
    guest: reservation.guest,
    guestInitials: initials(reservation.guest || "Huesped"),
    room: reservation.room,
    checkIn: reservation.checkIn,
    checkOut: reservation.checkOut,
    nights: reservation.nights,
    guests: reservation.guests,
    total: reservation.total,
    status: reservation.status,
  };
}

function paymentFromApi(payment: any): AdminPayment {
  return {
    id: payment.id,
    guest: payment.guest,
    reservation: payment.reservationId || payment.reservation,
    amount: payment.amount,
    method: payment.method,
    date: payment.date || (payment.createdAt || new Date().toISOString()).slice(0, 10),
    status: payment.status,
  };
}

// Extended reservations mock
const ALL_RESERVATIONS = [
  ...ADMIN_RECENT_RESERVATIONS,
  { id: "PRE-2025-036", guest: "Lucía Torres", guestInitials: "LT", room: "Hab. Individual 102", checkIn: "2025-07-05", checkOut: "2025-07-06", nights: 1, guests: 1, total: 106, status: "finalizada" as const },
  { id: "PRE-2025-035", guest: "Miguel Quispe", guestInitials: "MQ", room: "Hab. Doble 201", checkIn: "2025-07-04", checkOut: "2025-07-07", nights: 3, guests: 2, total: 496, status: "finalizada" as const },
  { id: "PRE-2025-034", guest: "Carmen Huanca", guestInitials: "CH", room: "Suite Premium 401", checkIn: "2025-07-15", checkOut: "2025-07-18", nights: 3, guests: 2, total: 1323, status: "confirmada" as const },
  { id: "PRE-2025-033", guest: "Sofía Vargas", guestInitials: "SV", room: "Hab. Individual 101", checkIn: "2025-07-20", checkOut: "2025-07-22", nights: 2, guests: 1, total: 212, status: "pendiente" as const },
];

const PAYMENT_METHODS: Record<string, string> = {
  "PRE-2025-041": "Visa ****4321",
  "PRE-2025-040": "Yape",
  "PRE-2025-039": "Efectivo",
  "PRE-2025-038": "Mastercard ****8901",
  "PRE-2025-037": "Transferencia",
  "PRE-2025-036": "Efectivo",
  "PRE-2025-035": "Yape",
  "PRE-2025-034": "Visa ****1234",
  "PRE-2025-033": "Pendiente",
};

// ─── Dashboard ────────────────────────────────────────────────────────────────

function AdminDashboard() {
  const STATS = [
    { icon: BedDouble, label: "Habitaciones Totales", value: 25, color: "bg-[#355C7D]", trend: undefined },
    { icon: Check, label: "Habitaciones Disponibles", value: 18, color: "bg-emerald-500", trend: 5 },
    { icon: Users, label: "Habitaciones Ocupadas", value: 5, color: "bg-red-500", trend: -2 },
    { icon: Calendar, label: "Reservas Hoy", value: 8, color: "bg-[#6C5B7B]", trend: 12 },
    { icon: ArrowRight, label: "Check-In Pendientes", value: 3, color: "bg-amber-500", trend: undefined },
    { icon: ArrowRight, label: "Check-Out Pendientes", value: 2, color: "bg-orange-500", trend: undefined },
    { icon: TrendingUp, label: "Ingresos del Día", value: "S/1,240", color: "bg-[#C06C84]", trend: 8 },
    { icon: TrendingUp, label: "Ingresos del Mes", value: "S/48,750", color: "bg-[#355C7D]", trend: 15 },
  ];
  const last6months = CHART_RESERVATIONS.slice(-6);
  const last6income = CHART_INCOME.slice(-6);

  return (
    <div className="max-w-7xl">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-800">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-0.5">Resumen de Hotel Premier · Julio 2025</p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {STATS.map((s, i) => <StatCard key={i} icon={s.icon} label={s.label} value={s.value} color={s.color} trend={s.trend} />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-800">Reservas por mes</h3>
            <span className="text-xs text-gray-400 bg-gray-50 px-2.5 py-1 rounded-full">Últimos 6 meses</span>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={last6months} margin={{ top: 4, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis dataKey="mes" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "rgba(53,92,125,0.05)" }} />
              <Bar dataKey="reservas" name="Reservas" fill="#355C7D" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <h3 className="font-semibold text-gray-800 mb-1">Tipos más reservados</h3>
          <p className="text-xs text-gray-400 mb-3">Distribución por tipo de habitación</p>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={CHART_ROOM_TYPES} cx="50%" cy="50%" innerRadius={44} outerRadius={68} dataKey="value" paddingAngle={2}>
                {CHART_ROOM_TYPES.map((entry, index) => <Cell key={index} fill={entry.color} />)}
              </Pie>
              <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [`${v}%`, "Reservas"]} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-1.5 mt-2">
            {CHART_ROOM_TYPES.map((t) => (
              <div key={t.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: t.color }} />
                  <span className="text-gray-600">{t.name}</span>
                </div>
                <span className="font-semibold text-gray-700">{t.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-800">Ingresos mensuales</h3>
            <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">+15% vs mes anterior</span>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={last6income} margin={{ top: 4, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#355C7D" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#355C7D" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis dataKey="mes" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} tickFormatter={(v) => `S/${(v/1000).toFixed(0)}k`} />
              <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [`S/${Number(v).toLocaleString()}`, "Ingresos"]} />
              <Area type="monotone" dataKey="ingresos" stroke="#355C7D" strokeWidth={2} fill="url(#incomeGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <AdminMiniCalendar />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-800">Últimas Reservas</h3>
            <button className="text-xs text-[#355C7D] font-medium hover:underline">Ver todas</button>
          </div>
          <div className="space-y-2">
            {ADMIN_RECENT_RESERVATIONS.map((res) => (
              <div key={res.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>{res.guestInitials}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{res.guest}</p>
                  <p className="text-xs text-gray-400 truncate">{res.room} · {formatDate(res.checkIn)}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-semibold text-gray-800">S/{res.total}</p>
                  <AdminStatusBadge status={res.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-800">Últimos Huéspedes</h3>
              <button className="text-xs text-[#355C7D] font-medium hover:underline">Ver todos</button>
            </div>
            <div className="space-y-2">
              {ADMIN_GUESTS.slice(0, 4).map((g) => (
                <div key={g.id} className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-gray-50 transition-colors">
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style={{ background: "linear-gradient(135deg, #6C5B7B, #C06C84)" }}>{g.initials}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{g.name}</p>
                    <p className="text-xs text-gray-400">{g.reservations} reservas</p>
                  </div>
                  <AdminStatusBadge status={g.status} />
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-800">Últimos Pagos</h3>
              <button className="text-xs text-[#355C7D] font-medium hover:underline">Ver todos</button>
            </div>
            <div className="space-y-2">
              {ADMIN_PAYMENTS.map((p) => (
                <div key={p.id} className="flex items-center justify-between p-2 rounded-xl hover:bg-gray-50 transition-colors">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{p.guest}</p>
                    <p className="text-xs text-gray-400">{p.method}</p>
                  </div>
                  <div className="text-right flex-shrink-0 ml-2">
                    <p className="text-sm font-bold text-gray-800">S/{p.amount.toLocaleString()}</p>
                    <AdminStatusBadge status={p.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Notificaciones */}
      <NotificacionesPanel />
    </div>
  );
}

function NotificacionesPanel() {
  const [open, setOpen] = useState(true);
  const NOTIFS = [
    { id: 1, type: "reserva", title: "Nueva reserva recibida", desc: "PRE-2025-040 — Ana García · Hab. Doble 201", time: "Hace 5 min", color: "#355C7D", bg: "#EEF4F9", icon: Bell },
    { id: 2, type: "pago", title: "Pago pendiente", desc: "PRE-2025-037 — Jorge Silva · S/1,240 por cobrar", time: "Hace 18 min", color: "#F59E0B", bg: "#FFFBEA", icon: AlertTriangle },
    { id: 3, type: "checkin", title: "Check-in programado para hoy", desc: "Ana García — Hab. Doble 201 · 15:00", time: "Hoy", color: "#10B981", bg: "#ECFDF5", icon: CheckCircle },
    { id: 4, type: "checkout", title: "Check-out pendiente", desc: "Carlos Mamani — Suite Premium 401 · 12:00", time: "Hoy", color: "#6C5B7B", bg: "#F3EEF9", icon: CheckCircle },
    { id: 5, type: "mant", title: "Habitación en mantenimiento", desc: "Hab. Individual 104 — Reparación plomería", time: "Ayer", color: "#EF4444", bg: "#FEF2F2", icon: AlertTriangle },
  ];
  const [dismissed, setDismissed] = useState<number[]>([]);
  const visible = NOTIFS.filter((n) => !dismissed.includes(n.id));

  return (
    <div className="mt-5 bg-white rounded-2xl shadow-sm border border-gray-100">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between p-5 hover:bg-gray-50 transition-colors rounded-2xl">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Bell size={18} className="text-gray-700" />
            {visible.length > 0 && <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#F67280] rounded-full text-white text-[9px] font-bold flex items-center justify-center">{visible.length}</span>}
          </div>
          <h3 className="font-semibold text-gray-800">Notificaciones</h3>
          {visible.length > 0 && <span className="text-xs bg-[#F67280]/10 text-[#F67280] font-semibold px-2.5 py-0.5 rounded-full">{visible.length} nuevas</span>}
        </div>
        <ChevronDown size={16} className={cn("text-gray-400 transition-transform", open ? "rotate-180" : "")} />
      </button>
      {open && (
        <div className="px-5 pb-5 space-y-2 border-t border-gray-100 pt-4">
          {visible.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">Sin notificaciones pendientes</p>
          ) : visible.map((n) => {
            const Icon = n.icon;
            return (
              <div key={n.id} className="flex items-start gap-3 p-3.5 rounded-xl hover:bg-gray-50 transition-colors group">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: n.bg }}>
                  <Icon size={16} style={{ color: n.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800">{n.title}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{n.desc}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-xs text-gray-400">{n.time}</span>
                  <button onClick={() => setDismissed((d) => [...d, n.id])} className="opacity-0 group-hover:opacity-100 p-1 rounded-lg text-gray-400 hover:bg-gray-200 transition-all">
                    <X size={12} />
                  </button>
                </div>
              </div>
            );
          })}
          {dismissed.length > 0 && (
            <button onClick={() => setDismissed([])} className="text-xs text-[#355C7D] hover:underline font-medium mt-1">
              Restaurar {dismissed.length} notificación{dismissed.length !== 1 ? "es" : ""}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Habitaciones ─────────────────────────────────────────────────────────────

const DEFAULT_ROOM_FORM = {
  number: "", name: "", type: "individual", description: "",
  capacity: "1", price: "", floor: "1", status: "disponible",
  amenities: [] as string[],
};

function AdminHabitaciones({ authToken }: { authToken: string }) {
  const [rooms, setRooms] = useState<AdminRoom[]>(ADMIN_ROOMS);
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [filterStatus, setFilterStatus] = useState("todos");
  const [showModal, setShowModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState<AdminRoom | null>(null);
  const [form, setForm] = useState(DEFAULT_ROOM_FORM);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<AdminRoom[]>("/rooms", authToken)
      .then(setRooms)
      .catch(() => undefined);
  }, [authToken]);

  const STATUSES = [
    { key: "todos", label: "Todos" }, { key: "disponible", label: "Disponibles" },
    { key: "ocupada", label: "Ocupadas" }, { key: "reservada", label: "Reservadas" },
    { key: "mantenimiento", label: "Mantenimiento" },
  ];

  const filtered = rooms.filter((r) => {
    if (filterStatus !== "todos" && r.status !== filterStatus) return false;
    if (search && !r.name.toLowerCase().includes(search.toLowerCase()) && !String(r.number).includes(search)) return false;
    return true;
  });

  const openNew = () => { setEditingRoom(null); setForm(DEFAULT_ROOM_FORM); setShowModal(true); };
  const openEdit = (room: AdminRoom) => {
    setEditingRoom(room);
    setForm({ number: String(room.number), name: room.name, type: room.type, description: room.description, capacity: String(room.capacity), price: String(room.price), floor: String(room.floor), status: room.status, amenities: [...room.amenities] });
    setShowModal(true);
  };
  const deleteRoom = async (id: number) => {
    setError("");
    try {
      await apiRequest(`/rooms/${id}`, authToken, { method: "DELETE" });
      setRooms((r) => r.filter((x) => x.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar");
    }
  };
  const toggleAmenity = (key: string) => setForm((f) => ({ ...f, amenities: f.amenities.includes(key) ? f.amenities.filter((a) => a !== key) : [...f.amenities, key] }));

  const handleSave = async () => {
    setError("");
    const payload = {
      ...form,
      number: Number(form.number),
      capacity: Number(form.capacity),
      price: Number(form.price),
      floor: Number(form.floor),
      status: form.status as AdminRoom["status"],
      image: editingRoom?.image || ADMIN_ROOMS[0].image,
    };
    try {
      if (editingRoom) {
        const saved = await apiRequest<AdminRoom>(`/rooms/${editingRoom.id}`, authToken, { method: "PATCH", body: JSON.stringify(payload) });
        setRooms((r) => r.map((x) => x.id === editingRoom.id ? saved : x));
      } else {
        const saved = await apiRequest<AdminRoom>("/rooms", authToken, { method: "POST", body: JSON.stringify(payload) });
        setRooms((r) => [...r, saved]);
      }
      setShowModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar");
    }
  };

  return (
    <div className="max-w-7xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Habitaciones</h1>
          <p className="text-sm text-gray-500 mt-0.5">{rooms.length} habitaciones en total</p>
        </div>
        <button onClick={openNew} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity" style={{ background: "linear-gradient(135deg, #F67280, #C06C84)" }}>
          <Plus size={16} />Nueva Habitación
        </button>
      </div>
      {error && <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{error}</div>}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="text" placeholder="Buscar por nombre o número..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20 w-64" />
        </div>
        <div className="flex gap-1 bg-white border border-gray-200 rounded-xl p-1 flex-wrap">
          {STATUSES.map((s) => (
            <button key={s.key} onClick={() => setFilterStatus(s.key)} className={cn("px-3 py-1.5 rounded-lg text-xs font-medium transition-all", filterStatus === s.key ? "bg-[#355C7D] text-white" : "text-gray-500 hover:text-gray-700")}>
              {s.label}
            </button>
          ))}
        </div>
        <div className="flex gap-1 bg-white border border-gray-200 rounded-xl p-1 ml-auto">
          <button onClick={() => setViewMode("cards")} className={cn("p-2 rounded-lg transition-colors", viewMode === "cards" ? "bg-[#355C7D] text-white" : "text-gray-400 hover:text-gray-600")}><LayoutGrid size={16} /></button>
          <button onClick={() => setViewMode("table")} className={cn("p-2 rounded-lg transition-colors", viewMode === "table" ? "bg-[#355C7D] text-white" : "text-gray-400 hover:text-gray-600")}><List size={16} /></button>
        </div>
      </div>

      {viewMode === "cards" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((room) => (
            <div key={room.id} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-md transition-shadow group">
              <div className="relative h-44 bg-gray-100 overflow-hidden">
                <img src={room.image} alt={room.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute top-3 left-3"><RoomStatusBadge status={room.status} /></div>
                <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm rounded-lg px-2 py-1">
                  <span className="text-xs font-bold text-gray-700">Nro. {room.number}</span>
                </div>
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between mb-1">
                  <h3 className="font-semibold text-gray-800 text-sm">{room.name}</h3>
                  <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-md capitalize">{room.type}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-gray-400 mb-3">
                  <span>{room.capacity} personas</span><span>·</span>
                  <span>Piso {room.floor}</span><span>·</span>
                  <span className="font-semibold text-[#355C7D]">S/{room.price}/noche</span>
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 mb-4">
                  {room.amenities.slice(0, 4).map((key) => {
                    const info = AMENITY_INFO[key]; if (!info) return null;
                    const Icon = info.icon;
                    return <div key={key} className="flex items-center gap-1 text-xs text-gray-400"><Icon size={11} className="text-[#355C7D]" /><span>{info.label}</span></div>;
                  })}
                </div>
                <div className="flex gap-2">
                  <button className="flex-1 py-2 rounded-xl text-xs font-medium border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors flex items-center justify-center gap-1"><Eye size={13} />Ver</button>
                  <button onClick={() => openEdit(room)} className="flex-1 py-2 rounded-xl text-xs font-medium border border-[#355C7D]/20 text-[#355C7D] hover:bg-[#355C7D]/5 transition-colors flex items-center justify-center gap-1"><Pencil size={13} />Editar</button>
                  <button onClick={() => deleteRoom(room.id)} className="flex-1 py-2 rounded-xl text-xs font-medium border border-red-100 text-red-500 hover:bg-red-50 transition-colors flex items-center justify-center gap-1"><Trash2 size={13} />Eliminar</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {viewMode === "table" && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/60">
                  {["Habitación","Tipo","Cap.","Precio","Estado","Servicios","Acciones"].map((h) => (
                    <th key={h} className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wider px-5 py-3.5">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((room, i) => (
                  <tr key={room.id} className={cn("border-b border-gray-50 hover:bg-gray-50/50 transition-colors", i === filtered.length - 1 ? "border-0" : "")}>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0"><img src={room.image} alt={room.name} className="w-full h-full object-cover" /></div>
                        <div>
                          <p className="text-sm font-semibold text-gray-800">{room.name}</p>
                          <p className="text-xs text-gray-400">Nro. {room.number} · Piso {room.floor}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4"><span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-md capitalize">{room.type}</span></td>
                    <td className="px-4 py-4 text-sm text-gray-600">{room.capacity} pers.</td>
                    <td className="px-4 py-4 text-sm font-semibold text-[#355C7D]">S/{room.price}</td>
                    <td className="px-4 py-4"><RoomStatusBadge status={room.status} /></td>
                    <td className="px-4 py-4">
                      <div className="flex gap-1.5">
                        {room.amenities.slice(0, 4).map((key) => {
                          const info = AMENITY_INFO[key]; if (!info) return null;
                          const Icon = info.icon;
                          return <Icon key={key} size={14} className="text-[#355C7D]" title={info.label} />;
                        })}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"><Eye size={15} /></button>
                        <button onClick={() => openEdit(room)} className="p-1.5 rounded-lg text-[#355C7D] hover:bg-[#355C7D]/10 transition-colors"><Pencil size={15} /></button>
                        <button onClick={() => deleteRoom(room.id)} className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 transition-colors"><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editingRoom ? "Editar Habitación" : "Nueva Habitación"} wide>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className={LABEL_CLS}>Número</label><input type="number" value={form.number} onChange={(e) => setForm((f) => ({ ...f, number: e.target.value }))} placeholder="101" className={INPUT_CLS} /></div>
            <div><label className={LABEL_CLS}>Piso</label><select value={form.floor} onChange={(e) => setForm((f) => ({ ...f, floor: e.target.value }))} className={INPUT_CLS}>{[1,2,3,4,5].map((n) => <option key={n} value={n}>Piso {n}</option>)}</select></div>
          </div>
          <div><label className={LABEL_CLS}>Nombre</label><input type="text" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Habitación Individual" className={INPUT_CLS} /></div>
          <div className="grid grid-cols-3 gap-4">
            <div><label className={LABEL_CLS}>Tipo</label><select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} className={INPUT_CLS}>{["individual","doble","matrimonial","familiar","suite"].map((t) => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}</select></div>
            <div><label className={LABEL_CLS}>Capacidad</label><select value={form.capacity} onChange={(e) => setForm((f) => ({ ...f, capacity: e.target.value }))} className={INPUT_CLS}>{[1,2,3,4,5,6].map((n) => <option key={n} value={n}>{n} pers.</option>)}</select></div>
            <div><label className={LABEL_CLS}>Precio/noche</label><input type="number" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} placeholder="90" className={INPUT_CLS} /></div>
          </div>
          <div><label className={LABEL_CLS}>Descripción</label><textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={2} className={INPUT_CLS + " resize-none"} /></div>
          <div><label className={LABEL_CLS}>Estado</label><select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))} className={INPUT_CLS}>{[{v:"disponible",l:"Disponible"},{v:"ocupada",l:"Ocupada"},{v:"reservada",l:"Reservada"},{v:"mantenimiento",l:"Mantenimiento"}].map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}</select></div>
          <div>
            <label className={LABEL_CLS}>Servicios</label>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(AMENITY_INFO).map(([key, info]) => {
                const Icon = info.icon; const checked = form.amenities.includes(key);
                return <button key={key} type="button" onClick={() => toggleAmenity(key)} className={cn("flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium transition-all", checked ? "bg-[#355C7D]/8 border-[#355C7D]/30 text-[#355C7D]" : "border-gray-200 text-gray-500 hover:border-gray-300")}><Icon size={13} />{info.label}{checked && <Check size={11} className="ml-auto" />}</button>;
              })}
            </div>
          </div>
          <div>
            <label className={LABEL_CLS}>Fotografías</label>
            <div className="border-2 border-dashed border-gray-200 rounded-xl p-6 text-center hover:border-[#355C7D]/30 transition-colors cursor-pointer">
              <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center mx-auto mb-2"><Plus size={20} className="text-gray-400" /></div>
              <p className="text-sm text-gray-500 font-medium">Subir fotografías</p>
              <p className="text-xs text-gray-400 mt-0.5">PNG, JPG hasta 10MB</p>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-xl text-sm font-medium border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors">Cancelar</button>
            <button onClick={handleSave} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
              {editingRoom ? "Guardar cambios" : "Crear habitación"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ─── Huéspedes ────────────────────────────────────────────────────────────────

function AdminHuespedes({ authToken }: { authToken: string }) {
  const [guests, setGuests] = useState<AdminGuest[]>(ADMIN_GUESTS);
  const [search, setSearch] = useState("");
  const [selectedGuest, setSelectedGuest] = useState<AdminGuest | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<any[]>("/guests", authToken)
      .then((items) => setGuests(items.map(guestFromApi)))
      .catch(() => undefined);
  }, [authToken]);

  const deleteGuest = async (id: number) => {
    setError("");
    try {
      await apiRequest(`/guests/${id}`, authToken, { method: "DELETE" });
      setGuests((gs) => gs.filter((x) => x.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar");
    }
  };

  const filtered = guests.filter((g) =>
    !search || g.name.toLowerCase().includes(search.toLowerCase()) || g.dni.includes(search) || g.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-7xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Huéspedes</h1>
          <p className="text-sm text-gray-500 mt-0.5">{guests.length} huéspedes registrados</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity" style={{ background: "linear-gradient(135deg, #F67280, #C06C84)" }}><Plus size={16} />Nuevo Huésped</button>
      </div>
      {error && <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{error}</div>}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatCard icon={Users} label="Total Huéspedes" value={guests.length} color="bg-[#355C7D]" />
        <StatCard icon={TrendingUp} label="Nuevos este mes" value={2} color="bg-emerald-500" trend={15} />
        <StatCard icon={Star} label="Huéspedes frecuentes" value={guests.filter((g) => g.reservations >= 3).length} color="bg-[#6C5B7B]" />
      </div>
      <div className="relative mb-4 max-w-sm">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input type="text" placeholder="Buscar por nombre, DNI o correo..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-8 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20" />
      </div>
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/60">
                {["Huésped","DNI","Correo","Teléfono","Nacionalidad","Reservas","Estado","Acciones"].map((h) => (
                  <th key={h} className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wider px-5 py-3.5">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((g, i) => (
                <tr key={g.id} className={cn("hover:bg-gray-50/50 transition-colors", i < filtered.length - 1 ? "border-b border-gray-50" : "")}>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>{g.initials}</div>
                      <span className="text-sm font-semibold text-gray-800">{g.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-600 font-mono">{g.dni}</td>
                  <td className="px-5 py-4 text-sm text-gray-600">{g.email}</td>
                  <td className="px-5 py-4 text-sm text-gray-600">{g.phone}</td>
                  <td className="px-5 py-4 text-sm text-gray-600">{g.nationality}</td>
                  <td className="px-5 py-4"><span className="text-sm font-semibold text-[#355C7D]">{g.reservations}</span><span className="text-xs text-gray-400 ml-1">reservas</span></td>
                  <td className="px-5 py-4"><AdminStatusBadge status={g.status} /></td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => setSelectedGuest(g)} className="p-1.5 rounded-lg text-[#355C7D] hover:bg-[#355C7D]/10 transition-colors" title="Ver perfil"><Eye size={15} /></button>
                      <button className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition-colors"><Pencil size={15} /></button>
                      <button onClick={() => deleteGuest(g.id)} className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 transition-colors"><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={!!selectedGuest} onClose={() => setSelectedGuest(null)} title="Perfil del Huésped" wide>
        {selectedGuest && (
          <div className="p-6">
            <div className="flex items-start gap-4 mb-6 pb-5 border-b border-gray-100">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-xl font-bold flex-shrink-0" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>{selectedGuest.initials}</div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-gray-800">{selectedGuest.name}</h3>
                <p className="text-sm text-gray-500">{selectedGuest.email}</p>
                <div className="flex gap-2 mt-2"><AdminStatusBadge status={selectedGuest.status} /><span className="text-xs text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full">{selectedGuest.nationality}</span></div>
              </div>
              <button className="px-4 py-2 rounded-xl text-xs font-semibold text-white" style={{ background: "linear-gradient(135deg, #F67280, #C06C84)" }}>Crear reserva</button>
            </div>
            <div className="grid grid-cols-2 gap-4 mb-5">
              {[{ label: "DNI", value: selectedGuest.dni }, { label: "Teléfono", value: selectedGuest.phone }, { label: "Total reservas", value: String(selectedGuest.reservations) }, { label: "Total gastado", value: `S/${selectedGuest.totalSpent.toLocaleString()}` }, { label: "Miembro desde", value: formatDate(selectedGuest.since) }, { label: "Último acceso", value: "07 Jul 2025" }].map(({ label, value }) => (
                <div key={label} className="bg-gray-50 rounded-xl p-3"><p className="text-xs text-gray-400 mb-0.5">{label}</p><p className="text-sm font-semibold text-gray-800">{value}</p></div>
              ))}
            </div>
            <div className="mb-5">
              <h4 className="text-sm font-semibold text-gray-700 mb-3">Historial de reservas</h4>
              <div className="space-y-2">
                {ADMIN_RECENT_RESERVATIONS.slice(0, 3).map((res) => (
                  <div key={res.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-mono font-semibold text-[#355C7D]">{res.id}</p>
                      <p className="text-sm font-medium text-gray-700 truncate">{res.room}</p>
                      <p className="text-xs text-gray-400">{formatDate(res.checkIn)} → {formatDate(res.checkOut)}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-bold text-gray-800">S/{res.total}</p>
                      <AdminStatusBadge status={res.status} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div><h4 className="text-sm font-semibold text-gray-700 mb-2">Observaciones</h4><textarea rows={2} placeholder="Notas internas sobre el huésped..." className={INPUT_CLS + " resize-none"} /></div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// ─── Empleados ────────────────────────────────────────────────────────────────

const DEFAULT_EMP_FORM = { nombre: "", apellido: "", email: "", phone: "", role: "Recepcionista" as "Administrador" | "Recepcionista", password: "", status: "activo" };

function AdminEmpleados({ authToken }: { authToken: string }) {
  const [employees, setEmployees] = useState<AdminEmployee[]>(ADMIN_EMPLOYEES);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(DEFAULT_EMP_FORM);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<any[]>("/employees", authToken)
      .then((items) => setEmployees(items.map(employeeFromApi)))
      .catch(() => undefined);
  }, [authToken]);

  const admins = employees.filter((e) => e.role === "Administrador").length;
  const receptionists = employees.filter((e) => e.role === "Recepcionista").length;

  const handleSave = async () => {
    setError("");
    try {
      const saved = await apiRequest<any>("/employees", authToken, {
        method: "POST",
        body: JSON.stringify({
          name: `${form.nombre} ${form.apellido}`.trim(),
          role: form.role,
          email: form.email,
          phone: form.phone,
          status: form.status,
        }),
      });
      setEmployees((e) => [...e, employeeFromApi(saved)]);
      setForm(DEFAULT_EMP_FORM);
      setShowModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar");
    }
  };

  const deleteEmployee = async (id: number) => {
    setError("");
    try {
      await apiRequest(`/employees/${id}`, authToken, { method: "DELETE" });
      setEmployees((e) => e.filter((x) => x.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar");
    }
  };

  return (
    <div className="max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div><h1 className="text-xl font-bold text-gray-800">Empleados</h1><p className="text-sm text-gray-500 mt-0.5">{employees.length} empleados en total</p></div>
        <button onClick={() => { setShowModal(true); setForm(DEFAULT_EMP_FORM); }} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity" style={{ background: "linear-gradient(135deg, #F67280, #C06C84)" }}><Plus size={16} />Nuevo Empleado</button>
      </div>
      {error && <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{error}</div>}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatCard icon={Users} label="Total Empleados" value={employees.length} color="bg-[#355C7D]" />
        <StatCard icon={Shield} label="Administradores" value={admins} color="bg-[#6C5B7B]" />
        <StatCard icon={Users} label="Recepcionistas" value={receptionists} color="bg-[#C06C84]" />
      </div>
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/60">
                {["Empleado","Cargo","Correo","Teléfono","Estado","Ingresó","Acciones"].map((h) => (
                  <th key={h} className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wider px-5 py-3.5">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {employees.map((emp, i) => (
                <tr key={emp.id} className={cn("hover:bg-gray-50/50 transition-colors", i < employees.length - 1 ? "border-b border-gray-50" : "")}>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style={{ background: emp.role === "Administrador" ? "linear-gradient(135deg, #355C7D, #6C5B7B)" : "linear-gradient(135deg, #6C5B7B, #C06C84)" }}>{emp.initials}</div>
                      <span className="text-sm font-semibold text-gray-800">{emp.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${emp.role === "Administrador" ? "bg-[#355C7D]/10 text-[#355C7D]" : "bg-[#6C5B7B]/10 text-[#6C5B7B]"}`}>{emp.role}</span>
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-600">{emp.email}</td>
                  <td className="px-5 py-4 text-sm text-gray-600">{emp.phone}</td>
                  <td className="px-5 py-4"><AdminStatusBadge status={emp.status} /></td>
                  <td className="px-5 py-4 text-sm text-gray-500">{formatDate(emp.since)}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1.5">
                      <button className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition-colors"><Pencil size={15} /></button>
                      <button onClick={() => deleteEmployee(emp.id)} className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 transition-colors"><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Nuevo Empleado">
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className={LABEL_CLS}>Nombre</label><input type="text" value={form.nombre} onChange={(e) => setForm((f) => ({ ...f, nombre: e.target.value }))} placeholder="Juan" className={INPUT_CLS} /></div>
            <div><label className={LABEL_CLS}>Apellido</label><input type="text" value={form.apellido} onChange={(e) => setForm((f) => ({ ...f, apellido: e.target.value }))} placeholder="García" className={INPUT_CLS} /></div>
          </div>
          <div><label className={LABEL_CLS}>Correo electrónico</label><div className="relative"><Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="empleado@premier.pe" className={INPUT_CLS + " pl-9"} /></div></div>
          <div><label className={LABEL_CLS}>Celular</label><div className="relative"><Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input type="tel" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="+51 999 999 999" className={INPUT_CLS + " pl-9"} /></div></div>
          <div>
            <label className={LABEL_CLS}>Cargo</label>
            <div className="grid grid-cols-2 gap-2">
              {(["Administrador", "Recepcionista"] as const).map((role) => (
                <button key={role} type="button" onClick={() => setForm((f) => ({ ...f, role }))} className={cn("py-2.5 rounded-xl text-sm font-medium border transition-all", form.role === role ? "bg-[#355C7D] border-[#355C7D] text-white" : "border-gray-200 text-gray-600 hover:border-[#355C7D]/30")}>{role}</button>
              ))}
            </div>
          </div>
          <div><label className={LABEL_CLS}>Contraseña temporal</label><div className="relative"><Shield size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input type={showPass ? "text" : "password"} value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} placeholder="••••••••" className={INPUT_CLS + " pl-9 pr-10"} /><button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">{showPass ? <EyeOff size={15} /> : <Eye size={15} />}</button></div></div>
          <div><label className={LABEL_CLS}>Estado</label><select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))} className={INPUT_CLS}><option value="activo">Activo</option><option value="vacaciones">Vacaciones</option><option value="inactivo">Inactivo</option></select></div>
          <div className="flex gap-3 pt-2">
            <button onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-xl text-sm font-medium border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors">Cancelar</button>
            <button onClick={handleSave} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>Guardar</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ─── Reservas ─────────────────────────────────────────────────────────────────

const DEFAULT_RES_FORM = {
  guestId: "1", roomId: "1", personas: "2",
  checkIn: "2025-07-20", checkOut: "2025-07-23",
  desayuno: false, lavanderia: false, transporte: false,
  observaciones: "",
};

function AdminReservas({ navigate, onViewDetail, authToken }: {
  navigate: (p: AdminPageKey) => void;
  onViewDetail: (id: string) => void;
  authToken: string;
}) {
  const [reservations, setReservations] = useState(ALL_RESERVATIONS);
  const [rooms, setRooms] = useState<AdminRoom[]>(ADMIN_ROOMS);
  const [guests, setGuests] = useState<AdminGuest[]>(ADMIN_GUESTS);
  const [filter, setFilter] = useState("todas");
  const [showModal, setShowModal] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [form, setForm] = useState(DEFAULT_RES_FORM);
  const [search, setSearch] = useState("");
  const [filterRoom, setFilterRoom] = useState("");
  const [filterPayment, setFilterPayment] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<any[]>("/reservations", authToken)
      .then((items) => setReservations(items.map(reservationFromApi)))
      .catch(() => undefined);
    apiRequest<AdminRoom[]>("/rooms", authToken)
      .then(setRooms)
      .catch(() => undefined);
    apiRequest<any[]>("/guests", authToken)
      .then((items) => setGuests(items.map(guestFromApi)))
      .catch(() => undefined);
  }, [authToken]);

  const TABS = [
    { key: "todas", label: "Todas" },
    { key: "confirmada", label: "Confirmadas" },
    { key: "pendiente", label: "Pendientes" },
    { key: "en_curso", label: "En curso" },
    { key: "finalizada", label: "Finalizadas" },
    { key: "cancelada", label: "Canceladas" },
  ];

  const filtered = reservations.filter((r) => {
    if (filter !== "todas" && r.status !== filter) return false;
    if (search && !r.guest.toLowerCase().includes(search.toLowerCase()) && !r.id.includes(search)) return false;
    if (filterRoom && !r.room.toLowerCase().includes(filterRoom.toLowerCase())) return false;
    return true;
  });

  const nights = (() => {
    const ci = new Date(form.checkIn); const co = new Date(form.checkOut);
    return Math.max(0, Math.round((co.getTime() - ci.getTime()) / 86400000));
  })();
  const room = rooms.find((r) => r.id === Number(form.roomId));
  const extras = (form.desayuno ? 15 * nights : 0) + (form.lavanderia ? 25 : 0) + (form.transporte ? 50 : 0);
  const totalCost = (room ? room.price * nights : 0) + extras;

  const handleSaveRes = async () => {
    setError("");
    const guest = guests.find((g) => g.id === Number(form.guestId));
    try {
      const saved = await apiRequest<any>("/reservations", authToken, {
        method: "POST",
        body: JSON.stringify({
          guestId: guest?.id,
          guest: guest?.name,
          roomId: Number(form.roomId),
          checkIn: form.checkIn,
          checkOut: form.checkOut,
          guests: Number(form.personas),
          status: "pendiente",
          services: {
            desayuno: form.desayuno,
            lavanderia: form.lavanderia,
            transporte: form.transporte,
          },
          observaciones: form.observaciones,
        }),
      });
      setReservations((r) => [reservationFromApi(saved), ...r]);
      setShowModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la reserva");
    }
  };

  const cancelRes = async (id: string) => {
    setError("");
    try {
      const saved = await apiRequest<any>(`/reservations/${id}`, authToken, { method: "PATCH", body: JSON.stringify({ status: "cancelada" }) });
      setReservations((r) => r.map((x) => x.id === id ? reservationFromApi(saved) : x));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cancelar la reserva");
    }
  };

  const todayCount = reservations.filter(r => r.checkIn === "2025-07-08" || r.checkOut === "2025-07-08").length;
  const checkInPending = reservations.filter(r => r.status === "confirmada" && r.checkIn >= "2025-07-08").length;
  const checkOutPending = reservations.filter(r => r.status === "confirmada" && r.checkOut === "2025-07-08").length;
  const confirmed = reservations.filter(r => r.status === "confirmada").length;
  const cancelled = reservations.filter(r => r.status === "cancelada").length;
  const expectedIncome = reservations.filter(r => r.status === "confirmada").reduce((acc, r) => acc + r.total, 0);

  return (
    <div className="max-w-7xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Gestión de Reservas</h1>
          <p className="text-sm text-gray-500 mt-0.5">{reservations.length} reservas registradas</p>
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity shadow-sm" style={{ background: "linear-gradient(135deg, #F67280, #C06C84)" }}>
          <Plus size={16} />Nueva Reserva
        </button>
      </div>
      {error && <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{error}</div>}

      {/* 6 stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        {[
          { icon: Calendar, label: "Reservas Hoy", value: todayCount, color: "bg-[#355C7D]" },
          { icon: ArrowRight, label: "Check-In Pendientes", value: checkInPending, color: "bg-emerald-500" },
          { icon: ArrowLeft, label: "Check-Out Hoy", value: checkOutPending, color: "bg-orange-400" },
          { icon: CheckCircle, label: "Confirmadas", value: confirmed, color: "bg-[#6C5B7B]" },
          { icon: AlertTriangle, label: "Canceladas", value: cancelled, color: "bg-red-500" },
          { icon: TrendingUp, label: "Ingresos Esperados", value: `S/${expectedIncome.toLocaleString()}`, color: "bg-[#C06C84]" },
        ].map((s, i) => <StatCard key={i} icon={s.icon} label={s.label} value={s.value} color={s.color} />)}
      </div>

      {/* Search + filters */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Buscar por huésped o código..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-8 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20" />
          </div>
          <button onClick={() => setShowFilters(!showFilters)} className={cn("flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-all", showFilters ? "bg-[#355C7D] text-white border-[#355C7D]" : "border-gray-200 text-gray-600 hover:border-gray-300")}>
            <Filter size={14} />Filtros{showFilters ? <ChevronDown size={13} className="rotate-180 transition-transform" /> : <ChevronDown size={13} className="transition-transform" />}
          </button>
        </div>
        {showFilters && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-4 pt-4 border-t border-gray-100">
            <div><label className="block text-xs font-semibold text-gray-400 mb-1.5">Fecha desde</label><input type="date" className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20" /></div>
            <div><label className="block text-xs font-semibold text-gray-400 mb-1.5">Fecha hasta</label><input type="date" className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20" /></div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1.5">Estado</label>
              <select className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20 bg-white" onChange={(e) => setFilter(e.target.value)}>
                <option value="todas">Todos</option><option value="confirmada">Confirmada</option><option value="pendiente">Pendiente</option><option value="finalizada">Finalizada</option><option value="cancelada">Cancelada</option>
              </select>
            </div>
            <div><label className="block text-xs font-semibold text-gray-400 mb-1.5">Habitación</label><input type="text" placeholder="Ej: Suite..." value={filterRoom} onChange={(e) => setFilterRoom(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20" /></div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1.5">Tipo hab.</label>
              <select className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20 bg-white">
                <option>Todos</option><option>Individual</option><option>Doble</option><option>Matrimonial</option><option>Suite</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1.5">Método pago</label>
              <select value={filterPayment} onChange={(e) => setFilterPayment(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20 bg-white">
                <option value="">Todos</option><option>Visa</option><option>Mastercard</option><option>Yape</option><option>Efectivo</option><option>Transferencia</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Filter tabs */}
      <div className="bg-white rounded-2xl p-1.5 border border-gray-100 shadow-sm inline-flex gap-1 mb-4 flex-wrap">
        {TABS.map((t) => <button key={t.key} onClick={() => setFilter(t.key)} className={cn("px-4 py-2 rounded-xl text-xs font-medium transition-all", filter === t.key ? "bg-[#355C7D] text-white shadow-sm" : "text-gray-500 hover:text-gray-700")}>{t.label}</button>)}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/60">
                {["Código","Huésped","Habitación","Check-in","Check-out","Noches","Huéspedes","Total","Estado","Método","Acciones"].map((h) => (
                  <th key={h} className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wider px-3 py-3.5 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((res, i) => (
                <tr key={res.id} className={cn("hover:bg-gray-50/50 transition-colors", i < filtered.length - 1 ? "border-b border-gray-50" : "")}>
                  <td className="px-3 py-3.5 font-mono text-xs font-semibold text-[#355C7D] whitespace-nowrap">{res.id}</td>
                  <td className="px-3 py-3.5">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>{res.guestInitials}</div>
                      <span className="text-sm text-gray-800 whitespace-nowrap">{res.guest}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3.5 text-sm text-gray-600 whitespace-nowrap">{res.room}</td>
                  <td className="px-3 py-3.5 text-sm text-gray-600 whitespace-nowrap">{formatDate(res.checkIn)}</td>
                  <td className="px-3 py-3.5 text-sm text-gray-600 whitespace-nowrap">{formatDate(res.checkOut)}</td>
                  <td className="px-3 py-3.5 text-sm text-gray-600 text-center">{res.nights}</td>
                  <td className="px-3 py-3.5 text-sm text-gray-600 text-center">{res.guests}</td>
                  <td className="px-3 py-3.5 text-sm font-bold text-gray-800 whitespace-nowrap">S/{res.total.toLocaleString()}</td>
                  <td className="px-3 py-3.5"><AdminStatusBadge status={res.status} /></td>
                  <td className="px-3 py-3.5 text-xs text-gray-500 whitespace-nowrap">{PAYMENT_METHODS[res.id] || "—"}</td>
                  <td className="px-3 py-3.5">
                    <div className="flex items-center gap-1">
                      <button onClick={() => onViewDetail(res.id)} title="Ver detalle" className="p-1.5 rounded-lg text-[#355C7D] hover:bg-[#355C7D]/10 transition-colors"><Eye size={13} /></button>
                      <button title="Editar" className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition-colors"><Pencil size={13} /></button>
                      {res.status !== "cancelada" && res.status !== "finalizada" && (
                        <button onClick={() => cancelRes(res.id)} title="Cancelar" className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 transition-colors"><X size={13} /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="py-16 text-center">
            <Calendar size={40} className="text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400 font-medium">No hay reservas que mostrar</p>
            <p className="text-gray-300 text-sm mt-1">Prueba cambiando los filtros</p>
          </div>
        )}
      </div>

      {/* Nueva Reserva Modal */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title="Nueva Reserva" wide>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLS}>Huésped</label>
              <select value={form.guestId} onChange={(e) => setForm((f) => ({ ...f, guestId: e.target.value }))} className={INPUT_CLS}>
                {guests.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </div>
            <div>
              <label className={LABEL_CLS}>Habitación</label>
              <select value={form.roomId} onChange={(e) => setForm((f) => ({ ...f, roomId: e.target.value }))} className={INPUT_CLS}>
                {rooms.filter(r => r.status !== "mantenimiento").map((r) => <option key={r.id} value={r.id}>{r.name} — S/{r.price}/noche</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className={LABEL_CLS}>Personas</label>
              <select value={form.personas} onChange={(e) => setForm((f) => ({ ...f, personas: e.target.value }))} className={INPUT_CLS}>
                {[1,2,3,4].map(n => <option key={n} value={n}>{n} persona{n > 1 ? "s" : ""}</option>)}
              </select>
            </div>
            <div>
              <label className={LABEL_CLS}>Fecha de ingreso</label>
              <input type="date" value={form.checkIn} onChange={(e) => setForm((f) => ({ ...f, checkIn: e.target.value }))} className={INPUT_CLS} />
            </div>
            <div>
              <label className={LABEL_CLS}>Fecha de salida</label>
              <input type="date" value={form.checkOut} onChange={(e) => setForm((f) => ({ ...f, checkOut: e.target.value }))} className={INPUT_CLS} />
            </div>
          </div>

          {/* Servicios adicionales */}
          <div>
            <label className={LABEL_CLS}>Servicios adicionales</label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { key: "desayuno" as const, label: "Desayuno", price: "S/15/noche", icon: UtensilsCrossed },
                { key: "lavanderia" as const, label: "Lavandería", price: "S/25", icon: Wind },
                { key: "transporte" as const, label: "Transporte", price: "S/50", icon: Car },
              ].map(({ key, label, price, icon: Icon }) => (
                <button key={key} type="button" onClick={() => setForm(f => ({ ...f, [key]: !f[key] }))}
                  className={cn("flex flex-col items-start p-3 rounded-xl border text-left transition-all", form[key] ? "bg-[#355C7D]/8 border-[#355C7D]/30 text-[#355C7D]" : "border-gray-200 text-gray-500 hover:border-gray-300")}>
                  <div className="flex items-center gap-2 mb-1"><Icon size={14} /><span className="text-sm font-medium">{label}</span>{form[key] && <Check size={12} className="ml-auto" />}</div>
                  <span className="text-xs opacity-60">{price}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={LABEL_CLS}>Observaciones</label>
            <textarea value={form.observaciones} onChange={(e) => setForm(f => ({ ...f, observaciones: e.target.value }))} rows={2} placeholder="Notas internas, preferencias del huésped..." className={INPUT_CLS + " resize-none"} />
          </div>

          {/* Auto-calculation */}
          <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Resumen de costos</p>
            <div className="space-y-2">
              <div className="flex justify-between text-sm"><span className="text-gray-600">{nights} noche{nights !== 1 ? "s" : ""} × S/{room?.price || 0}</span><span className="font-semibold">S/{(room ? room.price * nights : 0).toLocaleString()}</span></div>
              {form.desayuno && <div className="flex justify-between text-sm"><span className="text-gray-600">Desayuno ({nights} noches)</span><span className="font-semibold">S/{(15 * nights).toLocaleString()}</span></div>}
              {form.lavanderia && <div className="flex justify-between text-sm"><span className="text-gray-600">Lavandería</span><span className="font-semibold">S/25</span></div>}
              {form.transporte && <div className="flex justify-between text-sm"><span className="text-gray-600">Transporte aeropuerto</span><span className="font-semibold">S/50</span></div>}
              <div className="pt-2 border-t border-gray-200 flex justify-between"><span className="font-bold text-gray-800">Total</span><span className="font-bold text-lg text-[#355C7D]">S/{totalCost.toLocaleString()}</span></div>
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <button onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-xl text-sm font-medium border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors">Cancelar</button>
            <button onClick={handleSaveRes} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>Guardar Reserva</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ─── Calendario de Reservas ───────────────────────────────────────────────────

type DayCell = "disponible" | "ocupada" | "reservada" | "mantenimiento" | "checkin" | "checkout";

const CALENDAR_DATA: Record<number, Array<{ from: number; to: number; status: DayCell; guest: string; resId: string }>> = {
  1: [{ from: 18, to: 21, status: "reservada", guest: "Pedro Soto", resId: "PRE-2025-033" }],
  2: [{ from: 12, to: 15, status: "ocupada", guest: "Roberto Lima", resId: "PRE-2025-030" }],
  3: [{ from: 1, to: 8, status: "ocupada", guest: "Turista registrado", resId: "PRE-2025-028" }, { from: 20, to: 25, status: "reservada", guest: "Familia Torres", resId: "PRE-2025-031" }],
  4: [{ from: 7, to: 9, status: "ocupada", guest: "Carlos Rodríguez", resId: "PRE-2025-040" }, { from: 10, to: 13, status: "reservada", guest: "María González", resId: "PRE-2025-037" }],
  5: [{ from: 8, to: 12, status: "ocupada", guest: "Sofía Vargas", resId: "PRE-2025-041" }, { from: 22, to: 28, status: "reservada", guest: "Familia Quispe", resId: "PRE-2025-032" }],
  6: [{ from: 1, to: 31, status: "mantenimiento", guest: "", resId: "" }],
};

function getDayStatus(roomId: number, day: number): { status: DayCell; guest: string } {
  const ranges = CALENDAR_DATA[roomId] || [];
  for (const r of ranges) {
    if (day >= r.from && day <= r.to) return { status: r.status, guest: r.guest };
  }
  return { status: "disponible", guest: "" };
}

const DAY_COLORS: Record<DayCell, string> = {
  disponible: "bg-emerald-100",
  ocupada: "bg-red-400",
  reservada: "bg-amber-300",
  mantenimiento: "bg-gray-300",
  checkin: "bg-emerald-500",
  checkout: "bg-orange-400",
};

function AdminCalendario() {
  const [monthOffset, setMonthOffset] = useState(0);
  const base = new Date(2025, 6 + monthOffset, 1);
  const year = base.getFullYear();
  const month = base.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const MONTH_NAMES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string } | null>(null);

  return (
    <div className="max-w-7xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Calendario de Reservas</h1>
          <p className="text-sm text-gray-500 mt-0.5">Vista de ocupación por habitación</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setMonthOffset(o => o - 1)} className="p-2 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-colors"><ChevronLeft size={16} /></button>
          <span className="min-w-[140px] text-center text-sm font-semibold text-gray-800 bg-white border border-gray-200 px-4 py-2 rounded-xl">{MONTH_NAMES[month]} {year}</span>
          <button onClick={() => setMonthOffset(o => o + 1)} className="p-2 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-colors"><ChevronRight size={16} /></button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 mb-5 bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
        {[{ color: "bg-emerald-100 border border-emerald-200", label: "Disponible" }, { color: "bg-red-400", label: "Ocupada" }, { color: "bg-amber-300", label: "Reservada" }, { color: "bg-gray-300", label: "Mantenimiento" }].map(({ color, label }) => (
          <div key={label} className="flex items-center gap-2">
            <span className={`w-4 h-4 rounded-md flex-shrink-0 ${color}`} />
            <span className="text-xs font-medium text-gray-600">{label}</span>
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <div style={{ minWidth: `${140 + daysInMonth * 36}px` }}>
            {/* Header row: days */}
            <div className="flex border-b border-gray-100 bg-gray-50/60 sticky top-0 z-10">
              <div className="w-36 flex-shrink-0 px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Habitación</div>
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => (
                <div key={d} className={cn("w-9 flex-shrink-0 text-center py-3 text-xs font-semibold", d === 8 ? "text-[#355C7D] bg-[#355C7D]/5" : "text-gray-400")}>
                  {d}
                </div>
              ))}
            </div>

            {/* Room rows */}
            {ADMIN_ROOMS.map((room) => (
              <div key={room.id} className="flex border-b border-gray-50 last:border-0 hover:bg-gray-50/30 transition-colors">
                <div className="w-36 flex-shrink-0 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-8 rounded-full flex-shrink-0" style={{ background: room.status === "mantenimiento" ? "#9ca3af" : room.status === "ocupada" ? "#f87171" : room.status === "reservada" ? "#fbbf24" : "#34d399" }} />
                    <div>
                      <p className="text-xs font-semibold text-gray-700 leading-tight">{room.number}</p>
                      <p className="text-xs text-gray-400 leading-tight truncate max-w-[90px]">{room.name.replace("Habitación ", "").replace("Suite ", "")}</p>
                    </div>
                  </div>
                </div>
                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => {
                  const { status, guest } = monthOffset === 0 ? getDayStatus(room.id, d) : { status: "disponible" as DayCell, guest: "" };
                  const isToday = d === 8 && monthOffset === 0;
                  return (
                    <div key={d}
                      className={cn("w-9 flex-shrink-0 py-1.5 px-0.5 flex items-center justify-center relative cursor-pointer group", isToday ? "bg-[#355C7D]/5" : "")}
                      onMouseEnter={(e) => {
                        if (guest) setTooltip({ x: e.clientX, y: e.clientY, text: `${guest}\n${MONTH_NAMES[month].slice(0,3)} ${d}` });
                      }}
                      onMouseLeave={() => setTooltip(null)}
                    >
                      <div className={cn("w-7 h-7 rounded-lg transition-all", DAY_COLORS[status], status !== "disponible" ? "group-hover:opacity-80" : "group-hover:bg-emerald-200")} />
                      {isToday && <div className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#355C7D]" />}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {tooltip && (
        <div className="fixed z-50 bg-gray-800 text-white text-xs rounded-lg px-3 py-2 pointer-events-none shadow-xl" style={{ top: tooltip.y - 50, left: tooltip.x + 10, whiteSpace: "pre-line" }}>
          {tooltip.text}
        </div>
      )}
    </div>
  );
}

// ─── Detalle de Reserva ───────────────────────────────────────────────────────

function AdminDetalleReserva({ resId, navigate }: { resId: string; navigate: (p: AdminPageKey) => void }) {
  const res = ALL_RESERVATIONS.find((r) => r.id === resId) || ALL_RESERVATIONS[0];
  const room = ADMIN_ROOMS[0];
  const [status, setStatus] = useState(res.status);
  const paymentMethod = PAYMENT_METHODS[res.id] || "Visa ****4321";
  const nights = res.nights;
  const pricePerNight = Math.floor(res.total / nights);
  const subtotal = res.total / 1.18;
  const tax = res.total - subtotal;

  return (
    <div className="max-w-6xl">
      {/* Breadcrumb + back */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate("admin-reservas")} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 transition-colors font-medium">
          <ArrowLeft size={16} />Reservas
        </button>
        <span className="text-gray-300">/</span>
        <span className="text-sm font-semibold text-gray-800">{res.id}</span>
        <div className="ml-2"><AdminStatusBadge status={status} /></div>
      </div>

      {/* Action bar */}
      <div className="flex flex-wrap gap-2 mb-6">
        <button className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"><Pencil size={14} />Editar</button>
        {status !== "cancelada" && status !== "finalizada" && (
          <button onClick={() => setStatus("cancelada")} className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border border-red-200 text-red-500 hover:bg-red-50 transition-colors"><X size={14} />Cancelar reserva</button>
        )}
        {status === "confirmada" && (
          <button onClick={() => setStatus("finalizada")} className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}><CheckCircle size={14} />Registrar Check-In</button>
        )}
        {status === "finalizada" && (
          <button className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity" style={{ background: "linear-gradient(135deg, #6C5B7B, #C06C84)" }}><ArrowRight size={14} />Registrar Check-Out</button>
        )}
        <button className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors ml-auto"><Printer size={14} />Imprimir comprobante</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-5">
          {/* Guest card */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-800 mb-4">Datos del Huésped</h3>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white text-xl font-bold flex-shrink-0" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>{res.guestInitials}</div>
              <div className="flex-1">
                <p className="font-bold text-gray-800">{res.guest}</p>
                <div className="flex flex-wrap gap-4 mt-2 text-sm text-gray-500">
                  <div className="flex items-center gap-1.5"><Mail size={13} className="text-[#355C7D]" />huésped@example.com</div>
                  <div className="flex items-center gap-1.5"><Phone size={13} className="text-[#355C7D]" />+51 999 123 456</div>
                  <div className="flex items-center gap-1.5"><FileText size={13} className="text-[#355C7D]" />DNI: 87654321</div>
                </div>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#355C7D]/10 text-[#355C7D]">4 reservas previas</span>
            </div>
          </div>

          {/* Room card */}
          <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100">
            <div className="relative h-52">
              <img src={room.image} alt={room.name} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
              <div className="absolute bottom-4 left-4">
                <p className="text-white font-bold text-lg">{res.room}</p>
                <p className="text-white/70 text-sm">Piso {room.floor} · Nro. {room.number}</p>
              </div>
            </div>
            <div className="p-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                {[
                  { label: "Check-in", value: formatDate(res.checkIn) },
                  { label: "Check-out", value: formatDate(res.checkOut) },
                  { label: "Noches", value: `${nights} noche${nights !== 1 ? "s" : ""}` },
                  { label: "Huéspedes", value: `${res.guests} persona${res.guests !== 1 ? "s" : ""}` },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-0.5">{label}</p>
                    <p className="text-sm font-semibold text-gray-800">{value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Services */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-800 mb-4">Servicios Contratados</h3>
            <div className="grid grid-cols-3 gap-3">
              {[
                { icon: Wifi, label: "WiFi Gratis", included: true },
                { icon: UtensilsCrossed, label: "Desayuno", included: true },
                { icon: Wind, label: "Lavandería", included: false },
                { icon: Car, label: "Transporte", included: true },
                { icon: Bath, label: "Baño privado", included: true },
                { icon: Tv, label: "Smart TV", included: true },
              ].map(({ icon: Icon, label, included }) => (
                <div key={label} className={cn("flex items-center gap-2 p-3 rounded-xl border text-sm", included ? "bg-emerald-50 border-emerald-100 text-emerald-700" : "bg-gray-50 border-gray-100 text-gray-400 line-through")}>
                  <Icon size={14} className="flex-shrink-0" />
                  <span className="text-xs font-medium">{label}</span>
                  {included && <Check size={11} className="ml-auto flex-shrink-0" />}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-5">
          {/* Price breakdown */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-800 mb-4">Desglose de Precios</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm"><span className="text-gray-600">{nights} noche{nights !== 1 ? "s" : ""} × S/{pricePerNight}</span><span>S/{(pricePerNight * nights).toLocaleString()}</span></div>
              <div className="flex justify-between text-sm"><span className="text-gray-600">Desayuno ({nights}×S/15)</span><span>S/{(15 * nights).toLocaleString()}</span></div>
              <div className="flex justify-between text-sm"><span className="text-gray-600">Transporte</span><span>S/50</span></div>
              <div className="flex justify-between text-sm text-gray-500 pt-2 border-t border-gray-100"><span>Subtotal</span><span>S/{subtotal.toFixed(0)}</span></div>
              <div className="flex justify-between text-sm text-gray-500"><span>IGV (18%)</span><span>S/{tax.toFixed(0)}</span></div>
              <div className="flex justify-between font-bold text-gray-800 text-base pt-2 border-t border-gray-200">
                <span>Total</span>
                <span className="text-[#355C7D]">S/{res.total.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Payment info */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-800 mb-4">Método de Pago</h3>
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl mb-3">
              <div className="w-9 h-9 rounded-lg bg-[#355C7D]/10 flex items-center justify-center flex-shrink-0"><CreditCard size={16} className="text-[#355C7D]" /></div>
              <div>
                <p className="text-sm font-semibold text-gray-800">{paymentMethod}</p>
                <p className="text-xs text-gray-400">Pago procesado el {formatDate(res.checkIn)}</p>
              </div>
            </div>
            <button className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors">
              <Download size={14} />Descargar comprobante
            </button>
          </div>

          {/* Reservation info */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-800 mb-4">Información</h3>
            <div className="space-y-3">
              {[
                { label: "Código", value: res.id },
                { label: "Estado", value: <AdminStatusBadge status={status} /> },
                { label: "Creada el", value: "08 Jul 2025" },
                { label: "Última actualización", value: "08 Jul 2025" },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-center justify-between">
                  <span className="text-xs text-gray-400">{label}</span>
                  <span className="text-sm font-semibold text-gray-800">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Pagos ────────────────────────────────────────────────────────────────────

const DEFAULT_PAYMENT_FORM = { reservation: "", amount: "", method: "Efectivo", date: "2025-07-08", observaciones: "" };

function AdminPagos({ authToken }: { authToken: string }) {
  const [payments, setPayments] = useState(ADMIN_PAYMENTS);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(DEFAULT_PAYMENT_FORM);
  const [reservations, setReservations] = useState(ALL_RESERVATIONS);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<any[]>("/payments", authToken)
      .then((items) => setPayments(items.map(paymentFromApi)))
      .catch(() => undefined);
    apiRequest<any[]>("/reservations", authToken)
      .then((items) => setReservations(items.map(reservationFromApi)))
      .catch(() => undefined);
  }, [authToken]);

  const METHODS = [
    { key: "Efectivo", label: "Efectivo", icon: Banknote },
    { key: "Yape", label: "Yape", icon: Smartphone },
    { key: "Plin", label: "Plin", icon: Smartphone },
    { key: "Visa", label: "Visa", icon: CreditCard },
    { key: "Mastercard", label: "Mastercard", icon: CreditCard },
    { key: "Transferencia", label: "Transferencia", icon: ArrowRight },
  ];

  const handleSave = async () => {
    setError("");
    const res = reservations.find(r => r.id === form.reservation);
    try {
      const saved = await apiRequest<any>("/payments", authToken, {
        method: "POST",
        body: JSON.stringify({
          reservationId: form.reservation,
          guest: res?.guest || "Huésped",
          amount: Number(form.amount),
          method: form.method,
          date: form.date,
          status: "completado",
          observaciones: form.observaciones,
        }),
      });
      setPayments(p => [paymentFromApi(saved), ...p]);
      setForm(DEFAULT_PAYMENT_FORM);
      setShowModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo registrar el pago");
    }
  };

  const ingresos_hoy = payments.filter(p => p.date === "2025-07-08" && p.status === "completado").reduce((a, p) => a + p.amount, 0);
  const ingresos_mes = payments.filter(p => p.date.startsWith("2025-07") && p.status === "completado").reduce((a, p) => a + p.amount, 0);
  const pendientes = payments.filter(p => p.status === "pendiente").length;
  const completados = payments.filter(p => p.status === "completado").length;

  return (
    <div className="max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-xl font-bold text-gray-800">Gestión de Pagos</h1><p className="text-sm text-gray-500 mt-0.5">Historial de transacciones</p></div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity shadow-sm" style={{ background: "linear-gradient(135deg, #F67280, #C06C84)" }}><Plus size={16} />Registrar Pago</button>
      </div>
      {error && <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{error}</div>}

      {/* 4 stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <StatCard icon={TrendingUp} label="Ingresos Hoy" value={`S/${ingresos_hoy.toLocaleString()}`} color="bg-emerald-500" trend={8} />
        <StatCard icon={TrendingUp} label="Ingresos del Mes" value={`S/${ingresos_mes.toLocaleString()}`} color="bg-[#355C7D]" trend={15} />
        <StatCard icon={Clock} label="Pagos Pendientes" value={pendientes} color="bg-amber-400" />
        <StatCard icon={CheckCircle} label="Pagos Completados" value={completados} color="bg-[#6C5B7B]" />
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-800">Historial de pagos</h3>
          <button className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-700 border border-gray-200 px-3 py-1.5 rounded-lg transition-colors"><Download size={13} />Exportar</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/60">
                {["ID Pago","Huésped","Reserva","Método","Monto","Fecha","Estado","Acciones"].map((h) => (
                  <th key={h} className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wider px-5 py-3.5 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {payments.map((p, i) => (
                <tr key={p.id} className={cn("hover:bg-gray-50/50 transition-colors", i < payments.length - 1 ? "border-b border-gray-50" : "")}>
                  <td className="px-5 py-4 font-mono text-xs font-semibold text-[#355C7D]">{p.id}</td>
                  <td className="px-5 py-4 text-sm font-medium text-gray-800">{p.guest}</td>
                  <td className="px-5 py-4 font-mono text-xs text-gray-500">{p.reservation}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1.5">
                      {p.method.includes("Visa") || p.method.includes("Mastercard") ? <CreditCard size={13} className="text-gray-400" /> : p.method === "Yape" || p.method === "Plin" ? <Smartphone size={13} className="text-gray-400" /> : <Banknote size={13} className="text-gray-400" />}
                      <span className="text-sm text-gray-600">{p.method}</span>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-sm font-bold text-gray-800">S/{p.amount.toLocaleString()}</td>
                  <td className="px-5 py-4 text-sm text-gray-500 whitespace-nowrap">{formatDate(p.date)}</td>
                  <td className="px-5 py-4"><AdminStatusBadge status={p.status} /></td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1.5">
                      <button className="p-1.5 rounded-lg text-[#355C7D] hover:bg-[#355C7D]/10 transition-colors" title="Ver"><Eye size={14} /></button>
                      <button className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition-colors" title="Descargar comprobante"><Download size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Registrar Pago Modal */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title="Registrar Pago">
        <div className="p-6 space-y-4">
          <div>
            <label className={LABEL_CLS}>Código de reserva</label>
            <select value={form.reservation} onChange={(e) => setForm(f => ({ ...f, reservation: e.target.value }))} className={INPUT_CLS}>
              <option value="">Seleccionar reserva...</option>
              {reservations.map(r => <option key={r.id} value={r.id}>{r.id} — {r.guest} (S/{r.total})</option>)}
            </select>
          </div>
          <div>
            <label className={LABEL_CLS}>Monto (S/)</label>
            <input type="number" value={form.amount} onChange={(e) => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="0.00" className={INPUT_CLS} />
          </div>
          <div>
            <label className={LABEL_CLS}>Método de pago</label>
            <div className="grid grid-cols-3 gap-2">
              {METHODS.map(({ key, label, icon: Icon }) => (
                <button key={key} type="button" onClick={() => setForm(f => ({ ...f, method: key }))}
                  className={cn("flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-medium transition-all", form.method === key ? "bg-[#355C7D] border-[#355C7D] text-white" : "border-gray-200 text-gray-600 hover:border-gray-300")}>
                  <Icon size={14} className="flex-shrink-0" />{label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className={LABEL_CLS}>Fecha</label>
            <input type="date" value={form.date} onChange={(e) => setForm(f => ({ ...f, date: e.target.value }))} className={INPUT_CLS} />
          </div>
          <div>
            <label className={LABEL_CLS}>Observaciones</label>
            <textarea value={form.observaciones} onChange={(e) => setForm(f => ({ ...f, observaciones: e.target.value }))} rows={2} placeholder="Notas adicionales..." className={INPUT_CLS + " resize-none"} />
          </div>
          <div className="flex gap-3 pt-1">
            <button onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-xl text-sm font-medium border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors">Cancelar</button>
            <button onClick={handleSave} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>Registrar Pago</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ─── Reportes ─────────────────────────────────────────────────────────────────

const CHART_TOP_ROOMS = [
  { hab: "Matrimonial 202", reservas: 47 },
  { hab: "Suite Familiar 301", reservas: 38 },
  { hab: "Suite Premium 401", reservas: 29 },
  { hab: "Doble 201", reservas: 24 },
  { hab: "Individual 101", reservas: 18 },
];

const CHART_SERVICES = [
  { servicio: "Desayuno", uso: 78 },
  { servicio: "Lavandería", uso: 45 },
  { servicio: "Transporte", uso: 32 },
  { servicio: "WiFi", uso: 98 },
  { servicio: "TV", uso: 88 },
];

const CHART_FREQUENT = [
  { nombre: "Sofía Vargas", reservas: 6 },
  { nombre: "María González", reservas: 4 },
  { nombre: "Juan Pérez", reservas: 3 },
  { nombre: "Carlos Rodríguez", reservas: 2 },
  { nombre: "Ana Flores", reservas: 1 },
];

function AdminReportes() {
  const [yearFilter, setYearFilter] = useState("2025");
  const [monthFilter, setMonthFilter] = useState("todos");
  const [typeFilter, setTypeFilter] = useState("todos");

  const totalIngresos = CHART_INCOME.reduce((a, c) => a + c.ingresos, 0);
  const avgOccupation = Math.round(CHART_OCCUPATION.reduce((a, c) => a + c.ocupacion, 0) / CHART_OCCUPATION.length);
  const totalReservas = CHART_RESERVATIONS.reduce((a, c) => a + c.reservas, 0);

  return (
    <div className="max-w-7xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Reportes y Análisis</h1>
          <p className="text-sm text-gray-500 mt-0.5">Rendimiento del hotel · Año 2025</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"><Download size={14} />Exportar reporte</button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-6 flex flex-wrap gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Año</label>
          <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)} className="px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20">
            <option>2025</option><option>2024</option><option>2023</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Mes</label>
          <select value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} className="px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20">
            <option value="todos">Todos</option>
            {["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"].map(m => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Tipo hab.</label>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20">
            <option value="todos">Todos</option><option>Individual</option><option>Doble</option><option>Matrimonial</option><option>Familiar</option><option>Suite</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Estado</label>
          <select className="px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20">
            <option>Todos</option><option>Confirmada</option><option>Finalizada</option>
          </select>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        {[
          { icon: TrendingUp, label: "Ingresos Totales", value: `S/${(totalIngresos/1000).toFixed(0)}k`, color: "bg-[#355C7D]", trend: 15 },
          { icon: BedDouble, label: "Ocupación Prom.", value: `${avgOccupation}%`, color: "bg-emerald-500", trend: 5 },
          { icon: Calendar, label: "Reservas Totales", value: totalReservas, color: "bg-[#6C5B7B]", trend: 8 },
          { icon: AlertTriangle, label: "Cancelaciones", value: 18, color: "bg-red-400", trend: -3 },
          { icon: Users, label: "Clientes Nuevos", value: 24, color: "bg-[#C06C84]", trend: 12 },
          { icon: Star, label: "Clientes Recurrentes", value: 31, color: "bg-amber-400", trend: 6 },
        ].map((s, i) => <StatCard key={i} icon={s.icon} label={s.label} value={s.value} color={s.color} trend={s.trend} />)}
      </div>

      {/* Charts 2×3 grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. Ingresos mensuales */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-800">Ingresos mensuales</h3>
            <span className="text-xs text-gray-400 bg-gray-50 px-2.5 py-1 rounded-full">Año 2025</span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={CHART_INCOME} margin={{ top: 4, right: 10, left: -10, bottom: 0 }}>
              <defs><linearGradient id="rInc" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#355C7D" stopOpacity={0.15} /><stop offset="95%" stopColor="#355C7D" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis dataKey="mes" tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} tickFormatter={(v) => `S/${(v/1000).toFixed(0)}k`} />
              <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [`S/${Number(v).toLocaleString()}`, "Ingresos"]} />
              <Area type="monotone" dataKey="ingresos" stroke="#355C7D" strokeWidth={2} fill="url(#rInc)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* 2. Reservas mensuales */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-800">Reservas mensuales</h3>
            <span className="text-xs text-gray-400 bg-gray-50 px-2.5 py-1 rounded-full">Año 2025</span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={CHART_RESERVATIONS} margin={{ top: 4, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis dataKey="mes" tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="reservas" name="Reservas" fill="#6C5B7B" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* 3. Ocupación */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-800">Ocupación del hotel (%)</h3>
            <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">Promedio {avgOccupation}%</span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={CHART_OCCUPATION} margin={{ top: 4, right: 10, left: -20, bottom: 0 }}>
              <defs><linearGradient id="rOcc" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#C06C84" stopOpacity={0.15} /><stop offset="95%" stopColor="#C06C84" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis dataKey="mes" tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
              <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [`${v}%`, "Ocupación"]} />
              <Area type="monotone" dataKey="ocupacion" stroke="#C06C84" strokeWidth={2} fill="url(#rOcc)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* 4. Habitaciones más reservadas */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <h3 className="font-semibold text-gray-800 mb-4">Habitaciones más reservadas</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={CHART_TOP_ROOMS} layout="vertical" margin={{ top: 4, right: 20, left: 20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="hab" tick={{ fontSize: 10, fill: "#6b7280" }} axisLine={false} tickLine={false} width={90} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="reservas" name="Reservas" fill="#F8B195" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* 5. Tipos de habitación */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <h3 className="font-semibold text-gray-800 mb-2">Distribución por tipo</h3>
          <div className="flex items-center">
            <ResponsiveContainer width="55%" height={200}>
              <PieChart>
                <Pie data={CHART_ROOM_TYPES} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={2}>
                  {CHART_ROOM_TYPES.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [`${v}%`, "Reservas"]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-2">
              {CHART_ROOM_TYPES.map((t) => (
                <div key={t.name} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ background: t.color }} /><span className="text-gray-600 text-xs">{t.name}</span></div>
                  <span className="font-semibold text-gray-700 text-xs">{t.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 6. Servicios más utilizados */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <h3 className="font-semibold text-gray-800 mb-4">Servicios más utilizados (%)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={CHART_SERVICES} margin={{ top: 4, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis dataKey="servicio" tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
              <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [`${v}%`, "Uso"]} />
              <Bar dataKey="uso" name="Uso" fill="#F67280" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

// ─── Configuración ────────────────────────────────────────────────────────────

type ConfigTab = "general" | "politicas" | "habitaciones" | "usuarios" | "seguridad" | "apariencia";

function Toggle({ value, onChange }: { value: boolean; onChange: () => void }) {
  return (
    <button onClick={onChange} className={cn("w-10 h-6 rounded-full transition-colors relative flex-shrink-0", value ? "bg-[#355C7D]" : "bg-gray-200")}>
      <div className={cn("absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform", value ? "translate-x-5" : "translate-x-1")} />
    </button>
  );
}

function AdminConfig() {
  const [tab, setTab] = useState<ConfigTab>("general");
  const [showPass, setShowPass] = useState(false);
  const [policies, setPolicies] = useState({ mascotas: false, fumadores: false });
  const [notif, setNotif] = useState({ nuevaReserva: true, checkin: true, pago: true, cancelacion: false });
  const [twoFA, setTwoFA] = useState(false);
  const [primaryColor, setPrimaryColor] = useState("#355C7D");
  const [theme, setTheme] = useState<"claro" | "oscuro">("claro");
  const [currency, setCurrency] = useState("PEN");
  const [taxRate, setTaxRate] = useState("18");

  const TABS: { key: ConfigTab; label: string; icon: ElementType }[] = [
    { key: "general", label: "Info. General", icon: Building2 },
    { key: "politicas", label: "Políticas", icon: FileText },
    { key: "habitaciones", label: "Habitaciones", icon: BedDouble },
    { key: "usuarios", label: "Usuarios", icon: UserCog },
    { key: "seguridad", label: "Seguridad", icon: Lock },
    { key: "apariencia", label: "Apariencia", icon: Palette },
  ];

  const SAVE_BTN = (
    <button className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>Guardar cambios</button>
  );

  return (
    <div className="max-w-4xl">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-800">Configuración del Hotel</h1>
        <p className="text-sm text-gray-500 mt-0.5">Gestiona toda la configuración de tu hotel</p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 bg-white border border-gray-200 rounded-2xl p-1.5 mb-6 overflow-x-auto">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setTab(key)} className={cn("flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap flex-shrink-0", tab === key ? "bg-[#355C7D] text-white shadow-sm" : "text-gray-500 hover:text-gray-700")}>
            <Icon size={15} />{label}
          </button>
        ))}
      </div>

      {/* Pestaña 1: Información General */}
      {tab === "general" && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-800 mb-5">Identidad del Hotel</h3>
            <div className="flex items-start gap-6 mb-6">
              <div className="text-center">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#355C7D] to-[#6C5B7B] flex items-center justify-center text-white text-3xl font-bold mb-2">P</div>
                <button className="text-xs text-[#355C7D] font-medium hover:underline">Cambiar logo</button>
              </div>
              <div className="flex-1 grid grid-cols-2 gap-4">
                <div className="col-span-2"><label className={LABEL_CLS}>Nombre del hotel</label><input defaultValue="Hotel Premier" className={INPUT_CLS} /></div>
                <div className="col-span-2"><label className={LABEL_CLS}>Descripción</label><textarea rows={2} defaultValue="Hotel moderno ubicado en el corazón de Tacna, Perú." className={INPUT_CLS + " resize-none"} /></div>
                <div><label className={LABEL_CLS}>RUC</label><input defaultValue="20600999001" className={INPUT_CLS} /></div>
                <div><label className={LABEL_CLS}>Horario de atención</label><input defaultValue="24 horas, 7 días" className={INPUT_CLS} /></div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className={LABEL_CLS}>Correo</label><div className="relative"><Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input defaultValue="info@hotelpremier.pe" className={INPUT_CLS + " pl-9"} /></div></div>
              <div><label className={LABEL_CLS}>Teléfono</label><div className="relative"><Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input defaultValue="+51 052 123 456" className={INPUT_CLS + " pl-9"} /></div></div>
              <div className="col-span-2"><label className={LABEL_CLS}>Dirección</label><div className="relative"><MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input defaultValue="Av. Bolognesi 125, Tacna" className={INPUT_CLS + " pl-9"} /></div></div>
              <div><label className={LABEL_CLS}>Ciudad</label><input defaultValue="Tacna" className={INPUT_CLS} /></div>
              <div><label className={LABEL_CLS}>Departamento</label><input defaultValue="Tacna" className={INPUT_CLS} /></div>
              <div><label className={LABEL_CLS}>País</label><div className="relative"><Globe size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input defaultValue="Perú" className={INPUT_CLS + " pl-9"} /></div></div>
              <div><label className={LABEL_CLS}>Enlace Google Maps</label><input placeholder="https://maps.google.com/..." className={INPUT_CLS} /></div>
            </div>
            <div className="flex justify-end mt-5">{SAVE_BTN}</div>
          </div>
        </div>
      )}

      {/* Pestaña 2: Políticas */}
      {tab === "politicas" && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-800 mb-5">Horarios</h3>
            <div className="grid grid-cols-3 gap-4">
              {[{ l: "Check-in", v: "15:00" }, { l: "Check-out", v: "12:00" }, { l: "Tiempo máx. sin confirmar (h)", v: "24" }].map(({ l, v }) => (
                <div key={l}><label className={LABEL_CLS}>{l}</label><div className="relative"><Clock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input defaultValue={v} className={INPUT_CLS + " pl-9"} /></div></div>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-800 mb-5">Políticas de cancelación</h3>
            <textarea rows={4} defaultValue="Las cancelaciones realizadas con más de 48 horas de anticipación recibirán un reembolso del 100%. Las cancelaciones con menos de 48 horas de anticipación no son reembolsables." className={INPUT_CLS + " resize-none"} />
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-800 mb-5">Otras políticas</h3>
            <div className="space-y-4">
              {[
                { key: "mascotas" as const, label: "Se permiten mascotas", desc: "Los huéspedes pueden traer mascotas al hotel" },
                { key: "fumadores" as const, label: "Área de fumadores", desc: "El hotel tiene zonas habilitadas para fumadores" },
              ].map(({ key, label, desc }) => (
                <div key={key} className="flex items-start justify-between py-4 border-b border-gray-50 last:border-0">
                  <div>
                    <p className="text-sm font-semibold text-gray-700">{label}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{desc}</p>
                  </div>
                  <Toggle value={policies[key]} onChange={() => setPolicies(p => ({ ...p, [key]: !p[key] }))} />
                </div>
              ))}
            </div>
          </div>
          <div className="flex justify-end">{SAVE_BTN}</div>
        </div>
      )}

      {/* Pestaña 3: Habitaciones */}
      {tab === "habitaciones" && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-800 mb-5">Tipos de Habitaciones</h3>
            <div className="space-y-2">
              {["Individual", "Doble", "Matrimonial", "Familiar", "Suite"].map((t) => (
                <div key={t} className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0">
                  <span className="text-sm font-medium text-gray-700">{t}</span>
                  <div className="flex items-center gap-2">
                    <button className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition-colors"><Pencil size={13} /></button>
                    <button className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 transition-colors"><Trash2 size={13} /></button>
                  </div>
                </div>
              ))}
            </div>
            <button className="flex items-center gap-2 mt-4 text-sm font-medium text-[#355C7D] hover:underline"><Plus size={14} />Agregar tipo de habitación</button>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-800 mb-4">Servicios Disponibles</h3>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(AMENITY_INFO).map(([key, info]) => {
                const Icon = info.icon;
                return <div key={key} className="flex items-center gap-2 px-3 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-600"><Icon size={14} className="text-[#355C7D]" />{info.label}</div>;
              })}
            </div>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-800 mb-5">Finanzas</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={LABEL_CLS}>Tasa IGV (%)</label>
                <input type="number" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} className={INPUT_CLS} />
              </div>
              <div>
                <label className={LABEL_CLS}>Moneda</label>
                <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={INPUT_CLS}>
                  <option value="PEN">PEN — Sol Peruano</option>
                  <option value="USD">USD — Dólar Americano</option>
                </select>
              </div>
            </div>
          </div>
          <div className="flex justify-end">{SAVE_BTN}</div>
        </div>
      )}

      {/* Pestaña 4: Usuarios */}
      {tab === "usuarios" && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-semibold text-gray-800">Equipo del Hotel</h3>
              <button className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white hover:opacity-90" style={{ background: "linear-gradient(135deg, #F67280, #C06C84)" }}><Plus size={13} />Agregar usuario</button>
            </div>
            <div className="space-y-2">
              {ADMIN_EMPLOYEES.map((emp) => (
                <div key={emp.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                  <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style={{ background: emp.role === "Administrador" ? "linear-gradient(135deg, #355C7D, #6C5B7B)" : "linear-gradient(135deg, #6C5B7B, #C06C84)" }}>{emp.initials}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800">{emp.name}</p>
                    <p className="text-xs text-gray-400">{emp.email}</p>
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${emp.role === "Administrador" ? "bg-[#355C7D]/10 text-[#355C7D]" : "bg-[#6C5B7B]/10 text-[#6C5B7B]"}`}>{emp.role}</span>
                  <button className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition-colors"><Pencil size={13} /></button>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-800 mb-4">Permisos por Rol</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left text-xs font-semibold text-gray-400 uppercase py-2 pr-4">Módulo</th>
                    <th className="text-center text-xs font-semibold text-gray-400 uppercase py-2 px-3">Admin</th>
                    <th className="text-center text-xs font-semibold text-gray-400 uppercase py-2 px-3">Recepción</th>
                  </tr>
                </thead>
                <tbody>
                  {[["Dashboard","✓","✓"],["Reservas","✓","✓"],["Pagos","✓","✓"],["Habitaciones","✓","Ver"],["Huéspedes","✓","✓"],["Empleados","✓","—"],["Reportes","✓","—"],["Configuración","✓","—"]].map(([mod, admin, rec]) => (
                    <tr key={mod} className="border-b border-gray-50 last:border-0">
                      <td className="py-2.5 pr-4 font-medium text-gray-700">{mod}</td>
                      <td className="text-center py-2.5 px-3 text-emerald-600 font-semibold">{admin}</td>
                      <td className="text-center py-2.5 px-3 text-gray-500">{rec}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Pestaña 5: Seguridad */}
      {tab === "seguridad" && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-800 mb-5">Cambiar Contraseña</h3>
            <div className="space-y-4 max-w-sm">
              {[{ l: "Contraseña actual", ph: "••••••••" }, { l: "Nueva contraseña", ph: "••••••••" }, { l: "Confirmar nueva contraseña", ph: "••••••••" }].map(({ l, ph }) => (
                <div key={l}>
                  <label className={LABEL_CLS}>{l}</label>
                  <div className="relative">
                    <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input type={showPass ? "text" : "password"} placeholder={ph} className={INPUT_CLS + " pl-9 pr-10"} />
                    <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">{showPass ? <EyeOff size={15} /> : <Eye size={15} />}</button>
                  </div>
                </div>
              ))}
              <button className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>Actualizar contraseña</button>
            </div>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-gray-800">Autenticación en dos pasos</h3>
                <p className="text-sm text-gray-500 mt-1">Agrega una capa adicional de seguridad a tu cuenta.</p>
              </div>
              <Toggle value={twoFA} onChange={() => setTwoFA(!twoFA)} />
            </div>
            {twoFA && (
              <div className="mt-4 p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                <p className="text-sm text-emerald-700 font-medium">2FA activado. Se enviará un código a tu correo registrado al iniciar sesión.</p>
              </div>
            )}
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-800 mb-4">Sesiones activas</h3>
            {[
              { device: "Chrome · Windows 11", location: "Tacna, Perú", time: "Ahora", current: true },
              { device: "Safari · iPhone 14", location: "Lima, Perú", time: "Hace 2 horas", current: false },
            ].map((s, i) => (
              <div key={i} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
                <div>
                  <p className="text-sm font-medium text-gray-700">{s.device}</p>
                  <p className="text-xs text-gray-400">{s.location} · {s.time}</p>
                </div>
                {s.current ? <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">Sesión actual</span> : <button className="text-xs text-red-500 font-medium hover:underline">Cerrar</button>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pestaña 6: Apariencia */}
      {tab === "apariencia" && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-800 mb-5">Identidad Visual</h3>
            <div className="flex items-start gap-6 mb-6">
              <div className="text-center">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#355C7D] to-[#6C5B7B] flex items-center justify-center text-white text-3xl font-bold mb-2">P</div>
                <button className="text-xs text-[#355C7D] font-medium hover:underline">Cambiar logo</button>
              </div>
              <div className="flex-1">
                <p className="text-sm text-gray-600 mb-1 font-medium">Logotipo actual</p>
                <p className="text-xs text-gray-400 mb-3">Recomendado: 200×200px, PNG transparente</p>
                <div className="border-2 border-dashed border-gray-200 rounded-xl p-4 text-center hover:border-[#355C7D]/30 transition-colors cursor-pointer">
                  <p className="text-sm text-gray-400">Arrastra o haz clic para subir</p>
                </div>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-800 mb-5">Colores</h3>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className={LABEL_CLS}>Color principal</label>
                <div className="flex gap-2 flex-wrap mb-3">
                  {["#355C7D","#6C5B7B","#C06C84","#F67280","#F8B195","#1a1a2e"].map(c => (
                    <button key={c} onClick={() => setPrimaryColor(c)} className={cn("w-8 h-8 rounded-lg transition-all", primaryColor === c ? "ring-2 ring-offset-2 ring-gray-400 scale-110" : "hover:scale-105")} style={{ background: c }} />
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg flex-shrink-0" style={{ background: primaryColor }} />
                  <input type="text" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20" />
                </div>
              </div>
              <div>
                <label className={LABEL_CLS}>Vista previa</label>
                <div className="rounded-xl overflow-hidden border border-gray-200">
                  <div className="px-4 py-3 text-white text-sm font-semibold" style={{ background: primaryColor }}>Hotel Premier</div>
                  <div className="p-3 bg-gray-50">
                    <div className="flex gap-2">
                      <button className="px-3 py-1.5 rounded-lg text-white text-xs font-medium" style={{ background: primaryColor }}>Reservar</button>
                      <button className="px-3 py-1.5 rounded-lg border text-xs font-medium text-gray-600" style={{ borderColor: primaryColor }}>Ver más</button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-800 mb-4">Tema</h3>
            <div className="grid grid-cols-2 gap-3">
              {(["claro", "oscuro"] as const).map((t) => (
                <button key={t} onClick={() => setTheme(t)} className={cn("p-4 rounded-xl border-2 text-sm font-medium capitalize transition-all", theme === t ? "border-[#355C7D] bg-[#355C7D]/5 text-[#355C7D]" : "border-gray-200 text-gray-600 hover:border-gray-300")}>
                  <div className={cn("w-full h-12 rounded-lg mb-2", t === "claro" ? "bg-gray-100" : "bg-gray-800")} />
                  {t === "claro" ? "☀ Tema Claro" : "🌙 Tema Oscuro"}
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end">{SAVE_BTN}</div>
        </div>
      )}
    </div>
  );
}

// ─── Main Admin Router ────────────────────────────────────────────────────────

type AdminPageKey =
  | "admin-dashboard" | "admin-habitaciones" | "admin-reservas"
  | "admin-huespedes" | "admin-empleados" | "admin-pagos"
  | "admin-reportes" | "admin-config"
  | "admin-calendario" | "admin-detalle-reserva";

export function AdminRouter({ page, navigate, onLogout, authToken }: {
  page: AdminPageKey;
  navigate: (p: AdminPageKey) => void;
  onLogout: () => void;
  authToken: string;
}) {
  const [selectedResId, setSelectedResId] = useState<string>(ALL_RESERVATIONS[0].id);

  const viewReservationDetail = (id: string) => {
    setSelectedResId(id);
    navigate("admin-detalle-reserva");
  };

  return (
    <AdminLayout page={page} navigate={navigate} onLogout={onLogout}>
      {page === "admin-dashboard" && <AdminDashboard />}
      {page === "admin-habitaciones" && <AdminHabitaciones authToken={authToken} />}
      {page === "admin-reservas" && <AdminReservas navigate={navigate} onViewDetail={viewReservationDetail} authToken={authToken} />}
      {page === "admin-calendario" && <AdminCalendario />}
      {page === "admin-detalle-reserva" && <AdminDetalleReserva resId={selectedResId} navigate={navigate} />}
      {page === "admin-huespedes" && <AdminHuespedes authToken={authToken} />}
      {page === "admin-empleados" && <AdminEmpleados authToken={authToken} />}
      {page === "admin-pagos" && <AdminPagos authToken={authToken} />}
      {page === "admin-reportes" && <AdminReportes />}
      {page === "admin-config" && <AdminConfig />}
    </AdminLayout>
  );
}
