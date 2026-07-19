import { useEffect, useMemo, useState } from "react";
import { Building2, CreditCard, Layers3, LogOut, Plus, ShieldCheck, Users } from "lucide-react";
import { mapApiErrorToMessage } from "../../app/lib/apiErrors";

type SuperadminPage = "superadmin-dashboard" | "superadmin-inquilinos" | "superadmin-inquilino-detalle" | "superadmin-planes";

type PlatformTenant = {
  id: string;
  codigo: string;
  nombre_legal: string;
  nombre_comercial: string;
  correo: string;
  telefono?: string;
  estado: string;
  fecha_creacion: string;
  plan?: string;
  plan_codigo?: string;
  sede_principal?: string;
  ciudad?: string;
  administrador_correo?: string;
  administrador_nombre?: string;
};

type PlatformPlan = {
  id: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  precio_mensual: number;
  precio_anual: number;
  max_sedes?: number | null;
  max_usuarios?: number | null;
  max_habitaciones?: number | null;
  activo: boolean;
};

type PlatformDashboard = {
  inquilinosTotal: number;
  inquilinosActivos: number;
  suscripcionesActivas: number;
  usuariosPlataforma: number;
};

type PlatformTenantDetail = PlatformTenant & {
  documento_fiscal?: string;
  moneda_codigo: string;
  pais_codigo: string;
  zona_horaria: string;
  fecha_actualizacion: string;
  precio_mensual?: number;
  precio_anual?: number;
  suscripcion_estado?: string;
  ciclo_facturacion?: string;
  fecha_inicio?: string;
  fecha_siguiente_cobro?: string;
  monto?: number;
  region?: string;
  direccion_linea1?: string;
  hora_entrada?: string;
  hora_salida?: string;
  usuarios_total?: number;
  habitaciones_total?: number;
  clientes_total?: number;
  reservas_total?: number;
  sedes_activas?: number;
  max_sedes?: number | null;
};

type PlatformBranch = {
  id: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  correo?: string;
  telefono?: string;
  ciudad?: string;
  region?: string;
  direccion_linea1?: string;
  es_principal: boolean;
  activa: boolean;
  fecha_creacion: string;
};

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
  if (res.status === 401) window.dispatchEvent(new CustomEvent("premier:session-expired"));
  if (!res.ok) throw new Error(mapApiErrorToMessage(data.error || "No se pudo completar la solicitud"));
  return data as T;
}

function cn(...classes: Array<string | false | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("es-PE", { day: "2-digit", month: "short", year: "numeric" });
}

