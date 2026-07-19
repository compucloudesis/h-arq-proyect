import { useState, ReactNode, ElementType } from "react";
import {
  LayoutDashboard, BedDouble, Calendar, CalendarRange, Users, Briefcase,
  CreditCard, BarChart2, Settings, LogOut, Menu, Search,
  Bell, ChevronDown, ChevronLeft, ChevronRight, X,
} from "lucide-react";

type AdminPage =
  | "admin-dashboard" | "admin-habitaciones" | "admin-reservas"
  | "admin-huespedes" | "admin-empleados" | "admin-pagos"
  | "admin-reportes" | "admin-config"
  | "admin-calendario" | "admin-detalle-reserva";

function cn(...classes: (string | undefined | false | null)[]) {
  return classes.filter(Boolean).join(" ");
}

const ADMIN_NAV: { icon: ElementType; label: string; key: AdminPage }[] = [
  { icon: LayoutDashboard, label: "Dashboard", key: "admin-dashboard" },
  { icon: BedDouble, label: "Habitaciones", key: "admin-habitaciones" },
  { icon: Calendar, label: "Reservas", key: "admin-reservas" },
  { icon: CalendarRange, label: "Calendario", key: "admin-calendario" },
  { icon: Users, label: "Huéspedes", key: "admin-huespedes" },
  { icon: Briefcase, label: "Empleados", key: "admin-empleados" },
  { icon: CreditCard, label: "Pagos", key: "admin-pagos" },
  { icon: BarChart2, label: "Reportes", key: "admin-reportes" },
  { icon: Settings, label: "Configuración", key: "admin-config" },
];

