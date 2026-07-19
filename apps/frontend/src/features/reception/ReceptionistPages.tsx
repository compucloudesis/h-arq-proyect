import { useEffect, useState, ElementType } from "react";
import {
  BedDouble, Users, Calendar, TrendingUp, Search, Check, X,
  ChevronRight, Plus, Eye, Pencil, Clock, CreditCard,
  Banknote, Smartphone, Building2, Download, LayoutDashboard,
  LogOut, Bell, CheckCircle, AlertTriangle,
} from "lucide-react";
import {
  ADMIN_ROOMS, ADMIN_GUESTS, ADMIN_RECENT_RESERVATIONS, ADMIN_PAYMENTS,
  AdminRoom, AdminGuest,
} from "../admin/adminData";
import { Modal, RoomStatusBadge, AdminStatusBadge, StatCard } from "../admin/AdminLayout";
import { mapApiErrorToMessage } from "../../app/lib/apiErrors";

function cn(...classes: (string | undefined | false | null)[]) {
  return classes.filter(Boolean).join(" ");
}

function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split("-");
  const months = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
  return `${day} ${months[parseInt(month) - 1]} ${year}`;
}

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

// ─── Extended mock data ───────────────────────────────────────────────────────

type PaymentStatus = "completado" | "pendiente" | "reembolsado";

const RECEP_RESERVATIONS = [
  { id: "PRE-2025-040", guest: "Ana García", guestInitials: "AG", room: "Hab. Doble 201", roomId: 2, checkIn: "2025-07-10", checkOut: "2025-07-13", nights: 3, guests: 2, total: 496, status: "confirmada" as const, payStatus: "pendiente" as PaymentStatus, method: "Visa" },
  { id: "PRE-2025-039", guest: "Carlos Mamani", guestInitials: "CM", room: "Suite Premium 401", roomId: 6, checkIn: "2025-07-08", checkOut: "2025-07-11", nights: 3, guests: 2, total: 1323, status: "en-curso" as const, payStatus: "completado" as PaymentStatus, method: "Transferencia" },
  { id: "PRE-2025-038", guest: "Rosa Quispe", guestInitials: "RQ", room: "Hab. Individual 102", roomId: 1, checkIn: "2025-07-10", checkOut: "2025-07-12", nights: 2, guests: 1, total: 212, status: "confirmada" as const, payStatus: "pendiente" as PaymentStatus, method: "Yape" },
  { id: "PRE-2025-037", guest: "Jorge Silva", guestInitials: "JS", room: "Hab. Familiar 301", roomId: 4, checkIn: "2025-07-11", checkOut: "2025-07-15", nights: 4, guests: 4, total: 1240, status: "pendiente" as const, payStatus: "pendiente" as PaymentStatus, method: "Pago en Recepción" },
  { id: "PRE-2025-036", guest: "Lucía Torres", guestInitials: "LT", room: "Hab. Individual 101", roomId: 1, checkIn: "2025-07-09", checkOut: "2025-07-10", nights: 1, guests: 1, total: 106, status: "finalizada" as const, payStatus: "completado" as PaymentStatus, method: "Mastercard" },
  { id: "PRE-2025-035", guest: "Miguel Quispe", guestInitials: "MQ", room: "Hab. Doble 202", roomId: 2, checkIn: "2025-07-09", checkOut: "2025-07-10", nights: 1, guests: 2, total: 193, status: "finalizada" as const, payStatus: "completado" as PaymentStatus, method: "Visa" },
];

type RecepReservation = typeof RECEP_RESERVATIONS[number];

function reservationFromApi(reservation: any, payments: any[] = []): RecepReservation {
  const payment = payments.find((item) => item.reservationId === reservation.id || item.reservation === reservation.id);
  const status = reservation.status === "en_curso" ? "en-curso" : reservation.status;
  return {
    id: reservation.id,
    guest: reservation.guest || "Huesped",
    guestInitials: initials(reservation.guest || "Huesped"),
    room: reservation.room || `Habitacion ${reservation.roomId}`,
    roomId: Number(reservation.roomId || 0),
    checkIn: reservation.checkIn,
    checkOut: reservation.checkOut,
    nights: Number(reservation.nights || 0),
    guests: Number(reservation.guests || 1),
    total: Number(reservation.total || 0),
    status: status || "pendiente",
    payStatus: payment?.status || "pendiente",
    method: payment?.method || "Pago en Recepcion",
  } as RecepReservation;
}