function slugifyTenantCode(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

function SuperadminLayout({
  page,
  navigate,
  onLogout,
  children,
}: {
  page: SuperadminPage;
  navigate: (page: SuperadminPage) => void;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  const nav = [
    { key: "superadmin-dashboard" as const, label: "Plataforma", icon: Layers3 },
    { key: "superadmin-inquilinos" as const, label: "Inquilinos", icon: Building2 },
    { key: "superadmin-planes" as const, label: "Planes", icon: CreditCard },
  ];

  return (
    <div className="flex min-h-screen bg-[#F7F8FC]">
      <aside className="w-72 border-r border-slate-200 bg-slate-950 text-white p-5 flex flex-col">
        <div className="mb-8 flex items-center gap-3">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-500 flex items-center justify-center font-black text-xl">S</div>
          <div>
            <p className="font-bold">SaaS Hotel</p>
            <p className="text-xs text-white/60">Superadministración</p>
          </div>
        </div>
        <div className="mb-6 rounded-2xl border border-white/10 bg-white/5 p-4">
          <p className="text-xs uppercase tracking-wider text-white/50">Usuario actual</p>
          <p className="mt-2 font-semibold">Admin SaaS</p>
          <p className="text-xs text-sky-300">Superadministradora</p>
        </div>
        <nav className="space-y-2 flex-1">
          {nav.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => navigate(key)}
              className={cn(
                "w-full flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-colors",
                page === key ? "bg-white text-slate-900" : "text-white/75 hover:bg-white/10 hover:text-white"
              )}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <button onClick={onLogout} className="mt-4 flex items-center gap-3 rounded-2xl border border-red-400/20 px-4 py-3 text-sm font-medium text-red-200 hover:bg-red-500/10">
          <LogOut size={18} />
          <span>Cerrar sesion</span>
        </button>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}

function SuperadminDashboardPage({ authToken }: { authToken: string }) {
  const [data, setData] = useState<PlatformDashboard | null>(null);
  useEffect(() => { apiRequest<PlatformDashboard>("/platform/dashboard", authToken).then(setData).catch(() => undefined); }, [authToken]);
  const cards = [
    { label: "Inquilinos", value: data?.inquilinosTotal ?? 0, icon: Building2, color: "from-sky-500 to-cyan-500" },
    { label: "Activos", value: data?.inquilinosActivos ?? 0, icon: ShieldCheck, color: "from-emerald-500 to-teal-500" },
    { label: "Suscripciones", value: data?.suscripcionesActivas ?? 0, icon: CreditCard, color: "from-violet-500 to-fuchsia-500" },
    { label: "Usuarios", value: data?.usuariosPlataforma ?? 0, icon: Users, color: "from-amber-500 to-orange-500" },
  ];
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-black text-slate-900">Panel de plataforma</h1>
        <p className="mt-2 text-sm text-slate-500">Resumen de inquilinos, planes y suscripciones del entorno SaaS.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${color} text-white`}><Icon size={20} /></div>
            <p className="text-3xl font-black text-slate-900">{value}</p>
            <p className="mt-1 text-sm text-slate-500">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function SuperadminPlansPage({ authToken }: { authToken: string }) {
  const [plans, setPlans] = useState<PlatformPlan[]>([]);
  useEffect(() => { apiRequest<PlatformPlan[]>("/platform/plans", authToken).then(setPlans).catch(() => undefined); }, [authToken]);
  const highlights: Record<string, string[]> = {
    BASICO: ["1 sede activa", "10 usuarios", "50 habitaciones"],
    PRO: ["Hasta 3 sedes", "50 usuarios", "250 habitaciones"],
    EMPRESARIAL: ["Sedes ilimitadas", "Usuarios ilimitados", "Capacidad flexible"],
  };
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-black text-slate-900">Planes</h1>
        <p className="mt-2 text-sm text-slate-500">Catálogo de planes disponibles para nuevos inquilinos.</p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {plans.map((plan) => (
          <div key={plan.id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{plan.nombre}</h2>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{plan.codigo}</p>
              </div>
              <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", plan.activo ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500")}>{plan.activo ? "Activo" : "Inactivo"}</span>
            </div>
            <p className="mt-4 text-sm text-slate-500 min-h-10">{plan.descripcion || "Sin descripción"}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {(highlights[plan.codigo] || []).map((item) => (
                <span key={item} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{item}</span>
              ))}
            </div>
            <div className="mt-6 space-y-2 text-sm text-slate-600">
              <div className="flex justify-between"><span>Mensual</span><span className="font-semibold">S/{Number(plan.precio_mensual).toFixed(2)}</span></div>
              <div className="flex justify-between"><span>Anual</span><span className="font-semibold">S/{Number(plan.precio_anual).toFixed(2)}</span></div>
              <div className="flex justify-between"><span>Máx. sedes</span><span>{plan.max_sedes ?? "Ilimitado"}</span></div>
              <div className="flex justify-between"><span>Máx. usuarios</span><span>{plan.max_usuarios ?? "Ilimitado"}</span></div>
              <div className="flex justify-between"><span>Máx. habitaciones</span><span>{plan.max_habitaciones ?? "Ilimitado"}</span></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SuperadminTenantsPage({ authToken, navigate }: { authToken: string; navigate: (page: string) => void; }) {
  const [tenants, setTenants] = useState<PlatformTenant[]>([]);
  const [plans, setPlans] = useState<PlatformPlan[]>([]);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [codeTouched, setCodeTouched] = useState(false);
  const [form, setForm] = useState({
    codigo: "",
    nombreLegal: "",
    nombreComercial: "",
    documentoFiscal: "",
    correo: "",
    telefono: "",
    ciudad: "Tacna",
    region: "Tacna",
    planCodigo: "PRO",
    sedeNombre: "Sede Principal",
    sedeDescripcion: "",
    adminNombre: "",
    adminApellido: "",
    adminCorreo: "",
    adminTelefono: "",
    adminPassword: "",
    adminDni: "",
  });

  const load = () => {
    Promise.all([
      apiRequest<PlatformTenant[]>("/platform/tenants", authToken),
      apiRequest<PlatformPlan[]>("/platform/plans", authToken),
    ]).then(([tenantRows, planRows]) => {
      setTenants(tenantRows);
      setPlans(planRows);
    }).catch((err) => setError(err instanceof Error ? err.message : "No se pudieron cargar los inquilinos"));
  };

  useEffect(load, [authToken]);

  useEffect(() => {
    if (codeTouched) return;
    const source = form.nombreComercial || form.nombreLegal;
    const nextCode = slugifyTenantCode(source);
    setForm((current) => current.codigo === nextCode ? current : { ...current, codigo: nextCode });
  }, [form.nombreComercial, form.nombreLegal, codeTouched]);

  const stats = useMemo(() => ({
    activos: tenants.filter((tenant) => tenant.estado === "activo").length,
    prueba: tenants.filter((tenant) => tenant.estado === "prueba").length,
  }), [tenants]);

  const submit = async () => {
    setCreating(true);
    setError("");
    try {
      await apiRequest("/platform/tenants", authToken, { method: "POST", body: JSON.stringify(form) });
      setForm({
        codigo: "",
        nombreLegal: "",
        nombreComercial: "",
        documentoFiscal: "",
        correo: "",
        telefono: "",
        ciudad: "Tacna",
        region: "Tacna",
        planCodigo: plans[0]?.codigo || "PRO",
        sedeNombre: "Sede Principal",
        sedeDescripcion: "",
        adminNombre: "",
        adminApellido: "",
        adminCorreo: "",
        adminTelefono: "",
        adminPassword: "",
        adminDni: "",
      });
      setCodeTouched(false);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear el inquilino");
    } finally {
      setCreating(false);
    }
  };

  const updateTenantStatus = async (tenantId: string, estado: string) => {
    setUpdatingId(tenantId);
    setError("");
    try {
      await apiRequest(`/platform/tenants/${tenantId}`, authToken, {
        method: "PATCH",
        body: JSON.stringify({ estado }),
      });
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo actualizar el estado del inquilino");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_0.8fr] gap-6">
      <section>
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-slate-900">Inquilinos</h1>
            <p className="mt-2 text-sm text-slate-500">Gestiona manualmente los hoteles registrados en la plataforma.</p>
          </div>
          <div className="flex gap-3 text-sm">
            <span className="rounded-2xl bg-white border border-slate-200 px-4 py-2 text-slate-600">Activos: <strong>{stats.activos}</strong></span>
            <span className="rounded-2xl bg-white border border-slate-200 px-4 py-2 text-slate-600">Prueba: <strong>{stats.prueba}</strong></span>
          </div>
        </div>
        {error && <div className="mb-4 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{error}</div>}
        <div className="space-y-4">
          {tenants.map((tenant) => (
            <div key={tenant.id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{tenant.codigo}</p>
                  <h2 className="text-xl font-bold text-slate-900">{tenant.nombre_comercial || tenant.nombre_legal}</h2>
                  <p className="text-sm text-slate-500">{tenant.nombre_legal}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigate(`superadmin-inquilino-detalle:${tenant.id}`)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Ver detalle
                  </button>
                  <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", tenant.estado === "activo" ? "bg-emerald-100 text-emerald-700" : tenant.estado === "prueba" ? "bg-amber-100 text-amber-700" : tenant.estado === "suspendido" ? "bg-slate-100 text-slate-700" : "bg-red-100 text-red-600")}>{tenant.estado}</span>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm text-slate-600">
                <div><p className="text-xs text-slate-400">Plan</p><p className="font-semibold">{tenant.plan || "Sin plan"}</p></div>
                <div><p className="text-xs text-slate-400">Sede principal</p><p className="font-semibold">{tenant.sede_principal || "-"}</p></div>
                <div><p className="text-xs text-slate-400">Administrador</p><p className="font-semibold">{tenant.administrador_nombre || "Pendiente"}</p></div>
                <div><p className="text-xs text-slate-400">Creado</p><p className="font-semibold">{formatDate(tenant.fecha_creacion)}</p></div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Cambiar estado</span>
                {[
                  { key: "prueba", label: "Prueba" },
                  { key: "activo", label: "Activar" },
                  { key: "suspendido", label: "Suspender" },
                  { key: "cancelado", label: "Cancelar" },
                ].map((option) => (
                  <button
                    key={option.key}
                    onClick={() => updateTenantStatus(tenant.id, option.key)}
                    disabled={updatingId === tenant.id || tenant.estado === option.key}
                    className={cn(
                      "rounded-xl px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-50",
                      option.key === "activo" && "bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
                      option.key === "prueba" && "bg-amber-50 text-amber-700 hover:bg-amber-100",
                      option.key === "suspendido" && "bg-slate-100 text-slate-700 hover:bg-slate-200",
                      option.key === "cancelado" && "bg-red-50 text-red-600 hover:bg-red-100"
                    )}
                  >
                    {updatingId === tenant.id && tenant.estado !== option.key ? "Actualizando..." : option.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm h-fit xl:sticky xl:top-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-2xl bg-sky-100 p-3 text-sky-700"><Plus size={18} /></div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Nuevo inquilino</h2>
            <p className="text-sm text-slate-500">Alta manual para un nuevo hotel dentro de la plataforma.</p>
          </div>
        </div>
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <div className="mb-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Datos del inquilino</h3>
              <p className="mt-1 text-xs text-slate-400">Información general del hotel cliente dentro de la plataforma.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">Codigo del inquilino</label>
                <input
                  value={form.codigo}
                  onChange={(e) => {
                    setCodeTouched(true);
                    setForm((current) => ({ ...current, codigo: slugifyTenantCode(e.target.value) }));
                  }}
                  className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-100"
                />
                <p className="mt-1 text-xs text-slate-400">Se genera automáticamente desde el nombre del hotel, pero puedes editarlo.</p>
              </div>
              {[
                ["Nombre legal", "nombreLegal"],
                ["Nombre comercial", "nombreComercial"],
                ["Documento fiscal", "documentoFiscal"],
                ["Correo del hotel", "correo"],
                ["Telefono", "telefono"],
              ].map(([label, key]) => (
                <div key={key}>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</label>
                  <input
                    value={(form as any)[key]}
                    onChange={(e) => setForm((current) => ({ ...current, [key]: e.target.value }))}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-100"
                  />
                </div>
              ))}
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">Plan</label>
                <select value={form.planCodigo} onChange={(e) => setForm((current) => ({ ...current, planCodigo: e.target.value }))} className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-100">
                  {plans.map((plan) => <option key={plan.id} value={plan.codigo}>{plan.nombre} ({plan.codigo})</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <div className="mb-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Sede principal</h3>
              <p className="mt-1 text-xs text-slate-400">Primera sede operativa del inquilino dentro del sistema.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                ["Sede principal", "sedeNombre"],
                ["Ciudad", "ciudad"],
                ["Region", "region"],
                ["Descripcion de sede", "sedeDescripcion"],
              ].map(([label, key]) => (
                <div key={key} className={key === "sedeDescripcion" ? "md:col-span-2" : ""}>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</label>
                  <input
                    value={(form as any)[key]}
                    onChange={(e) => setForm((current) => ({ ...current, [key]: e.target.value }))}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-100"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <div className="mb-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Administrador inicial</h3>
              <p className="mt-1 text-xs text-slate-400">Usuario que administrará el panel operativo del nuevo hotel.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                ["Nombre admin", "adminNombre"],
                ["Apellido admin", "adminApellido"],
                ["Correo admin", "adminCorreo"],
                ["Telefono admin", "adminTelefono"],
                ["DNI admin", "adminDni"],
                ["Contrasena admin", "adminPassword"],
              ].map(([label, key]) => (
                <div key={key}>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</label>
                  <input
                    type={key === "adminPassword" ? "password" : "text"}
                    value={(form as any)[key]}
                    onChange={(e) => setForm((current) => ({ ...current, [key]: e.target.value }))}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-100"
                  />
                </div>
              ))}
            </div>
          </div>

          <button onClick={submit} disabled={creating} className="w-full rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-900 disabled:opacity-60">
            {creating ? "Creando inquilino..." : "Crear inquilino"}
          </button>
        </div>
      </section>
    </div>
  );
}

function SuperadminTenantDetailPage({ authToken, tenantId, onBack }: { authToken: string; tenantId: string; onBack: () => void; }) {
  const [tenant, setTenant] = useState<PlatformTenantDetail | null>(null);
  const [branches, setBranches] = useState<PlatformBranch[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [savingBranch, setSavingBranch] = useState(false);
  const [form, setForm] = useState({
    nombreLegal: "",
    nombreComercial: "",
    documentoFiscal: "",
    correo: "",
    telefono: "",
    ciudad: "",
    region: "",
    direccion: "",
    sedeNombre: "",
    sedeDescripcion: "",
    planCodigo: "",
  });
  const [branchForm, setBranchForm] = useState({ codigo: "", nombre: "", descripcion: "", correo: "", telefono: "", ciudad: "", region: "", direccion: "", esPrincipal: false });

  const loadTenant = async () => {
    const data = await apiRequest<PlatformTenantDetail>(`/platform/tenants/${tenantId}`, authToken);
    setTenant(data);
    setForm({
      nombreLegal: data.nombre_legal || "",
      nombreComercial: data.nombre_comercial || "",
      documentoFiscal: data.documento_fiscal || "",
      correo: data.correo || "",
      telefono: data.telefono || "",
      ciudad: data.ciudad || "",
      region: data.region || "",
      direccion: data.direccion_linea1 || "",
      sedeNombre: data.sede_principal || "",
      sedeDescripcion: "",
      planCodigo: data.plan_codigo || "",
    });
  };

  const loadBranches = async () => {
    const data = await apiRequest<PlatformBranch[]>(`/platform/tenants/${tenantId}/branches`, authToken);
    setBranches(data);
  };

  useEffect(() => {
    Promise.all([loadTenant(), loadBranches()])
      .then(() => undefined)
      .catch((err) => setError(err instanceof Error ? err.message : "No se pudo cargar el detalle del inquilino"));
  }, [authToken, tenantId]);

  const saveChanges = async () => {
    setSaving(true);
    setError("");
    try {
      await apiRequest(`/platform/tenants/${tenantId}`, authToken, {
        method: "PATCH",
        body: JSON.stringify(form),
      });
      await loadTenant();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar el inquilino");
    } finally {
      setSaving(false);
    }
  };

  const createBranch = async () => {
    setSavingBranch(true);
    setError("");
    try {
      await apiRequest(`/platform/tenants/${tenantId}/branches`, authToken, { method: "POST", body: JSON.stringify(branchForm) });
      setBranchForm({ codigo: "", nombre: "", descripcion: "", correo: "", telefono: "", ciudad: "", region: "", direccion: "", esPrincipal: false });
      await Promise.all([loadTenant(), loadBranches()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la sede");
    } finally {
      setSavingBranch(false);
    }
  };

  if (error) {
    return <div className="rounded-3xl border border-red-100 bg-red-50 px-6 py-4 text-sm font-medium text-red-600">{error}</div>;
  }
  if (!tenant) {
    return <div className="rounded-3xl border border-slate-200 bg-white px-6 py-10 text-sm text-slate-500">Cargando detalle del inquilino...</div>;
  }

  const statCards = [
    { label: "Usuarios", value: tenant.usuarios_total ?? 0, icon: Users },
    { label: "Habitaciones", value: tenant.habitaciones_total ?? 0, icon: Building2 },
    { label: "Clientes", value: tenant.clientes_total ?? 0, icon: ShieldCheck },
    { label: "Reservas", value: tenant.reservas_total ?? 0, icon: Layers3 },
  ];
  const branchLimitLabel = tenant.max_sedes == null ? "Ilimitadas" : `${tenant.max_sedes}`;
  const canCreateBranch = tenant.max_sedes == null || Number(tenant.sedes_activas || 0) < Number(tenant.max_sedes);

  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <button onClick={onBack} className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Volver a inquilinos</button>
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Detalle de inquilino</span>
      </div>
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{tenant.codigo}</p>
            <h1 className="text-3xl font-black text-slate-900">{tenant.nombre_comercial || tenant.nombre_legal}</h1>
            <p className="mt-1 text-sm text-slate-500">{tenant.nombre_legal}</p>
          </div>
          <span className={cn("rounded-full px-4 py-2 text-sm font-semibold", tenant.estado === "activo" ? "bg-emerald-100 text-emerald-700" : tenant.estado === "prueba" ? "bg-amber-100 text-amber-700" : tenant.estado === "suspendido" ? "bg-slate-100 text-slate-700" : "bg-red-100 text-red-600")}>{tenant.estado}</span>
        </div>

        <div className="mt-8 grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-100 bg-white p-5 xl:col-span-2 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">Edicion basica</h2>
                <p className="mt-1 text-sm text-slate-500">Actualiza los datos principales del inquilino, su sede principal y el plan actual.</p>
              </div>
              <button onClick={saveChanges} disabled={saving} className="rounded-2xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-900 disabled:opacity-60">
                {saving ? "Guardando..." : "Guardar cambios"}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {[
                ["Nombre legal", "nombreLegal"],
                ["Nombre comercial", "nombreComercial"],
                ["Documento fiscal", "documentoFiscal"],
                ["Correo", "correo"],
                ["Telefono", "telefono"],
                ["Ciudad", "ciudad"],
                ["Region", "region"],
                ["Direccion", "direccion"],
                ["Sede principal", "sedeNombre"],
              ].map(([label, key]) => (
                <div key={key}>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</label>
                  <input
                    value={(form as any)[key]}
                    onChange={(e) => setForm((current) => ({ ...current, [key]: e.target.value }))}
                    className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-100"
                  />
                </div>
              ))}
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">Plan</label>
                <input
                  value={form.planCodigo}
                  onChange={(e) => setForm((current) => ({ ...current, planCodigo: e.target.value.toUpperCase() }))}
                  className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-100"
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">Datos generales</h2>
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              <div className="flex justify-between gap-4"><span>Correo</span><strong className="text-slate-900">{tenant.correo}</strong></div>
              <div className="flex justify-between gap-4"><span>Teléfono</span><strong className="text-slate-900">{tenant.telefono || "-"}</strong></div>
              <div className="flex justify-between gap-4"><span>Documento fiscal</span><strong className="text-slate-900">{tenant.documento_fiscal || "-"}</strong></div>
              <div className="flex justify-between gap-4"><span>Moneda</span><strong className="text-slate-900">{tenant.moneda_codigo}</strong></div>
              <div className="flex justify-between gap-4"><span>Zona horaria</span><strong className="text-slate-900">{tenant.zona_horaria}</strong></div>
              <div className="flex justify-between gap-4"><span>Creado</span><strong className="text-slate-900">{formatDate(tenant.fecha_creacion)}</strong></div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">Suscripción</h2>
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              <div className="flex justify-between gap-4"><span>Plan</span><strong className="text-slate-900">{tenant.plan || "-"}</strong></div>
              <div className="flex justify-between gap-4"><span>Estado</span><strong className="text-slate-900">{tenant.suscripcion_estado || "-"}</strong></div>
              <div className="flex justify-between gap-4"><span>Ciclo</span><strong className="text-slate-900">{tenant.ciclo_facturacion || "-"}</strong></div>
              <div className="flex justify-between gap-4"><span>Monto</span><strong className="text-slate-900">S/{Number(tenant.monto || 0).toFixed(2)}</strong></div>
              <div className="flex justify-between gap-4"><span>Inicio</span><strong className="text-slate-900">{tenant.fecha_inicio ? formatDate(tenant.fecha_inicio) : "-"}</strong></div>
              <div className="flex justify-between gap-4"><span>Siguiente cobro</span><strong className="text-slate-900">{tenant.fecha_siguiente_cobro ? formatDate(tenant.fecha_siguiente_cobro) : "-"}</strong></div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-5 xl:col-span-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">Sede principal y administrador</h2>
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-slate-600">
              <div className="space-y-3">
                <div className="flex justify-between gap-4"><span>Sede</span><strong className="text-slate-900">{tenant.sede_principal || "-"}</strong></div>
                <div className="flex justify-between gap-4"><span>Ciudad</span><strong className="text-slate-900">{tenant.ciudad || "-"}</strong></div>
                <div className="flex justify-between gap-4"><span>Región</span><strong className="text-slate-900">{tenant.region || "-"}</strong></div>
                <div className="flex justify-between gap-4"><span>Dirección</span><strong className="text-slate-900">{tenant.direccion_linea1 || "-"}</strong></div>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between gap-4"><span>Administrador</span><strong className="text-slate-900">{tenant.administrador_nombre || "Pendiente"}</strong></div>
                <div className="flex justify-between gap-4"><span>Correo admin</span><strong className="text-slate-900">{tenant.administrador_correo || "-"}</strong></div>
                <div className="flex justify-between gap-4"><span>Hora entrada</span><strong className="text-slate-900">{tenant.hora_entrada || "-"}</strong></div>
                <div className="flex justify-between gap-4"><span>Hora salida</span><strong className="text-slate-900">{tenant.hora_salida || "-"}</strong></div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-5 xl:col-span-2">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">Sedes</h2>
                <p className="mt-1 text-sm text-slate-500">Sedes activas: {tenant.sedes_activas ?? 0} / {branchLimitLabel}</p>
              </div>
              {!canCreateBranch && <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">Límite del plan alcanzado</span>}
            </div>

            <div className="space-y-3">
              {branches.map((branch) => (
                <div key={branch.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{branch.codigo}</p>
                      <h3 className="text-lg font-bold text-slate-900">{branch.nombre}</h3>
                      <p className="text-sm text-slate-500">{branch.ciudad || "-"} · {branch.region || "-"}</p>
                    </div>
                    <div className="flex gap-2">
                      {branch.es_principal && <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-700">Principal</span>}
                      <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", branch.activa ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600")}>{branch.activa ? "Activa" : "Inactiva"}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-4">
              <h3 className="text-sm font-bold text-slate-900">Agregar sede</h3>
              <p className="mt-1 text-xs text-slate-400">Disponible según el límite de sedes del plan del inquilino.</p>
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {[
                  ["Código", "codigo"],
                  ["Nombre", "nombre"],
                  ["Correo", "correo"],
                  ["Teléfono", "telefono"],
                  ["Ciudad", "ciudad"],
                  ["Región", "region"],
                  ["Dirección", "direccion"],
                  ["Descripción", "descripcion"],
                ].map(([label, key]) => (
                  <div key={key} className={key === "direccion" || key === "descripcion" ? "xl:col-span-3" : ""}>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</label>
                    <input
                      value={(branchForm as any)[key]}
                      onChange={(e) => setBranchForm((current) => ({ ...current, [key]: e.target.value }))}
                      className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-100"
                    />
                  </div>
                ))}
              </div>
              <label className="mt-4 flex items-center gap-3 text-sm text-slate-600">
                <input type="checkbox" checked={branchForm.esPrincipal} onChange={(e) => setBranchForm((current) => ({ ...current, esPrincipal: e.target.checked }))} />
                Marcar como sede principal
              </label>
              <button onClick={createBranch} disabled={savingBranch || !canCreateBranch} className="mt-4 rounded-2xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-900 disabled:opacity-50">
                {savingBranch ? "Creando sede..." : "Crear sede"}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {statCards.map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="mb-3 inline-flex rounded-2xl bg-slate-100 p-3 text-slate-700"><Icon size={18} /></div>
              <p className="text-3xl font-black text-slate-900">{value}</p>
              <p className="mt-1 text-sm text-slate-500">{label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SuperadminRouter({ page, navigate, onLogout, authToken }: { page: string; navigate: (p: string) => void; onLogout: () => void; authToken: string; }) {
  const detailPrefix = "superadmin-inquilino-detalle:";
  const isDetail = page.startsWith(detailPrefix);
  const current = (isDetail ? "superadmin-inquilino-detalle" : page) as SuperadminPage;
  const detailTenantId = isDetail ? page.slice(detailPrefix.length) : "";
  return (
    <SuperadminLayout page={current} navigate={(p) => navigate(p)} onLogout={onLogout}>
      {current === "superadmin-dashboard" && <SuperadminDashboardPage authToken={authToken} />}
      {current === "superadmin-inquilinos" && <SuperadminTenantsPage authToken={authToken} navigate={navigate} />}
      {current === "superadmin-inquilino-detalle" && <SuperadminTenantDetailPage authToken={authToken} tenantId={detailTenantId} onBack={() => navigate("superadmin-inquilinos")} />}
      {current === "superadmin-planes" && <SuperadminPlansPage authToken={authToken} />}
    </SuperadminLayout>
  );
}