function AdminUserMenu({ onLogout, navigate }: { onLogout: () => void; navigate: (p: AdminPage) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 pl-2 pr-2 py-1.5 rounded-xl hover:bg-gray-50 transition-colors"
      >
        <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
          RM
        </div>
        <div className="hidden sm:block text-left">
          <p className="text-sm font-semibold text-gray-800 leading-tight">Roberto Mamani</p>
          <p className="text-xs text-gray-400">Administrador</p>
        </div>
        <ChevronDown size={13} className="text-gray-400 hidden sm:block" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-1.5 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-1.5 z-20">
            <button onClick={() => { setOpen(false); navigate("admin-config"); }} className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors">
              Mi perfil
            </button>
            <button onClick={() => { setOpen(false); navigate("admin-config"); }} className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors">
              Configuración
            </button>
            <div className="h-px bg-gray-100 my-1" />
            <button onClick={onLogout} className="w-full text-left px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors">
              Cerrar sesion
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function AdminLayout({
  page,
  navigate,
  onLogout,
  children,
}: {
  page: AdminPage;
  navigate: (p: AdminPage) => void;
  onLogout: () => void;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (key: AdminPage) => {
    navigate(key);
    setMobileOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-[#F8F9FC]">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 bg-[#111827] flex flex-col transition-all duration-300",
          collapsed ? "w-[68px]" : "w-64",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Logo + collapse toggle */}
        <div className={cn("flex items-center h-16 border-b border-white/8 flex-shrink-0", collapsed ? "justify-center px-3" : "px-5 justify-between")}>
          {collapsed ? (
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
              P
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>P</div>
                <div>
                  <p className="text-white font-bold text-base leading-tight">Premier</p>
                  <p className="text-white/40 text-[10px] leading-tight">Admin Panel</p>
                </div>
              </div>
              <button onClick={() => setCollapsed(true)} className="p-1.5 rounded-lg text-white/30 hover:text-white hover:bg-white/10 transition-colors">
                <ChevronLeft size={16} />
              </button>
            </>
          )}
        </div>

        {/* Admin user card (only expanded) */}
        {!collapsed && (
          <div className="mx-3 mt-4 p-3 rounded-xl bg-white/5 border border-white/8 flex-shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>RM</div>
              <div className="min-w-0">
                <p className="text-white text-sm font-medium truncate">Roberto Mamani</p>
                <p className="text-white/40 text-xs">Administrador</p>
              </div>
            </div>
          </div>
        )}

        {/* Nav */}
        <nav className={cn("flex-1 py-3 overflow-y-auto", collapsed ? "px-2" : "px-3")}>
          <div className="space-y-0.5">
            {ADMIN_NAV.map(({ icon: Icon, label, key }) => (
              <button
                key={key}
                onClick={() => handleNav(key)}
                title={collapsed ? label : undefined}
                className={cn(
                  "w-full flex items-center rounded-xl transition-all text-sm font-medium",
                  collapsed ? "justify-center h-10" : "gap-3 px-3 py-2.5",
                  page === key
                    ? "bg-white/15 text-white"
                    : "text-white/45 hover:text-white hover:bg-white/8"
                )}
              >
                <Icon size={18} className="flex-shrink-0" />
                {!collapsed && <span>{label}</span>}
              </button>
            ))}
          </div>
        </nav>

        {/* Bottom: expand + logout */}
        <div className={cn("border-t border-white/8 flex-shrink-0 py-2", collapsed ? "px-2 flex flex-col items-center gap-1" : "px-3")}>
          {collapsed && (
            <button
              onClick={() => setCollapsed(false)}
              title="Expandir"
              className="flex items-center justify-center h-10 w-10 rounded-xl text-white/30 hover:text-white hover:bg-white/10 transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          )}
          <button
            onClick={onLogout}
            title={collapsed ? "Cerrar sesion" : undefined}
            className={cn(
              "flex items-center rounded-xl text-red-400 hover:text-red-300 hover:bg-white/8 transition-colors text-sm font-medium",
              collapsed ? "justify-center h-10 w-10" : "w-full gap-3 px-3 py-2.5"
            )}
          >
            <LogOut size={17} className="flex-shrink-0" />
            {!collapsed && <span>Cerrar sesion</span>}
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className={cn("flex-1 flex flex-col min-h-screen transition-all duration-300", collapsed ? "lg:ml-[68px]" : "lg:ml-64")}>
        {/* Topbar */}
        <header className="sticky top-0 z-30 bg-white border-b border-gray-100 px-4 sm:px-6 h-14 flex items-center gap-3">
          <button onClick={() => setMobileOpen(true)} className="lg:hidden p-2 -ml-1 rounded-lg text-gray-500 hover:bg-gray-50">
            <Menu size={20} />
          </button>

          {/* Search */}
          <div className="relative flex-1 max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar reservas, huéspedes..."
              className="w-full pl-8 pr-4 py-2 bg-gray-50 rounded-xl text-sm border border-transparent focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20 focus:bg-white focus:border-[#355C7D]/20 transition-all"
            />
          </div>

          <div className="flex items-center gap-1 ml-auto">
            <button className="p-2 rounded-lg text-gray-400 hover:bg-gray-50 hover:text-gray-600 transition-colors" title="Calendario">
              <Calendar size={18} />
            </button>
            <button className="relative p-2 rounded-lg text-gray-400 hover:bg-gray-50 hover:text-gray-600 transition-colors">
              <Bell size={18} />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[#F67280] rounded-full" />
            </button>
            <div className="w-px h-5 bg-gray-200 mx-1" />
            <AdminUserMenu onLogout={onLogout} navigate={navigate} />
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

// ─── Reusable Admin Components ────────────────────────────────────────────────

export function Modal({ open, onClose, title, children, wide = false }: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={onClose}>
      <div className={cn("bg-white rounded-2xl shadow-2xl w-full overflow-hidden", wide ? "max-w-2xl" : "max-w-lg")} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-800">{title}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-50 hover:text-gray-600 transition-colors">
            <X size={17} />
          </button>
        </div>
        <div className="max-h-[78vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function RoomStatusBadge({ status }: { status: string }) {
  const cfg: Record<string, { bg: string; text: string; label: string }> = {
    disponible: { bg: "bg-emerald-100", text: "text-emerald-700", label: "Disponible" },
    ocupada: { bg: "bg-red-100", text: "text-red-600", label: "Ocupada" },
    mantenimiento: { bg: "bg-amber-100", text: "text-amber-700", label: "Mantenimiento" },
    reservada: { bg: "bg-blue-100", text: "text-blue-700", label: "Reservada" },
  };
  const { bg, text, label } = cfg[status] || { bg: "bg-gray-100", text: "text-gray-600", label: status };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${bg} ${text}`}>
      <span className={`w-1.5 h-1.5 rounded-full bg-current opacity-70`} />
      {label}
    </span>
  );
}

export function AdminStatusBadge({ status }: { status: string }) {
  const cfg: Record<string, { bg: string; text: string; label: string }> = {
    confirmada: { bg: "bg-emerald-100", text: "text-emerald-700", label: "Confirmada" },
    pendiente: { bg: "bg-amber-100", text: "text-amber-700", label: "Pendiente" },
    en_curso: { bg: "bg-violet-100", text: "text-violet-700", label: "En curso" },
    "en-curso": { bg: "bg-violet-100", text: "text-violet-700", label: "En curso" },
    finalizada: { bg: "bg-blue-100", text: "text-blue-700", label: "Finalizada" },
    cancelada: { bg: "bg-red-100", text: "text-red-600", label: "Cancelada" },
    completado: { bg: "bg-emerald-100", text: "text-emerald-700", label: "Completado" },
    reembolsado: { bg: "bg-purple-100", text: "text-purple-700", label: "Reembolsado" },
    activo: { bg: "bg-emerald-100", text: "text-emerald-700", label: "Activo" },
    inactivo: { bg: "bg-gray-100", text: "text-gray-500", label: "Inactivo" },
    vacaciones: { bg: "bg-sky-100", text: "text-sky-700", label: "Vacaciones" },
  };
  const { bg, text, label } = cfg[status] || { bg: "bg-gray-100", text: "text-gray-600", label: status };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${bg} ${text}`}>
      {label}
    </span>
  );
}

export function StatCard({ icon: Icon, label, value, sub, color, trend }: {
  icon: ElementType;
  label: string;
  value: string | number;
  sub?: string;
  color: string;
  trend?: number;
}) {
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
          <Icon size={18} className="text-white" />
        </div>
        {trend !== undefined && (
          <span className={`text-xs font-semibold ${trend >= 0 ? "text-emerald-600" : "text-red-500"}`}>
            {trend >= 0 ? "+" : ""}{trend}%
          </span>
        )}
      </div>
      <p className="text-2xl font-bold text-gray-800">{typeof value === "number" ? value.toLocaleString() : value}</p>
      <p className="text-sm text-gray-500 mt-0.5">{label}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}

export function AdminMiniCalendar() {
  const [monthOffset, setMonthOffset] = useState(0);
  const base = new Date(2025, 6 + monthOffset, 1);
  const year = base.getFullYear();
  const month = base.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();

  const MONTH_NAMES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
  const DAY_NAMES = ["Do","Lu","Ma","Mi","Ju","Vi","Sa"];

  const EVENTS: Record<number, ("checkin" | "checkout" | "reserva")[]> = monthOffset === 0 ? {
    7: ["checkout"], 8: ["checkin"], 10: ["checkin", "checkout"],
    13: ["checkout"], 15: ["checkin"], 20: ["checkin"], 22: ["checkout"], 25: ["checkout"],
  } : {};

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const today = monthOffset === 0 ? 7 : -1;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-800 text-sm">{MONTH_NAMES[month]} {year}</h3>
        <div className="flex gap-1">
          <button onClick={() => setMonthOffset(o => o - 1)} className="p-1 rounded-lg hover:bg-gray-100 text-gray-400 transition-colors">
            <ChevronLeft size={14} />
          </button>
          <button onClick={() => setMonthOffset(o => o + 1)} className="p-1 rounded-lg hover:bg-gray-100 text-gray-400 transition-colors">
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-0.5 mb-1">
        {DAY_NAMES.map((d) => (
          <div key={d} className="text-center text-[10px] font-semibold text-gray-400 py-1">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-0.5">
        {cells.map((day, i) => (
          <div key={i} className={`relative h-8 flex flex-col items-center justify-start pt-1 rounded-lg cursor-pointer transition-colors ${day === today ? "bg-[#355C7D] text-white" : day ? "hover:bg-gray-50" : ""}`}>
            {day && <span className={`text-xs font-medium ${day === today ? "text-white" : "text-gray-700"}`}>{day}</span>}
            {day && EVENTS[day] && (
              <div className="flex gap-0.5 absolute bottom-1">
                {EVENTS[day].includes("checkin") && <span className="w-1 h-1 rounded-full bg-emerald-500" />}
                {EVENTS[day].includes("checkout") && <span className="w-1 h-1 rounded-full bg-red-400" />}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex gap-4 mt-3 pt-3 border-t border-gray-100">
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
          Check-in
        </div>
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <span className="w-2 h-2 rounded-full bg-red-400 flex-shrink-0" />
          Check-out
        </div>
      </div>
    </div>
  );
}