function guestFromApi(guest: any): AdminGuest {
  const name = guest.name || "Huesped";
  return {
    id: guest.id,
    name,
    initials: initials(name),
    dni: guest.dni || "",
    email: guest.email || "",
    phone: guest.phone || "",
    nationality: guest.nationality || "Peruana",
    reservations: guest.reservations || 0,
    totalSpent: guest.totalSpent || 0,
    status: guest.status || "activo",
    since: (guest.createdAt || new Date().toISOString()).slice(0, 10),
  };
}

type RecepPageKey = "recep-dashboard" | "recep-habitaciones" | "recep-reservas" | "recep-huespedes" | "recep-pagos";

// ─── Layout ───────────────────────────────────────────────────────────────────

const RECEP_NAV: { icon: ElementType; label: string; key: RecepPageKey }[] = [
  { icon: LayoutDashboard, label: "Dashboard", key: "recep-dashboard" },
  { icon: BedDouble, label: "Habitaciones", key: "recep-habitaciones" },
  { icon: Calendar, label: "Reservas", key: "recep-reservas" },
  { icon: Users, label: "Huéspedes", key: "recep-huespedes" },
  { icon: TrendingUp, label: "Pagos", key: "recep-pagos" },
];

function RecepLayout({ page, navigate, onLogout, children }: {
  page: RecepPageKey;
  navigate: (p: RecepPageKey) => void;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const current = RECEP_NAV.find((n) => n.key === page);

  return (
    <div className="flex h-screen bg-[#F8F9FC] overflow-hidden">
      {/* Sidebar */}
      <aside className={cn("flex flex-col bg-[#1a2236] transition-all duration-300 flex-shrink-0", sidebarOpen ? "w-60" : "w-[72px]")}>
        {/* Brand */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-white/10">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center text-white font-extrabold text-base flex-shrink-0" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>P</div>
          {sidebarOpen && (
            <div className="overflow-hidden">
              <p className="text-white font-bold text-sm leading-none">Hotel Premier</p>
              <p className="text-xs mt-1 px-2 py-0.5 rounded-full text-purple-300 bg-purple-900/40 inline-block font-medium">Recepcionista</p>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 space-y-1 overflow-y-auto px-2">
          {RECEP_NAV.map(({ icon: Icon, label, key }) => {
            const active = page === key;
            return (
              <button
                key={key}
                onClick={() => navigate(key)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all",
                  active
                    ? "bg-white/15 text-white"
                    : "text-white/50 hover:bg-white/8 hover:text-white/80"
                )}
              >
                <Icon size={18} className="flex-shrink-0" />
                {sidebarOpen && <span className="truncate">{label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-white/10">
          {sidebarOpen ? (
            <div className="space-y-2">
              <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl">
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style={{ background: "linear-gradient(135deg, #6C5B7B, #C06C84)" }}>MV</div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-xs font-semibold truncate">María Vega</p>
                  <p className="text-white/40 text-xs truncate">Recepcionista</p>
                </div>
              </div>
              <button
                onClick={onLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-300 hover:text-red-200 hover:bg-white/8 transition-colors"
              >
                <LogOut size={16} className="flex-shrink-0" />
                <span>Cerrar sesion</span>
              </button>
            </div>
          ) : (
            <button
              onClick={onLogout}
              title="Cerrar sesion"
              className="w-full flex items-center justify-center p-2.5 text-red-300/80 hover:text-red-200 transition-colors"
            >
              <LogOut size={16} />
            </button>
          )}
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between flex-shrink-0 shadow-sm">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100 transition-colors">
              <div className="w-4 h-3 flex flex-col justify-between">
                <span className="block h-0.5 bg-current rounded" />
                <span className="block h-0.5 bg-current rounded" />
                <span className="block h-0.5 bg-current rounded" />
              </div>
            </button>
            <div>
              <h2 className="text-base font-bold text-gray-800">{current?.label ?? "Panel"}</h2>
              <p className="text-xs text-gray-400">Panel del Recepcionista</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-right mr-2 hidden sm:block">
              <p className="text-xs font-semibold text-gray-700">Hoy, {new Date().toLocaleDateString("es-PE", { weekday: "long", day: "numeric", month: "long" })}</p>
              <p className="text-xs text-gray-400">Hotel Premier — Tacna</p>
            </div>
            <button className="relative p-2 rounded-xl text-gray-400 hover:bg-gray-100 transition-colors">
              <Bell size={18} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#F67280] rounded-full" />
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

function RecepDashboard({ navigate, rooms, reservations }: { navigate: (p: RecepPageKey) => void; rooms: AdminRoom[]; reservations: RecepReservation[] }) {
  const today = new Date().toISOString().slice(0, 10);
  const todayCheckIns = reservations.filter((r) => r.checkIn === today && r.status === "confirmada");
  const todayCheckOuts = reservations.filter((r) => r.checkOut === today && r.status === "en-curso");
  const inHouse = reservations.filter((r) => r.status === "en-curso");
  const available = rooms.filter((r) => r.status === "disponible");

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Buenos días, María 👋</h1>
        <p className="text-gray-400 text-sm mt-1">Aquí tienes el resumen del día de hoy.</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Disponibles" value={available.length} icon={BedDouble} color="bg-[#355C7D]" />
        <StatCard label="Check-In Hoy" value={todayCheckIns.length} icon={Calendar} color="bg-[#6C5B7B]" />
        <StatCard label="Check-Out Hoy" value={todayCheckOuts.length} icon={Clock} color="bg-[#C06C84]" />
        <StatCard label="En Casa" value={inHouse.length} icon={Users} color="bg-[#10b981]" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        {/* Check-ins del día */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-green-50 rounded-xl flex items-center justify-center">
                <CheckCircle size={16} className="text-green-500" />
              </div>
              <h3 className="font-semibold text-gray-800">Check-In Pendientes</h3>
            </div>
            <span className="text-xs bg-green-100 text-green-700 font-semibold px-2.5 py-1 rounded-full">{todayCheckIns.length} hoy</span>
          </div>
          <div className="space-y-2">
            {todayCheckIns.length === 0 ? (
              <p className="text-sm text-gray-400 py-4 text-center">Sin check-ins pendientes</p>
            ) : todayCheckIns.map((r) => (
              <div key={r.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>{r.guestInitials}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800">{r.guest}</p>
                  <p className="text-xs text-gray-400">{r.room} · {r.nights} noche{r.nights !== 1 ? "s" : ""}</p>
                </div>
                <button className="px-3 py-1.5 text-xs font-semibold text-white rounded-xl hover:opacity-90" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
                  Check-In
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Check-outs del día */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-orange-50 rounded-xl flex items-center justify-center">
                <AlertTriangle size={16} className="text-orange-500" />
              </div>
              <h3 className="font-semibold text-gray-800">Check-Out Pendientes</h3>
            </div>
            <span className="text-xs bg-orange-100 text-orange-700 font-semibold px-2.5 py-1 rounded-full">{todayCheckOuts.length} hoy</span>
          </div>
          <div className="space-y-2">
            {todayCheckOuts.length === 0 ? (
              <p className="text-sm text-gray-400 py-4 text-center">Sin check-outs pendientes</p>
            ) : todayCheckOuts.map((r) => (
              <div key={r.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style={{ background: "linear-gradient(135deg, #6C5B7B, #C06C84)" }}>{r.guestInitials}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800">{r.guest}</p>
                  <p className="text-xs text-gray-400">{r.room}</p>
                </div>
                <button className="px-3 py-1.5 text-xs font-semibold text-white rounded-xl hover:opacity-90" style={{ background: "linear-gradient(135deg, #F67280, #C06C84)" }}>
                  Check-Out
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Habitaciones rápido */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-800">Estado de Habitaciones</h3>
          <button onClick={() => navigate("recep-habitaciones")} className="text-xs text-[#355C7D] font-medium hover:underline">Ver todas</button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {rooms.map((r) => (
            <div key={r.id} className="p-3 rounded-xl border border-gray-100 hover:border-gray-200 transition-colors text-center">
              <div className={cn("w-3 h-3 rounded-full mx-auto mb-2", r.status === "disponible" ? "bg-green-400" : r.status === "ocupada" ? "bg-red-400" : r.status === "reservada" ? "bg-yellow-400" : "bg-blue-400")} />
              <p className="text-xs font-semibold text-gray-700 truncate">{r.number}</p>
              <RoomStatusBadge status={r.status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Habitaciones ─────────────────────────────────────────────────────────────

function RecepHabitaciones({ rooms }: { rooms: AdminRoom[] }) {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("todos");

  const STATUSES = [
    { key: "todos", label: "Todos" }, { key: "disponible", label: "Disponibles" },
    { key: "ocupada", label: "Ocupadas" }, { key: "reservada", label: "Reservadas" },
    { key: "mantenimiento", label: "Mantenimiento" },
  ];

  const filtered = rooms.filter((r) => {
    if (filterStatus !== "todos" && r.status !== filterStatus) return false;
    if (search && !r.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Habitaciones</h1>
        <p className="text-gray-400 text-sm mt-1">Disponibilidad y estado actual de las habitaciones.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5">
        {[
          { label: "Total", value: rooms.length, color: "#355C7D" },
          { label: "Disponibles", value: rooms.filter((r) => r.status === "disponible").length, color: "#10b981" },
          { label: "Ocupadas", value: rooms.filter((r) => r.status === "ocupada").length, color: "#ef4444" },
          { label: "Reservadas", value: rooms.filter((r) => r.status === "reservada").length, color: "#f59e0b" },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <p className="text-xs text-gray-400 font-medium mb-1">{label}</p>
            <p className="text-3xl font-bold" style={{ color }}>{value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-5 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar habitación..." className={INPUT_CLS + " pl-9"} />
        </div>
        <div className="flex gap-2 flex-wrap">
          {STATUSES.map(({ key, label }) => (
            <button key={key} onClick={() => setFilterStatus(key)} className={cn("px-3 py-2 rounded-xl text-xs font-semibold transition-all", filterStatus === key ? "bg-[#355C7D] text-white" : "bg-gray-100 text-gray-500 hover:bg-gray-200")}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((room) => (
          <div key={room.id} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
            <div className="relative h-36 bg-gradient-to-br from-gray-100 to-gray-200">
              <img src={room.image} alt={room.name} className="w-full h-full object-cover" />
              <div className="absolute top-3 right-3"><RoomStatusBadge status={room.status} /></div>
              <div className="absolute top-3 left-3 bg-black/50 text-white text-xs font-bold px-2 py-1 rounded-lg">{room.number}</div>
            </div>
            <div className="p-4">
              <h3 className="font-semibold text-gray-800 mb-1">{room.name}</h3>
              <p className="text-xs text-gray-400 mb-3">{room.type} · Piso {room.floor} · {room.capacity} persona{room.capacity !== 1 ? "s" : ""}</p>
              <div className="flex items-center justify-between">
                <span className="text-base font-bold text-[#355C7D]">S/{room.price}<span className="text-xs font-normal text-gray-400">/noche</span></span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Reservas ─────────────────────────────────────────────────────────────────

function RecepReservas({ authToken, reservations, setReservations }: { authToken: string; reservations: RecepReservation[]; setReservations: React.Dispatch<React.SetStateAction<RecepReservation[]>> }) {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("todos");

  const STATUSES = [
    { key: "todos", label: "Todos" }, { key: "confirmada", label: "Confirmadas" },
    { key: "pendiente", label: "Pendientes" }, { key: "en-curso", label: "En curso" },
    { key: "finalizada", label: "Finalizadas" },
  ];

  const filtered = reservations.filter((r) => {
    if (filterStatus !== "todos" && r.status !== filterStatus) return false;
    if (search && !r.guest.toLowerCase().includes(search.toLowerCase()) && !r.id.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Reservas</h1>
        <p className="text-gray-400 text-sm mt-1">Gestiona check-ins y check-outs del día.</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        {[
          { label: "Hoy", value: 3, color: "#355C7D" },
          { label: "Confirmadas", value: reservations.filter((r) => r.status === "confirmada").length, color: "#10b981" },
          { label: "En curso", value: reservations.filter((r) => r.status === "en-curso").length, color: "#6C5B7B" },
          { label: "Pendientes pago", value: reservations.filter((r) => r.payStatus === "pendiente").length, color: "#F67280" },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <p className="text-xs text-gray-400 font-medium mb-1">{label}</p>
            <p className="text-3xl font-bold" style={{ color }}>{value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-5 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar reserva o huésped..." className={INPUT_CLS + " pl-9"} />
        </div>
        <div className="flex gap-2 flex-wrap">
          {STATUSES.map(({ key, label }) => (
            <button key={key} onClick={() => setFilterStatus(key)} className={cn("px-3 py-2 rounded-xl text-xs font-semibold transition-all", filterStatus === key ? "bg-[#355C7D] text-white" : "bg-gray-100 text-gray-500 hover:bg-gray-200")}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Reserva</th>
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Huésped</th>
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Habitación</th>
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Check-In</th>
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Check-Out</th>
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Estado</th>
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Pago</th>
                <th className="text-right px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Total</th>
                <th className="px-5 py-3.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((res) => (
                <tr key={res.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-3.5">
                    <span className="text-xs font-mono font-semibold text-gray-600 bg-gray-100 px-2 py-0.5 rounded-lg">{res.id}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>{res.guestInitials}</div>
                      <span className="text-sm font-medium text-gray-800">{res.guest}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-sm text-gray-600">{res.room}</td>
                  <td className="px-5 py-3.5 text-sm text-gray-600">{formatDate(res.checkIn)}</td>
                  <td className="px-5 py-3.5 text-sm text-gray-600">{formatDate(res.checkOut)}</td>
                  <td className="px-5 py-3.5"><AdminStatusBadge status={res.status} /></td>
                  <td className="px-5 py-3.5">
                    <span className={cn("text-xs font-semibold px-2.5 py-1 rounded-full", res.payStatus === "completado" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700")}>
                      {res.payStatus === "completado" ? "Pagado" : "Pendiente"}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right font-semibold text-gray-800">S/{res.total.toLocaleString()}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1">
                      {res.status === "confirmada" && (
                        <button onClick={async () => {
                          const saved = await apiRequest<any>(`/reservations/${res.id}`, authToken, { method: "PATCH", body: JSON.stringify({ status: "en-curso" }) });
                          setReservations((items) => items.map((item) => item.id === res.id ? { ...item, status: saved.status } as RecepReservation : item));
                        }} className="p-1.5 text-xs font-semibold text-white rounded-lg hover:opacity-90 px-2.5 py-1" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)", fontSize: "11px" }}>
                          Check-In
                        </button>
                      )}
                      {res.status === "en-curso" && (
                        <button onClick={async () => {
                          const saved = await apiRequest<any>(`/reservations/${res.id}`, authToken, { method: "PATCH", body: JSON.stringify({ status: "finalizada" }) });
                          setReservations((items) => items.map((item) => item.id === res.id ? { ...item, status: saved.status } as RecepReservation : item));
                        }} className="p-1.5 text-xs font-semibold text-white rounded-lg hover:opacity-90 px-2.5 py-1" style={{ background: "linear-gradient(135deg, #F67280, #C06C84)", fontSize: "11px" }}>
                          Check-Out
                        </button>
                      )}
                      <button className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100"><Eye size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── Huéspedes ────────────────────────────────────────────────────────────────

function RecepHuespedes({ guests }: { guests: AdminGuest[] }) {
  const [search, setSearch] = useState("");

  const filtered = guests.filter((g) => {
    if (search && !g.name.toLowerCase().includes(search.toLowerCase()) && !g.email.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Huéspedes</h1>
        <p className="text-gray-400 text-sm mt-1">Directorio de huéspedes del hotel.</p>
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-5">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nombre o correo..." className={INPUT_CLS + " pl-9"} />
        </div>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((guest) => (
          <div key={guest.id} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white text-base font-bold flex-shrink-0" style={{ background: "linear-gradient(135deg, #6C5B7B, #C06C84)" }}>{guest.initials}</div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-800">{guest.name}</h3>
                <p className="text-xs text-gray-400 truncate">{guest.email}</p>
                <p className="text-xs text-gray-400">{guest.phone}</p>
              </div>
              <AdminStatusBadge status={guest.status} />
            </div>
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-gray-50">
              <div>
                <p className="text-xs text-gray-400">Reservas</p>
                <p className="text-sm font-bold text-gray-800">{guest.reservations}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Última visita</p>
                <p className="text-sm font-semibold text-gray-800">{formatDate(guest.lastStay)}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Pagos ────────────────────────────────────────────────────────────────────

const METHOD_ICON: Record<string, ElementType> = {
  "Visa": CreditCard, "Mastercard": CreditCard,
  "Yape": Smartphone, "Plin": Smartphone,
  "Transferencia": Building2,
  "Pago en Recepción": Banknote,
};

function RecepPagos({ authToken, reservations, setReservations }: { authToken: string; reservations: RecepReservation[]; setReservations: React.Dispatch<React.SetStateAction<RecepReservation[]>> }) {
  const [showModal, setShowModal] = useState(false);
  const [registerRes, setRegisterRes] = useState<RecepReservation | null>(null);
  const [payMethod, setPayMethod] = useState("Yape");
  const [payNote, setPayNote] = useState("");
  const [error, setError] = useState("");
  const payments = reservations;

  const pending = payments.filter((r) => r.payStatus === "pendiente");
  const todayPaid = payments.filter((r) => r.payStatus === "completado" && r.checkIn === "2025-07-10");
  const completed = payments.filter((r) => r.payStatus === "completado");

  const openRegister = (res: RecepReservation) => {
    setRegisterRes(res);
    setPayMethod("Yape");
    setPayNote("");
    setShowModal(true);
  };

  const handleRegister = async () => {
    if (!registerRes) return;
    setError("");
    try {
      await apiRequest("/payments", authToken, {
        method: "POST",
        body: JSON.stringify({
          reservationId: registerRes.id,
          guest: registerRes.guest,
          amount: registerRes.total,
          method: payMethod,
          status: "completado",
          date: new Date().toISOString().slice(0, 10),
          observaciones: payNote,
        }),
      });
      setReservations((prev) => prev.map((p) => p.id === registerRes.id ? { ...p, payStatus: "completado" as PaymentStatus, method: payMethod } : p));
      setShowModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo registrar el pago");
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Pagos</h1>
          <p className="text-gray-400 text-sm mt-1">Registra y controla los pagos de las reservas.</p>
        </div>
      </div>
      {error && <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{error}</div>}

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-yellow-50 rounded-xl flex items-center justify-center"><AlertTriangle size={18} className="text-yellow-500" /></div>
            <div>
              <p className="text-xs text-gray-400 font-medium">Pagos Pendientes</p>
              <p className="text-2xl font-bold text-yellow-600">{pending.length}</p>
            </div>
          </div>
          <p className="text-xs text-gray-400">S/{pending.reduce((s, r) => s + r.total, 0).toLocaleString()} por cobrar</p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center"><Clock size={18} className="text-blue-500" /></div>
            <div>
              <p className="text-xs text-gray-400 font-medium">Pagos del Día</p>
              <p className="text-2xl font-bold text-blue-600">{todayPaid.length}</p>
            </div>
          </div>
          <p className="text-xs text-gray-400">Recibidos hoy</p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center"><CheckCircle size={18} className="text-green-500" /></div>
            <div>
              <p className="text-xs text-gray-400 font-medium">Pagos Realizados</p>
              <p className="text-2xl font-bold text-green-600">{completed.length}</p>
            </div>
          </div>
          <p className="text-xs text-gray-400">S/{completed.reduce((s, r) => s + r.total, 0).toLocaleString()} cobrados</p>
        </div>
      </div>

      {/* Pagos pendientes */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 mb-5">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-semibold text-gray-800">Pagos Pendientes</h3>
          <span className="text-xs bg-yellow-100 text-yellow-700 font-semibold px-2.5 py-1 rounded-full">{pending.length} sin cobrar</span>
        </div>
        <div className="divide-y divide-gray-50">
          {pending.length === 0 ? (
            <p className="text-sm text-gray-400 p-8 text-center">No hay pagos pendientes</p>
          ) : pending.map((res) => {
            const Icon = METHOD_ICON[res.method] ?? Banknote;
            return (
              <div key={res.id} className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50 transition-colors">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>{res.guestInitials}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800">{res.guest}</p>
                  <p className="text-xs text-gray-400">{res.room} · {res.id}</p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xs text-gray-500">{formatDate(res.checkIn)} → {formatDate(res.checkOut)}</span>
                    <span className="text-xs font-medium text-gray-500 flex items-center gap-1"><Icon size={11} />{res.method}</span>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-base font-bold text-gray-800">S/{res.total.toLocaleString()}</p>
                  <button
                    onClick={() => openRegister(res)}
                    className="mt-1.5 px-3 py-1.5 text-xs font-semibold text-white rounded-xl hover:opacity-90 transition-opacity"
                    style={{ background: "linear-gradient(135deg, #F67280, #C06C84)" }}
                  >
                    Registrar Pago
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Historial */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
        <div className="p-5 border-b border-gray-100">
          <h3 className="font-semibold text-gray-800">Historial de Pagos</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Reserva</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Huésped</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Método</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Estado</th>
                <th className="text-right px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Monto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {payments.map((p) => {
                const Icon = METHOD_ICON[p.method] ?? Banknote;
                return (
                  <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3.5">
                      <span className="text-xs font-mono font-semibold text-gray-600 bg-gray-100 px-2 py-0.5 rounded-lg">{p.id}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>{p.guestInitials}</div>
                        <span className="text-sm font-medium text-gray-800">{p.guest}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5 text-xs text-gray-600">
                        <Icon size={12} />{p.method}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={cn("text-xs font-semibold px-2.5 py-1 rounded-full", p.payStatus === "completado" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700")}>
                        {p.payStatus === "completado" ? "Completado" : "Pendiente"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-gray-800">S/{p.total.toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Registrar Pago */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title="Registrar Pago">
        {registerRes && (
          <div className="space-y-4">
            <div className="bg-[#F8F9FC] rounded-xl p-4">
              <p className="text-xs text-gray-400 mb-1">Reserva</p>
              <p className="text-sm font-semibold text-gray-800">{registerRes.id} — {registerRes.guest}</p>
              <p className="text-xs text-gray-400 mt-0.5">{registerRes.room}</p>
            </div>
            <div>
              <label className={LABEL_CLS}>Método de pago</label>
              <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className={INPUT_CLS}>
                {["Visa", "Mastercard", "Yape", "Plin", "Transferencia", "Efectivo"].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLS}>Monto</label>
              <input value={`S/${registerRes.total.toLocaleString()}`} readOnly className={INPUT_CLS + " bg-gray-50 text-gray-600"} />
            </div>
            <div>
              <label className={LABEL_CLS}>Observaciones (opcional)</label>
              <textarea value={payNote} onChange={(e) => setPayNote(e.target.value)} rows={2} className={INPUT_CLS + " resize-none"} placeholder="Notas adicionales..." />
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowModal(false)} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors">Cancelar</button>
              <button onClick={handleRegister} className="flex-1 py-2.5 text-white rounded-xl text-sm font-semibold hover:opacity-90 transition-opacity" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
                Registrar
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// ─── Router ───────────────────────────────────────────────────────────────────

export function ReceptionistRouter({ page, navigate, onLogout, authToken }: {
  page: string;
  navigate: (p: string) => void;
  onLogout: () => void;
  authToken: string;
}) {
  const recepPage = page as RecepPageKey;
  const recepNavigate = (p: RecepPageKey) => navigate(p);
  const [rooms, setRooms] = useState<AdminRoom[]>(ADMIN_ROOMS);
  const [guests, setGuests] = useState<AdminGuest[]>(ADMIN_GUESTS);
  const [reservations, setReservations] = useState<RecepReservation[]>(RECEP_RESERVATIONS);

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      try {
        const [apiRooms, apiGuests, apiReservations, apiPayments] = await Promise.all([
          apiRequest<AdminRoom[]>("/rooms", authToken),
          apiRequest<any[]>("/guests", authToken),
          apiRequest<any[]>("/reservations", authToken),
          apiRequest<any[]>("/payments", authToken),
        ]);
        if (cancelled) return;
        setRooms(apiRooms);
        setGuests(apiGuests.map(guestFromApi));
        setReservations(apiReservations.map((reservation) => reservationFromApi(reservation, apiPayments)));
      } catch {
        // Mantiene datos de respaldo para que la interfaz no quede vacia en una demo sin backend.
      }
    }
    loadData();
    return () => { cancelled = true; };
  }, [authToken]);

  return (
    <RecepLayout page={recepPage} navigate={recepNavigate} onLogout={onLogout}>
      {recepPage === "recep-dashboard" && <RecepDashboard navigate={recepNavigate} rooms={rooms} reservations={reservations} />}
      {recepPage === "recep-habitaciones" && <RecepHabitaciones rooms={rooms} />}
      {recepPage === "recep-reservas" && <RecepReservas authToken={authToken} reservations={reservations} setReservations={setReservations} />}
      {recepPage === "recep-huespedes" && <RecepHuespedes guests={guests} />}
      {recepPage === "recep-pagos" && <RecepPagos authToken={authToken} reservations={reservations} setReservations={setReservations} />}
    </RecepLayout>
  );
}
