import { useState, useEffect, ElementType } from "react";
import { AdminRouter } from "../features/admin/AdminPages";
import { ReceptionistRouter } from "../features/reception/ReceptionistPages";
import { SuperadminRouter } from "../features/superadmin/SuperadminPages";
import { mapApiErrorToMessage } from "./lib/apiErrors";
import {
  Wifi, Tv, UtensilsCrossed, Bath, Wind, Car, Clock,
  Star, MapPin, Search, Users, Calendar, Menu, X, Check,
  ArrowRight, ArrowLeft, Shield, Mail, Phone, Eye, EyeOff, Globe,
  Building2, LayoutDashboard, Heart, User, Settings, LogOut,
  Bell, Download, Pencil, ChevronRight, ChevronDown,
  CreditCard, Smartphone, Banknote, CheckCircle, Printer, FileText,
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────

type BookingData = {
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  pricePerNight: number;
  subtotal: number;
  taxes: number;
  total: number;
  services: { desayuno: boolean; lavanderia: boolean; transporte: boolean };
  paymentMethod: string;
  reservationCode: string;
};

type Page =
  | "inicio" | "habitaciones" | "detalle" | "login" | "registro"
  | "servicios" | "nosotros" | "contacto"
  | "dashboard" | "mis-reservas" | "detalle-reserva" | "mi-perfil"
  | "favoritos" | "configuracion"
  | "confirmacion-reserva" | "metodo-pago" | "pago-exitoso" | "comprobante"
  | "admin-dashboard" | "admin-habitaciones" | "admin-reservas"
  | "admin-huespedes" | "admin-empleados" | "admin-pagos"
  | "admin-reportes" | "admin-config"
  | "admin-calendario" | "admin-detalle-reserva"
  | "superadmin-dashboard" | "superadmin-inquilinos" | "superadmin-planes"
  | `superadmin-inquilino-detalle:${string}`
  | "recep-dashboard" | "recep-habitaciones" | "recep-reservas"
  | "recep-huespedes" | "recep-pagos";

type ReservationStatus = "confirmada" | "pendiente" | "finalizada" | "cancelada";

type Room = {
  id: number;
  name: string;
  price: number;
  capacity: number;
  type: string;
  description: string;
  fullDescription: string;
  image: string;
  images: string[];
  amenities: string[];
  available: boolean;
  rating: number;
  reviews: number;
  size: number;
};

type Reservation = {
  id: string;
  room: Room;
  checkIn: string;
  checkOut: string;
  guests: number;
  pricePerNight: number;
  total: number;
  status: ReservationStatus;
  paymentMethod: string;
  nights: number;
};

type UserRole = "cliente" | "admin" | "recepcionista" | "superadmin";

type ApiUser = {
  id: number;
  name: string;
  lastName: string;
  email: string;
  dni?: string;
  phone?: string;
  nationality?: string;
  address?: string;
  birthDate?: string;
  role: UserRole;
};

type ApiRoom = {
  id: number;
  number?: number;
  name: string;
  type: string;
  capacity: number;
  price: number;
  status: string;
  amenities: string[];
  image: string;
  description: string;
};

type ApiReservation = {
  id: string;
  roomId: number;
  room: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  total: number;
  status: ReservationStatus;
  method?: string;
  paymentMethod?: string;
  nights: number;
};

type TenantBranding = {
  tenantCode: string;
  nombrePublico: string;
  ubicacionCorta: string;
  heroTitulo: string;
  heroSubtitulo: string;
  descripcionCorta: string;
  direccionPublica: string;
  telefonoContacto: string;
  correoContacto: string;
  footerTexto: string;
  logoLetra: string;
  logoTexto: string;
  colorPrimario: string;
  colorSecundario: string;
  imagenesHome: string[];
  ventajas?: Array<{ titulo: string; descripcion: string; icono?: string }>;
  galeria?: Array<{ url: string; alt: string; tall?: boolean }>;
  testimonios?: Array<{ nombre: string; ciudad: string; rating: number; comentario: string; iniciales: string; fecha: string }>;
  ubicacionTitulo?: string;
  ubicacionDescripcion?: string;
};

const API_BASE = "/api";
const DEFAULT_TENANT_CODE = new URLSearchParams(window.location.search).get("tenant") || "HOTEL-DEMO";
const DEFAULT_VIEW = new URLSearchParams(window.location.search).get("view") === "login" ? "login" : "inicio";
const DEFAULT_BRANDING: TenantBranding = {
  tenantCode: DEFAULT_TENANT_CODE,
  nombrePublico: "Hotel Premier",
  ubicacionCorta: "Tacna, Perú",
  heroTitulo: "Disfruta una experiencia inolvidable en Premier",
  heroSubtitulo: "Reserva habitaciones cómodas, modernas y totalmente equipadas en el corazón de Tacna.",
  descripcionCorta: "Hotel moderno en el corazón de Tacna, Perú. Ofrecemos una experiencia inolvidable con las mejores comodidades.",
  direccionPublica: "Av. Bolognesi 125, Tacna, Perú",
  telefonoContacto: "+51 052 123 456",
  correoContacto: "reservas@hotelpremier.pe",
  footerTexto: "© 2025 Hotel Premier. Todos los derechos reservados.",
  logoLetra: "P",
  logoTexto: "Premier",
  colorPrimario: "#355C7D",
  colorSecundario: "#C06C84",
  imagenesHome: [
    "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1920&h=1080&fit=crop&auto=format",
    "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=1920&h=1080&fit=crop&auto=format",
    "https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=1920&h=1080&fit=crop&auto=format",
  ],
  ventajas: [
    { titulo: "WiFi Gratuito", descripcion: "Conexión de alta velocidad en todas las áreas del hotel", icono: "wifi" },
    { titulo: "Cocina Equipada", descripcion: "Habitaciones con cocina completa disponibles", icono: "kitchen" },
    { titulo: "Recepción 24h", descripcion: "Personal disponible las 24 horas para asistirte", icono: "clock" },
    { titulo: "Estacionamiento", descripcion: "Amplio estacionamiento gratuito para huéspedes", icono: "car" },
    { titulo: "Lavandería", descripcion: "Servicio de lavandería y planchado disponible", icono: "shield" },
    { titulo: "Excelente Ubicación", descripcion: "En el corazón de la ciudad, cerca de todo", icono: "mappin" },
  ],
  galeria: [
    { url: "https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=600&h=400&fit=crop&auto=format", alt: "Piscina del hotel", tall: false },
    { url: "https://images.unsplash.com/photo-1445019980597-93fa8acb246c?w=600&h=400&fit=crop&auto=format", alt: "Restaurante del hotel", tall: false },
    { url: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=600&h=800&fit=crop&auto=format", alt: "Área de spa", tall: true },
    { url: "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600&h=400&fit=crop&auto=format", alt: "Habitación de lujo", tall: false },
    { url: "https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?w=600&h=400&fit=crop&auto=format", alt: "Vista panorámica", tall: false },
  ],
  testimonios: [
    { nombre: "María González", ciudad: "Lima, Perú", rating: 5, comentario: "Excelente hotel, las habitaciones son muy cómodas y el personal es sumamente atento. La ubicación es perfecta. Definitivamente volveré.", iniciales: "MG", fecha: "Diciembre 2024" },
    { nombre: "Carlos Rodríguez", ciudad: "Arequipa, Perú", rating: 5, comentario: "Una experiencia increíble. La Suite Premium superó todas mis expectativas. El jacuzzi y la terraza con vista a la ciudad son espectaculares.", iniciales: "CR", fecha: "Noviembre 2024" },
    { nombre: "Ana Flores", ciudad: "Tacna, Perú", rating: 4, comentario: "Muy buen hotel para viajes de negocios. La conexión WiFi es excelente y el área de trabajo es cómoda. El servicio de recepción es impecable.", iniciales: "AF", fecha: "Enero 2025" },
  ],
  ubicacionTitulo: "¿Dónde estamos?",
  ubicacionDescripcion: "Ubicación céntrica con acceso rápido a los principales puntos de interés.",
};

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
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

function roomFromApi(room: ApiRoom): Room {
  const sizeByType: Record<string, number> = { individual: 20, doble: 28, matrimonial: 32, familiar: 65, suite: 85 };
  return {
    id: room.id,
    name: room.name,
    price: room.price,
    capacity: room.capacity,
    type: room.type,
    description: room.description,
    fullDescription: room.description,
    image: room.image,
    images: [
      room.image,
      room.image.replace("w=600&h=400", "w=1200&h=700"),
      room.image.replace("w=600&h=400", "w=900&h=600"),
    ],
    amenities: room.amenities,
    available: room.status === "disponible",
    rating: room.type === "suite" ? 4.9 : room.type === "familiar" ? 4.7 : 4.6,
    reviews: 80 + room.id * 17,
    size: sizeByType[room.type] || 25,
  };
}

function initialsFor(user?: Pick<ApiUser, "name" | "lastName"> | null) {
  if (!user) return "HP";
  return `${user.name?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase() || "HP";
}

function loyaltyFromReservations(reservations: Reservation[]) {
  const points = reservations
    .filter((reservation) => reservation.status !== "cancelada")
    .reduce((sum, reservation) => sum + Math.round(reservation.total / 10), 0);
  const level = points >= 5000 ? "Platino" : points >= 2500 ? "Gold" : "Cliente";
  const nextLevel = points >= 5000 ? 7500 : points >= 2500 ? 5000 : 2500;
  return {
    level,
    points,
    nextLevel,
    benefits: level === "Cliente"
      ? ["Reservas en línea", "Historial de estadías", "Ofertas para clientes"]
      : ["Desayuno incluido", "Early check-in", "Late check-out"],
  };
}

function reservationFromApi(reservation: ApiReservation, rooms: Room[]): Reservation {
  const room = rooms.find((item) => item.id === reservation.roomId) || ROOMS[0];
  return {
    id: reservation.id,
    room,
    checkIn: reservation.checkIn,
    checkOut: reservation.checkOut,
    guests: reservation.guests,
    pricePerNight: room.price,
    total: reservation.total,
    status: reservation.status,
    paymentMethod: reservation.paymentMethod || reservation.method || "Pendiente",
    nights: reservation.nights,
  };
}

// ─── Data ────────────────────────────────────────────────────────────────────

const ROOMS: Room[] = [
  {
    id: 1,
    name: "Habitación Individual",
    price: 90,
    capacity: 1,
    type: "individual",
    description: "Habitación acogedora ideal para el viajero solitario, con todo lo necesario para una estadía confortable.",
    fullDescription: "Nuestra Habitación Individual ofrece un espacio cuidadosamente diseñado para el viajero que busca comodidad y funcionalidad. Cuenta con una cama de plaza y media premium, escritorio de trabajo, armario empotrado y baño privado con amenidades de cortesía.",
    image: "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800&h=500&fit=crop&auto=format",
    images: [
      "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=1200&h=700&fit=crop&auto=format",
      "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=1200&h=700&fit=crop&auto=format",
      "https://images.unsplash.com/photo-1584132967334-10e028bd69f7?w=1200&h=700&fit=crop&auto=format",
    ],
    amenities: ["wifi", "tv", "bath", "ac"],
    available: true, rating: 4.5, reviews: 128, size: 20,
  },
  {
    id: 2,
    name: "Habitación Doble",
    price: 140,
    capacity: 2,
    type: "doble",
    description: "Espaciosa habitación con dos camas individuales, perfecta para compañeros de viaje o colegas de trabajo.",
    fullDescription: "La Habitación Doble Premier ofrece el espacio ideal para dos personas, con dos camas individuales de alta calidad, amplio guardarropa, área de trabajo y baño privado completo.",
    image: "https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&h=500&fit=crop&auto=format",
    images: [
      "https://images.unsplash.com/photo-1590490360182-c33d57733427?w=1200&h=700&fit=crop&auto=format",
      "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=1200&h=700&fit=crop&auto=format",
      "https://images.unsplash.com/photo-1584132967334-10e028bd69f7?w=1200&h=700&fit=crop&auto=format",
    ],
    amenities: ["wifi", "tv", "bath", "ac"],
    available: true, rating: 4.6, reviews: 95, size: 28,
  },
  {
    id: 3,
    name: "Habitación Matrimonial",
    price: 170,
    capacity: 2,
    type: "matrimonial",
    description: "Romántica habitación con cama king size, diseñada para parejas que buscan intimidad y confort.",
    fullDescription: "Nuestra Habitación Matrimonial es el refugio perfecto para parejas. Cuenta con una lujosa cama king size, iluminación ambiente, minibar y un espacioso baño privado. El ambiente cálido y sofisticado hace de esta habitación una experiencia memorable.",
    image: "https://images.unsplash.com/photo-1505693314120-0d443867891c?w=800&h=500&fit=crop&auto=format",
    images: [
      "https://images.unsplash.com/photo-1505693314120-0d443867891c?w=1200&h=700&fit=crop&auto=format",
      "https://images.unsplash.com/photo-1590490360182-c33d57733427?w=1200&h=700&fit=crop&auto=format",
      "https://images.unsplash.com/photo-1584132967334-10e028bd69f7?w=1200&h=700&fit=crop&auto=format",
    ],
    amenities: ["wifi", "tv", "bath", "ac", "kitchen"],
    available: true, rating: 4.8, reviews: 210, size: 32,
  },
  {
    id: 4,
    name: "Suite Familiar",
    price: 280,
    capacity: 4,
    type: "familiar",
    description: "Amplia suite con sala de estar, cocina equipada y habitaciones separadas, ideal para familias.",
    fullDescription: "La Suite Familiar Premier incluye dos habitaciones conectadas, sala de estar, comedor, cocina completamente equipada, dos baños privados y una terraza privada con vista panorámica a Tacna.",
    image: "https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=800&h=500&fit=crop&auto=format",
    images: [
      "https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1200&h=700&fit=crop&auto=format",
      "https://images.unsplash.com/photo-1505693314120-0d443867891c?w=1200&h=700&fit=crop&auto=format",
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&h=700&fit=crop&auto=format",
    ],
    amenities: ["wifi", "tv", "bath", "ac", "kitchen", "parking"],
    available: true, rating: 4.7, reviews: 87, size: 65,
  },
  {
    id: 5,
    name: "Suite Premium",
    price: 420,
    capacity: 2,
    type: "suite",
    description: "Nuestra suite más exclusiva con terraza panorámica, jacuzzi y todos los lujos para una experiencia única.",
    fullDescription: "La Suite Premium es la joya de Hotel Premier. Disfruta de sala de estar con vista panorámica, cama king size, baño con jacuzzi y ducha de lluvia, cocina gourmet, terraza privada y servicio personalizado las 24 horas.",
    image: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&h=500&fit=crop&auto=format",
    images: [
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1200&h=700&fit=crop&auto=format",
      "https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1200&h=700&fit=crop&auto=format",
      "https://images.unsplash.com/photo-1505693314120-0d443867891c?w=1200&h=700&fit=crop&auto=format",
    ],
    amenities: ["wifi", "tv", "bath", "ac", "kitchen", "parking"],
    available: false, rating: 4.9, reviews: 156, size: 85,
  },
];

const AMENITY_INFO: Record<string, { icon: ElementType; label: string }> = {
  wifi: { icon: Wifi, label: "WiFi gratuito" },
  tv: { icon: Tv, label: "Smart TV" },
  bath: { icon: Bath, label: "Baño privado" },
  ac: { icon: Wind, label: "Aire acondicionado" },
  kitchen: { icon: UtensilsCrossed, label: "Cocina equipada" },
  parking: { icon: Car, label: "Estacionamiento" },
};

const HERO_IMAGES = [
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1920&h=1080&fit=crop&auto=format",
  "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=1920&h=1080&fit=crop&auto=format",
  "https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=1920&h=1080&fit=crop&auto=format",
];

const GALLERY_IMAGES = [
  { url: "https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=600&h=400&fit=crop&auto=format", alt: "Piscina del hotel", tall: false },
  { url: "https://images.unsplash.com/photo-1445019980597-93fa8acb246c?w=600&h=400&fit=crop&auto=format", alt: "Restaurante Premier", tall: false },
  { url: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=600&h=800&fit=crop&auto=format", alt: "Área de spa", tall: true },
  { url: "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600&h=400&fit=crop&auto=format", alt: "Habitación de lujo", tall: false },
  { url: "https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?w=600&h=400&fit=crop&auto=format", alt: "Vista panorámica", tall: false },
];

const REVIEWS = [
  { name: "María González", city: "Lima, Perú", rating: 5, comment: "Excelente hotel, las habitaciones son muy cómodas y el personal es sumamente atento. La ubicación es perfecta. Definitivamente volveré.", initials: "MG", date: "Diciembre 2024" },
  { name: "Carlos Rodríguez", city: "Arequipa, Perú", rating: 5, comment: "Una experiencia increíble. La Suite Premium superó todas mis expectativas. El jacuzzi y la terraza con vista a la ciudad son espectaculares.", initials: "CR", date: "Noviembre 2024" },
  { name: "Ana Flores", city: "Tacna, Perú", rating: 4, comment: "Muy buen hotel para viajes de negocios. La conexión WiFi es excelente y el área de trabajo es cómoda. El servicio de recepción es impecable.", initials: "AF", date: "Enero 2025" },
];

// ─── Dashboard initial data ───────────────────────────────────────────────────

const DEFAULT_RESERVATIONS: Reservation[] = [
  {
    id: "PRE-2025-001",
    room: ROOMS[2],
    checkIn: "2025-07-10",
    checkOut: "2025-07-13",
    guests: 2,
    pricePerNight: 170,
    total: 602,
    status: "confirmada",
    paymentMethod: "Visa ****1234",
    nights: 3,
  },
  {
    id: "PRE-2025-002",
    room: ROOMS[3],
    checkIn: "2025-08-20",
    checkOut: "2025-08-25",
    guests: 4,
    pricePerNight: 280,
    total: 1652,
    status: "pendiente",
    paymentMethod: "Mastercard ****5678",
    nights: 5,
  },
  {
    id: "PRE-2024-015",
    room: ROOMS[0],
    checkIn: "2024-12-01",
    checkOut: "2024-12-03",
    guests: 1,
    pricePerNight: 90,
    total: 212,
    status: "finalizada",
    paymentMethod: "Yape",
    nights: 2,
  },
  {
    id: "PRE-2024-008",
    room: ROOMS[1],
    checkIn: "2024-10-15",
    checkOut: "2024-10-17",
    guests: 2,
    pricePerNight: 140,
    total: 330,
    status: "cancelada",
    paymentMethod: "Visa ****1234",
    nights: 2,
  },
];

const INITIAL_FAVORITES = [ROOMS[2], ROOMS[4], ROOMS[3]];

const DASH_PAGES: Page[] = [
  "dashboard", "mis-reservas", "detalle-reserva", "mi-perfil", "favoritos", "configuracion",
];

const ADMIN_PAGES: Page[] = [
  "admin-dashboard", "admin-habitaciones", "admin-reservas",
  "admin-huespedes", "admin-empleados", "admin-pagos",
  "admin-reportes", "admin-config",
  "admin-calendario", "admin-detalle-reserva",
];

const SUPERADMIN_PAGES: Page[] = [
  "superadmin-dashboard", "superadmin-inquilinos", "superadmin-planes",
];

const RECEP_PAGES: Page[] = [
  "recep-dashboard", "recep-habitaciones", "recep-reservas",
  "recep-huespedes", "recep-pagos",
];

// ─── Utilities ───────────────────────────────────────────────────────────────

function cn(...classes: (string | undefined | false | null)[]) {
  return classes.filter(Boolean).join(" ");
}

function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split("-");
  const months = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  return `${day} ${months[parseInt(month) - 1]} ${year}`;
}

// ─── Shared Components ────────────────────────────────────────────────────────

function PremierLogo({ light = false, branding = DEFAULT_BRANDING }: { light?: boolean; branding?: TenantBranding }) {
  return (
    <div className="flex items-center gap-2">
      <div
        className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
        style={{ background: `linear-gradient(135deg, ${branding.colorPrimario}, ${branding.colorSecundario})` }}
      >
        {branding.logoLetra}
      </div>
      <span className="text-xl font-bold tracking-tight" style={{ color: light ? "white" : branding.colorPrimario }}>
        {branding.logoTexto}
      </span>
    </div>
  );
}

function StarRating({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={size}
          fill={star <= Math.round(rating) ? "#F67280" : "none"}
          stroke={star <= Math.round(rating) ? "#F67280" : "#d1d5db"}
        />
      ))}
    </div>
  );
}

const STATUS_CONFIG: Record<ReservationStatus, { bg: string; text: string; dot: string; label: string }> = {
  confirmada: { bg: "bg-emerald-100", text: "text-emerald-700", dot: "bg-emerald-500", label: "Confirmada" },
  pendiente: { bg: "bg-amber-100", text: "text-amber-700", dot: "bg-amber-500", label: "Pendiente" },
  finalizada: { bg: "bg-blue-100", text: "text-blue-700", dot: "bg-blue-400", label: "Finalizada" },
  cancelada: { bg: "bg-red-100", text: "text-red-600", dot: "bg-red-500", label: "Cancelada" },
};

function StatusBadge({ status }: { status: ReservationStatus }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${cfg.bg} ${cfg.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

function Navbar({
  page, setPage, isLoggedIn, onDashboard, branding,
}: {
  page: Page;
  setPage: (p: Page) => void;
  isLoggedIn: boolean;
  onDashboard: () => void;
  branding: TenantBranding;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const NAV_LINKS: { label: string; key: Page }[] = [
    { label: "Inicio", key: "inicio" },
    { label: "Habitaciones", key: "habitaciones" },
    { label: "Servicios", key: "servicios" },
    { label: "Nosotros", key: "nosotros" },
    { label: "Contacto", key: "contacto" },
  ];

  const isHero = page === "inicio" && !scrolled;

  const navigateHotelLogin = () => {
    const query = new URLSearchParams(window.location.search);
    query.set("tenant", branding.tenantCode || DEFAULT_TENANT_CODE);
    query.delete("platform");
    query.set("view", "login");
    window.location.assign(`${window.location.pathname}?${query.toString()}`);
  };

  const navigatePlatformLogin = () => {
    window.location.assign(`${window.location.pathname}?platform=1&view=login`);
  };

  const navigate = (p: Page) => {
    setPage(p);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <nav className={cn("fixed top-0 left-0 right-0 z-50 transition-all duration-300", isHero ? "bg-transparent" : "bg-white/95 backdrop-blur-md shadow-sm border-b border-gray-100/80")}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 lg:h-20">
          <button onClick={() => navigate("inicio")}>
            <PremierLogo light={isHero} branding={branding} />
          </button>

          <div className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <button key={link.key} onClick={() => navigate(link.key)}
                className={cn("px-3 py-2 rounded-lg text-sm font-medium transition-all", isHero ? (page === link.key ? "text-white bg-white/20" : "text-white/80 hover:text-white hover:bg-white/10") : (page === link.key ? "text-[#355C7D] bg-[#355C7D]/8" : "text-gray-600 hover:text-[#355C7D] hover:bg-[#355C7D]/5"))}>
                {link.label}
              </button>
            ))}
          </div>

          <div className="hidden lg:flex items-center gap-2">
            {isLoggedIn ? (
              <button onClick={onDashboard}
                className={cn("flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium transition-all", isHero ? "text-white hover:bg-white/10" : "text-gray-700 hover:bg-gray-50")}>
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
                  MG
                </div>
                <span>Mi Cuenta</span>
                <ChevronDown size={14} />
              </button>
            ) : (
              <>
                <button onClick={navigateHotelLogin} className={cn("px-4 py-2 rounded-full text-sm font-medium transition-all", isHero ? "text-white hover:bg-white/10" : "text-[#355C7D] hover:bg-[#355C7D]/8")}>
                  Iniciar Sesión
                </button>
                <button onClick={() => navigate("registro")} className={cn("px-4 py-2 rounded-full text-sm font-medium transition-all", isHero ? "bg-white/20 text-white hover:bg-white/30" : "bg-[#355C7D] text-white hover:bg-[#2a4a65]")}>
                  Registrarse
                </button>
                <button onClick={() => navigate("habitaciones")} className="px-4 py-2 rounded-full text-sm font-semibold text-white hover:opacity-90 transition-opacity" style={{ background: "linear-gradient(135deg, #F67280, #C06C84)" }}>
                  Reservar Ahora
                </button>
              </>
            )}
          </div>

          <button className={cn("lg:hidden p-2 rounded-lg", isHero ? "text-white" : "text-gray-700")} onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="lg:hidden bg-white border-t border-gray-100 shadow-xl">
          <div className="px-4 py-4 space-y-1">
            {NAV_LINKS.map((link) => (
              <button key={link.key} onClick={() => navigate(link.key)}
                className={cn("w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-colors", page === link.key ? "bg-[#355C7D]/10 text-[#355C7D]" : "text-gray-700 hover:bg-gray-50")}>
                {link.label}
              </button>
            ))}
            <div className="pt-3 border-t border-gray-100 flex flex-col gap-2">
              {isLoggedIn ? (
                <button onClick={() => { onDashboard(); setMenuOpen(false); }} className="w-full py-3 rounded-xl text-sm font-semibold text-white" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
                  Mi Cuenta
                </button>
              ) : (
                <>
                  <button onClick={navigateHotelLogin} className="w-full py-3 rounded-xl text-sm font-medium text-[#355C7D] border border-[#355C7D]/20">Iniciar Sesión</button>
                  <button onClick={() => navigate("registro")} className="w-full py-3 rounded-xl text-sm font-semibold text-white" style={{ background: "linear-gradient(135deg, #F67280, #C06C84)" }}>Registrarse</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
      {!isLoggedIn && !isHero && (
        <div className="absolute right-6 -bottom-9 hidden lg:block">
          <button onClick={navigatePlatformLogin} className="text-xs font-medium text-slate-500 hover:text-slate-700 underline underline-offset-4">
            Acceso de plataforma
          </button>
        </div>
      )}
    </nav>
  );
}

function Footer({ setPage, branding }: { setPage: (p: Page) => void; branding: TenantBranding }) {
  const navigate = (p: Page) => { setPage(p); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const navLinks: { label: string; key: Page }[] = [
    { label: "Inicio", key: "inicio" }, { label: "Habitaciones", key: "habitaciones" },
    { label: "Servicios", key: "servicios" }, { label: "Nosotros", key: "nosotros" },
    { label: "Contacto", key: "contacto" },
  ];
  return (
    <footer className="bg-[#1a1a2e] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm" style={{ background: `linear-gradient(135deg, ${branding.colorPrimario}, ${branding.colorSecundario})` }}>{branding.logoLetra}</div>
              <span className="text-xl font-bold">{branding.logoTexto}</span>
            </div>
            <p className="text-gray-400 text-sm leading-relaxed mb-6">{branding.descripcionCorta}</p>
            <div className="flex gap-2">
              {["f", "ig", "tw"].map((s, i) => (
                <div key={i} className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 cursor-pointer transition-colors text-xs font-bold text-white/70">{s}</div>
              ))}
            </div>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">Navegación</h4>
            <ul className="space-y-2">
              {navLinks.map((item) => (
                <li key={item.key}><button onClick={() => navigate(item.key)} className="text-gray-400 hover:text-white text-sm transition-colors">{item.label}</button></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">Habitaciones</h4>
            <ul className="space-y-2">
              {ROOMS.map((room) => (
                <li key={room.id}><button onClick={() => navigate("habitaciones")} className="text-gray-400 hover:text-white text-sm transition-colors">{room.name}</button></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">Contacto</h4>
            <ul className="space-y-3">
              {[{ Icon: MapPin, text: branding.direccionPublica }, { Icon: Phone, text: branding.telefonoContacto }, { Icon: Mail, text: branding.correoContacto }, { Icon: Clock, text: "Recepción 24 horas" }].map(({ Icon, text }, i) => (
                <li key={i} className="flex items-start gap-3"><Icon size={15} className="text-[#F67280] mt-0.5 flex-shrink-0" /><span className="text-gray-400 text-sm">{text}</span></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-12 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-gray-500 text-sm">{branding.footerTexto}</p>
          <div className="flex gap-6">
            <button className="text-gray-500 hover:text-white text-sm transition-colors">Términos y condiciones</button>
            <button className="text-gray-500 hover:text-white text-sm transition-colors">Privacidad</button>
          </div>
        </div>
      </div>
    </footer>
  );
}

function RoomCard({ room, setPage, setSelectedRoom }: { room: Room; setPage: (p: Page) => void; setSelectedRoom: (r: Room) => void }) {
  const handleDetail = () => { setSelectedRoom(room); setPage("detalle"); window.scrollTo({ top: 0, behavior: "smooth" }); };
  return (
    <div className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 group cursor-pointer">
      <div className="relative overflow-hidden h-52 bg-gray-100">
        <img src={room.image} alt={room.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        {!room.available && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <span className="bg-white text-gray-700 text-xs font-semibold px-3 py-1 rounded-full">No disponible</span>
          </div>
        )}
        <div className="absolute top-3 right-3">
          <div className="bg-white/90 backdrop-blur-sm rounded-xl px-3 py-1.5">
            <span className="text-sm font-bold text-[#355C7D]">S/{room.price}</span>
            <span className="text-xs text-gray-400">/noche</span>
          </div>
        </div>
        {room.available && <div className="absolute top-3 left-3"><div className="bg-emerald-500 text-white text-xs font-semibold px-2.5 py-1 rounded-full">Disponible</div></div>}
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between mb-2">
          <h3 className="font-semibold text-gray-800">{room.name}</h3>
          <div className="flex items-center gap-1 text-xs text-gray-400"><Users size={12} /><span>{room.capacity} {room.capacity === 1 ? "persona" : "personas"}</span></div>
        </div>
        <div className="flex items-center gap-2 mb-3"><StarRating rating={room.rating} size={13} /><span className="text-xs text-gray-400">({room.reviews})</span></div>
        <p className="text-gray-500 text-sm leading-relaxed mb-4 line-clamp-2">{room.description}</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5 mb-4">
          {room.amenities.slice(0, 4).map((key) => {
            const info = AMENITY_INFO[key];
            if (!info) return null;
            const Icon = info.icon;
            return (<div key={key} className="flex items-center gap-1 text-xs text-gray-400"><Icon size={12} className="text-[#355C7D]" /><span>{info.label}</span></div>);
          })}
        </div>
        <button onClick={handleDetail} disabled={!room.available}
          className={cn("w-full py-2.5 rounded-xl text-sm font-semibold transition-all", room.available ? "text-white hover:opacity-90" : "bg-gray-100 text-gray-400 cursor-not-allowed")}
          style={room.available ? { background: "linear-gradient(135deg, #355C7D, #6C5B7B)" } : {}}>
          Ver detalles
        </button>
      </div>
    </div>
  );
}

// ─── Dashboard Layout ─────────────────────────────────────────────────────────

const DASH_PAGE_TITLES: Partial<Record<Page, string>> = {
  dashboard: "Panel de Control",
  "mis-reservas": "Mis Reservas",
  "detalle-reserva": "Detalle de Reserva",
  "mi-perfil": "Mi Perfil",
  favoritos: "Mis Favoritos",
  configuracion: "Configuración",
};

function DashboardLayout({
  page, setPage, onLogout, selectedReservation, setSelectedReservation, setSelectedRoom, currentUser, reservations,
}: {
  page: Page;
  setPage: (p: Page) => void;
  onLogout: () => void;
  selectedReservation: Reservation;
  setSelectedReservation: (r: Reservation) => void;
  setSelectedRoom: (r: Room) => void;
  currentUser: ApiUser | null;
  reservations: Reservation[];
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [favorites, setFavorites] = useState<Room[]>(INITIAL_FAVORITES);
  const displayUser = currentUser || {
    id: 0,
    name: "Cliente",
    lastName: "Premier",
    email: "cliente@premier.pe",
    role: "cliente" as UserRole,
  };
  const userInitials = initialsFor(displayUser);
  const loyalty = loyaltyFromReservations(reservations);

  const NAV_ITEMS = [
    { icon: LayoutDashboard, label: "Inicio", key: "dashboard" as Page },
    { icon: Calendar, label: "Mis Reservas", key: "mis-reservas" as Page },
    { icon: Heart, label: "Favoritos", key: "favoritos" as Page },
    { icon: User, label: "Mi Perfil", key: "mi-perfil" as Page },
    { icon: Settings, label: "Configuración", key: "configuracion" as Page },
  ];

  const navigate = (p: Page) => { setPage(p); setSidebarOpen(false); window.scrollTo({ top: 0 }); };

  const goToReservationDetail = (res: Reservation) => {
    setSelectedReservation(res);
    navigate("detalle-reserva");
  };

  const goToRoomDetail = (room: Room) => {
    setSelectedRoom(room);
    setPage("detalle");
  };

  return (
    <div className="flex min-h-screen bg-[#F8F9FC]">
      {/* Sidebar overlay (mobile) */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={cn("fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-100 flex flex-col transition-transform duration-300", sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0")}>
        {/* Logo */}
        <div className="p-5 border-b border-gray-100">
          <button onClick={() => setPage("inicio")}><PremierLogo /></button>
        </div>

        {/* User card */}
        <div className="mx-3 mt-4 p-3 rounded-xl bg-[#F8F9FC] border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
              {userInitials}
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm text-gray-800 truncate">{displayUser.name} {displayUser.lastName}</p>
              <div className="flex items-center gap-1">
                <span className="text-xs font-medium px-1.5 py-0.5 rounded-md text-amber-700 bg-amber-100">
                  {loyalty.level}
                </span>
                <span className="text-xs text-gray-400">{loyalty.points.toLocaleString()} pts</span>
              </div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 mt-3 space-y-0.5">
          {NAV_ITEMS.map(({ icon: Icon, label, key }) => (
            <button key={key} onClick={() => navigate(key)}
              className={cn("w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all", page === key ? "bg-[#355C7D] text-white shadow-sm" : "text-gray-600 hover:bg-gray-50 hover:text-gray-800")}>
              <Icon size={17} />
              {label}
            </button>
          ))}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-gray-100">
          <button onClick={onLogout} className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition-colors">
            <LogOut size={17} />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen">
        {/* Topbar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-gray-100 px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg text-gray-500 hover:bg-gray-50">
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-1.5 text-sm text-gray-400">
              {page !== "dashboard" && (
                <>
                  <button onClick={() => navigate("dashboard")} className="hover:text-[#355C7D] transition-colors">Inicio</button>
                  <ChevronRight size={14} />
                </>
              )}
              <span className="text-gray-700 font-medium">{DASH_PAGE_TITLES[page]}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="relative p-2 rounded-lg text-gray-500 hover:bg-gray-50 transition-colors">
              <Bell size={18} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#F67280] rounded-full" />
            </button>
            <button onClick={() => navigate("mi-perfil")} className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold hover:opacity-90 transition-opacity" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
              {userInitials}
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {page === "dashboard" && <DashboardHome navigate={navigate} goToDetail={goToReservationDetail} goToRoom={goToRoomDetail} currentUser={displayUser} reservations={reservations} />}
          {page === "mis-reservas" && <MisReservas navigate={navigate} goToDetail={goToReservationDetail} reservations={reservations} />}
          {page === "detalle-reserva" && <DetalleReservaPage reservation={selectedReservation} navigate={navigate} />}
          {page === "mi-perfil" && <MiPerfilPage currentUser={displayUser} />}
          {page === "favoritos" && <FavoritosPage favorites={favorites} setFavorites={setFavorites} goToRoom={goToRoomDetail} navigate={navigate} />}
          {page === "configuracion" && <ConfiguracionPage />}
        </main>
      </div>
    </div>
  );
}

// ─── Dashboard: Home ──────────────────────────────────────────────────────────

function DashboardHome({ navigate, goToDetail, goToRoom, currentUser, reservations }: {
  navigate: (p: Page) => void;
  goToDetail: (r: Reservation) => void;
  goToRoom: (r: Room) => void;
  currentUser: ApiUser;
  reservations: Reservation[];
}) {
  const current = reservations.find((r) => r.status === "confirmada") || reservations[0] || null;
  const next = reservations.find((r) => r.status === "pendiente") || reservations[1] || current;
  const recommended = [ROOMS[3], ROOMS[4], ROOMS[1]];
  const loyalty = loyaltyFromReservations(reservations);

  return (
    <div className="max-w-5xl mx-auto">
      {/* Greeting */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-800">
          Hola, {currentUser.name}
        </h1>
        <p className="text-gray-500 mt-1">Bienvenido nuevamente a Premier.</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {/* Reserva actual */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Reserva Actual</span>
            {current ? <StatusBadge status={current.status} /> : <span className="text-xs text-gray-400">Sin reserva</span>}
          </div>
          {current ? (
            <>
              <p className="text-xs text-gray-400 mb-0.5">Código</p>
              <p className="font-bold text-[#355C7D] text-sm mb-3">{current.id}</p>
              <p className="text-xs text-gray-400 mb-0.5">Habitación</p>
              <p className="font-semibold text-gray-800 text-sm mb-3">{current.room.name}</p>
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Check In</p>
                  <p className="text-sm font-medium text-gray-700">{formatDate(current.checkIn)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Check Out</p>
                  <p className="text-sm font-medium text-gray-700">{formatDate(current.checkOut)}</p>
                </div>
              </div>
              <button onClick={() => goToDetail(current)} className="mt-auto w-full py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
                Ver detalle
              </button>
            </>
          ) : (
            <button onClick={() => navigate("habitaciones")} className="mt-auto w-full py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
              Reservar habitación
            </button>
          )}
        </div>

        {/* Próxima reserva */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Próxima Reserva</span>
            {next ? <StatusBadge status={next.status} /> : <span className="text-xs text-gray-400">Sin reserva</span>}
          </div>
          {next ? <div className="flex-1">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">
                <img src={next.room.image} alt={next.room.name} className="w-full h-full object-cover" />
              </div>
              <div>
                <p className="font-semibold text-gray-800 text-sm">{next.room.name}</p>
                <p className="text-xs text-gray-400">{next.nights} noches · {next.guests} huéspedes</p>
              </div>
            </div>
            <div className="bg-[#F8F9FC] rounded-xl p-3 mb-4">
              <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                <Calendar size={13} className="text-[#355C7D]" />
                <span>{formatDate(next.checkIn)}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Calendar size={13} className="text-[#355C7D]" />
                <span>{formatDate(next.checkOut)}</span>
              </div>
            </div>
          </div> : <p className="text-sm text-gray-500 flex-1">Aún no tienes una próxima estadía registrada.</p>}
          <button disabled={!next} onClick={() => next && goToDetail(next)} className="w-full py-2.5 rounded-xl text-sm font-semibold border-2 border-[#355C7D] text-[#355C7D] hover:bg-[#355C7D]/5 transition-colors disabled:opacity-50">
            Administrar Reserva
          </button>
        </div>

        {/* Puntos Premier */}
        <div className="rounded-2xl p-5 flex flex-col text-white" style={{ background: "linear-gradient(135deg, #355C7D 0%, #6C5B7B 60%, #C06C84 100%)" }}>
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-white/70 uppercase tracking-wider">Puntos Premier</span>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white/20">{loyalty.level}</span>
          </div>
          <div className="flex-1">
            <p className="text-3xl font-extrabold mb-1">{loyalty.points.toLocaleString()}</p>
            <p className="text-sm text-white/70 mb-4">puntos acumulados</p>
            <div className="mb-1 flex justify-between text-xs text-white/70">
              <span>Progreso a Platino</span>
              <span>{loyalty.points}/{loyalty.nextLevel}</span>
            </div>
            <div className="h-2 bg-white/20 rounded-full mb-4">
              <div className="h-full rounded-full bg-white" style={{ width: `${Math.min(100, (loyalty.points / loyalty.nextLevel) * 100)}%` }} />
            </div>
            <div className="space-y-1.5">
              {loyalty.benefits.map((b, i) => (
                <div key={i} className="flex items-center gap-2 text-xs text-white/80">
                  <Check size={12} className="text-white flex-shrink-0" />
                  {b}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Habitaciones recomendadas */}
      <div>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-gray-800">Habitaciones recomendadas</h2>
          <button onClick={() => navigate("habitaciones")} className="text-sm text-[#355C7D] font-medium flex items-center gap-1 hover:gap-2 transition-all">
            Ver todas <ArrowRight size={14} />
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {recommended.map((room) => (
            <div key={room.id} className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow group">
              <div className="relative h-40 bg-gray-100 overflow-hidden">
                <img src={room.image} alt={room.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute top-2.5 right-2.5 bg-white/90 backdrop-blur-sm rounded-lg px-2.5 py-1">
                  <span className="text-sm font-bold text-[#355C7D]">S/{room.price}</span>
                  <span className="text-xs text-gray-400">/noche</span>
                </div>
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-gray-800 text-sm mb-1">{room.name}</h3>
                <div className="flex items-center gap-1.5 mb-3"><StarRating rating={room.rating} size={12} /><span className="text-xs text-gray-400">{room.rating}</span></div>
                <button onClick={() => goToRoom(room)} className="w-full py-2 rounded-xl text-xs font-semibold text-[#355C7D] border border-[#355C7D]/20 hover:bg-[#355C7D]/5 transition-colors">
                  Ver habitación
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Dashboard: Mis Reservas ──────────────────────────────────────────────────

function MisReservas({ navigate, goToDetail, reservations }: { navigate: (p: Page) => void; goToDetail: (r: Reservation) => void; reservations: Reservation[] }) {
  const [activeFilter, setActiveFilter] = useState<"todas" | ReservationStatus>("todas");

  const FILTERS: { key: "todas" | ReservationStatus; label: string }[] = [
    { key: "todas", label: "Todas" },
    { key: "pendiente", label: "Pendientes" },
    { key: "confirmada", label: "Confirmadas" },
    { key: "finalizada", label: "Finalizadas" },
    { key: "cancelada", label: "Canceladas" },
  ];

  const list = reservations;
  const filtered = activeFilter === "todas" ? list : list.filter((r) => r.status === activeFilter);

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Mis Reservas</h1>
          <p className="text-sm text-gray-500 mt-0.5">{list.length} reservas en total</p>
        </div>
        <button onClick={() => navigate("habitaciones")} className="px-4 py-2 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity" style={{ background: "linear-gradient(135deg, #F67280, #C06C84)" }}>
          Nueva reserva
        </button>
      </div>

      {/* Filter tabs */}
      <div className="bg-white rounded-2xl p-1.5 shadow-sm border border-gray-100 inline-flex gap-1 mb-6 flex-wrap">
        {FILTERS.map((f) => (
          <button key={f.key} onClick={() => setActiveFilter(f.key)}
            className={cn("px-4 py-2 rounded-xl text-sm font-medium transition-all", activeFilter === f.key ? "bg-[#355C7D] text-white shadow-sm" : "text-gray-500 hover:text-gray-700")}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Reservations list */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center shadow-sm">
            <Calendar size={40} className="text-gray-200 mx-auto mb-4" />
            <p className="text-gray-500 font-medium">No hay reservas en esta categoría</p>
          </div>
        ) : (
          filtered.map((res) => (
            <div key={res.id} className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                {/* Room image */}
                <div className="w-full sm:w-20 h-32 sm:h-16 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">
                  <img src={res.room.image} alt={res.room.name} className="w-full h-full object-cover" />
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="text-xs font-mono font-semibold text-[#355C7D] bg-[#355C7D]/8 px-2 py-0.5 rounded-md">{res.id}</span>
                    <StatusBadge status={res.status} />
                  </div>
                  <p className="font-semibold text-gray-800 mb-1">{res.room.name}</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                    <span className="flex items-center gap-1"><Calendar size={11} />{formatDate(res.checkIn)} → {formatDate(res.checkOut)}</span>
                    <span className="flex items-center gap-1"><Users size={11} />{res.guests} huéspedes</span>
                    <span className="flex items-center gap-1">{res.nights} noches</span>
                  </div>
                </div>

                {/* Price */}
                <div className="text-right flex-shrink-0">
                  <p className="text-lg font-bold text-gray-800">S/{res.total}</p>
                  <p className="text-xs text-gray-400">Total pagado</p>
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-2 sm:flex-shrink-0">
                  <button onClick={() => goToDetail(res)} className="px-4 py-2 rounded-xl text-xs font-semibold text-white hover:opacity-90 transition-opacity" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
                    Ver detalle
                  </button>
                  {res.status === "finalizada" ? (
                    <button onClick={() => navigate("habitaciones")} className="px-4 py-2 rounded-xl text-xs font-semibold border border-[#355C7D]/20 text-[#355C7D] hover:bg-[#355C7D]/5 transition-colors">
                      Volver a reservar
                    </button>
                  ) : res.status !== "cancelada" ? (
                    <button className="px-4 py-2 rounded-xl text-xs font-semibold border border-red-200 text-red-500 hover:bg-red-50 transition-colors">
                      Cancelar
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ─── Dashboard: Detalle de Reserva ────────────────────────────────────────────

function DetalleReservaPage({ reservation, navigate }: { reservation: Reservation; navigate: (p: Page) => void }) {
  const [mainImg, setMainImg] = useState(0);
  const cfg = STATUS_CONFIG[reservation.status];

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-2 text-sm text-gray-400 mb-6">
        <button onClick={() => navigate("mis-reservas")} className="hover:text-[#355C7D] transition-colors">Mis Reservas</button>
        <ChevronRight size={14} />
        <span className="text-gray-700 font-mono font-semibold">{reservation.id}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left: main info */}
        <div className="lg:col-span-3 space-y-5">
          {/* Room gallery */}
          <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100">
            <div className="h-56 bg-gray-100">
              <img src={reservation.room.images[mainImg]} alt={reservation.room.name} className="w-full h-full object-cover" />
            </div>
            <div className="flex gap-2 p-3">
              {reservation.room.images.map((img, i) => (
                <button key={i} onClick={() => setMainImg(i)}
                  className={cn("flex-1 h-14 rounded-lg overflow-hidden bg-gray-100 transition-all", mainImg === i ? "ring-2 ring-[#355C7D] ring-offset-1" : "opacity-60 hover:opacity-100")}>
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Hotel info */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-800 mb-3">Información del hotel</h3>
            <div className="flex items-start gap-3 text-sm text-gray-600 mb-2">
              <MapPin size={15} className="text-[#355C7D] mt-0.5 flex-shrink-0" />
              <span>Av. Bolognesi 125, Tacna, Perú</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-gray-600 mb-2">
              <Phone size={15} className="text-[#355C7D] flex-shrink-0" />
              <span>+51 052 123 456</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-gray-600">
              <Clock size={15} className="text-[#355C7D] flex-shrink-0" />
              <span>Check-in: 3:00 PM · Check-out: 12:00 PM</span>
            </div>
          </div>

          {/* Map */}
          <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100">
            <div className="h-44 bg-gray-100">
              <iframe
                title="Mapa Hotel Premier"
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d60282.71547296289!2d-70.28207!3d-18.01345!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x915237d0b6e63bb7%3A0x35a4e62f3debc35e!2sTacna%2C%20Peru!5e0!3m2!1ses!2spe!4v1700000000000!5m2!1ses!2spe"
                width="100%" height="100%" style={{ border: 0 }} loading="lazy"
              />
            </div>
          </div>
        </div>

        {/* Right: reservation card */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-5 pb-4 border-b border-gray-100">
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Código de reserva</p>
                <p className="font-bold text-[#355C7D] font-mono">{reservation.id}</p>
              </div>
              <StatusBadge status={reservation.status} />
            </div>

            <div className="space-y-3 mb-5">
              {[
                { label: "Habitación", value: reservation.room.name },
                { label: "Fecha de ingreso", value: formatDate(reservation.checkIn) },
                { label: "Fecha de salida", value: formatDate(reservation.checkOut) },
                { label: "Cantidad de noches", value: `${reservation.nights} noches` },
                { label: "Huéspedes", value: `${reservation.guests} persona${reservation.guests > 1 ? "s" : ""}` },
                { label: "Precio por noche", value: `S/${reservation.pricePerNight}` },
                { label: "Método de pago", value: reservation.paymentMethod },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between items-start gap-2">
                  <span className="text-sm text-gray-500 flex-shrink-0">{label}</span>
                  <span className="text-sm font-medium text-gray-800 text-right">{value}</span>
                </div>
              ))}
            </div>

            <div className="bg-[#F8F9FC] rounded-xl p-3 mb-4">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-gray-700">Total pagado</span>
                <span className="text-xl font-bold text-[#355C7D]">S/{reservation.total}</span>
              </div>
              <p className="text-xs text-gray-400 mt-0.5">Incluye IGV (18%)</p>
            </div>

            <div className="space-y-2">
              <button className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold border border-[#355C7D]/20 text-[#355C7D] hover:bg-[#355C7D]/5 transition-colors">
                <Download size={15} />
                Descargar comprobante
              </button>
              {reservation.status === "finalizada" ? (
                <button className="w-full py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity" style={{ background: "linear-gradient(135deg, #F67280, #C06C84)" }}>
                  Dejar una reseña
                </button>
              ) : reservation.status !== "cancelada" ? (
                <button className="w-full py-2.5 rounded-xl text-sm font-semibold border border-red-200 text-red-500 hover:bg-red-50 transition-colors">
                  Cancelar Reserva
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Dashboard: Mi Perfil ─────────────────────────────────────────────────────

function MiPerfilPage({ currentUser }: { currentUser: ApiUser }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    nombre: currentUser.name,
    apellido: currentUser.lastName,
    dni: currentUser.dni || "",
    email: currentUser.email,
    phone: currentUser.phone || "",
    birthDate: currentUser.birthDate || "",
    nationality: currentUser.nationality || "Peruana",
    address: currentUser.address || "",
  });

  const [notifications, setNotifications] = useState({ email: true, sms: false, promos: true });
  const [showPassForm, setShowPassForm] = useState(false);

  const Field = ({ label, value, field }: { label: string; value: string; field: keyof typeof form }) => (
    <div>
      <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">{label}</label>
      {editing ? (
        <input value={form[field]} onChange={(e) => setForm((f) => ({ ...f, [field]: e.target.value }))}
          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/25 focus:border-[#355C7D]" />
      ) : (
        <p className="text-sm font-medium text-gray-800 py-2.5 px-4 bg-[#F8F9FC] rounded-xl">{value || "—"}</p>
      )}
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Profile header */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="relative">
            <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-white text-2xl font-bold" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
              {initialsFor(currentUser)}
            </div>
            {editing && (
              <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#F67280] flex items-center justify-center cursor-pointer">
                <Pencil size={13} className="text-white" />
              </div>
            )}
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-gray-800">{form.nombre} {form.apellido}</h2>
            <p className="text-sm text-gray-500 mb-2">{form.email}</p>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-100 text-amber-700">Cliente Premier</span>
            </div>
          </div>
          <button onClick={() => { setEditing(!editing); }}
            className={cn("flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all flex-shrink-0", editing ? "bg-emerald-500 text-white hover:bg-emerald-600" : "border border-[#355C7D]/20 text-[#355C7D] hover:bg-[#355C7D]/5")}>
            {editing ? <><Check size={15} />Guardar</> : <><Pencil size={15} />Editar Perfil</>}
          </button>
        </div>
      </div>

      {/* Personal info */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="font-semibold text-gray-800 mb-5">Información Personal</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Nombre" value={form.nombre} field="nombre" />
          <Field label="Apellido" value={form.apellido} field="apellido" />
          <Field label="DNI" value={form.dni} field="dni" />
          <Field label="Teléfono" value={form.phone} field="phone" />
          <Field label="Correo electrónico" value={form.email} field="email" />
          <Field label="Fecha de nacimiento" value={form.birthDate} field="birthDate" />
          <Field label="Nacionalidad" value={form.nationality} field="nationality" />
          <Field label="Dirección" value={form.address} field="address" />
        </div>
      </div>

      {/* Security */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="font-semibold text-gray-800 mb-5">Seguridad</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-4 bg-[#F8F9FC] rounded-xl">
            <div>
              <p className="font-medium text-sm text-gray-800">Contraseña</p>
              <p className="text-xs text-gray-400">Última actualización: hace 3 meses</p>
            </div>
            <button onClick={() => setShowPassForm(!showPassForm)} className="text-sm font-medium text-[#355C7D] hover:underline">
              {showPassForm ? "Cancelar" : "Cambiar"}
            </button>
          </div>
          {showPassForm && (
            <div className="p-4 border border-gray-100 rounded-xl space-y-3">
              {["Contraseña actual", "Nueva contraseña", "Confirmar nueva contraseña"].map((label) => (
                <div key={label}>
                  <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
                  <input type="password" placeholder="••••••••" className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/25 focus:border-[#355C7D]" />
                </div>
              ))}
              <button className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
                Actualizar contraseña
              </button>
            </div>
          )}
          <div className="flex items-center justify-between p-4 bg-[#F8F9FC] rounded-xl">
            <div>
              <p className="font-medium text-sm text-gray-800">Correo verificado</p>
              <p className="text-xs text-emerald-600 flex items-center gap-1"><Check size={11} />Verificado</p>
            </div>
            <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 font-semibold">Activo</span>
          </div>
          <div className="flex items-center justify-between p-4 bg-[#F8F9FC] rounded-xl">
            <div>
              <p className="font-medium text-sm text-gray-800">Cerrar sesiones activas</p>
              <p className="text-xs text-gray-400">2 dispositivos activos</p>
            </div>
            <button className="text-sm font-medium text-red-500 hover:underline">Cerrar todas</button>
          </div>
        </div>
      </div>

      {/* Preferences */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="font-semibold text-gray-800 mb-5">Preferencias</h3>
        <div className="space-y-4">
          {[
            { label: "Idioma", options: ["Español", "English", "Português"] },
            { label: "Moneda", options: ["Soles (S/)", "Dólares (USD)"] },
            { label: "Tema", options: ["Claro", "Oscuro", "Sistema"] },
          ].map(({ label, options }) => (
            <div key={label} className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-700">{label}</p>
              <select className="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/25 focus:border-[#355C7D] appearance-none bg-white pr-8">
                {options.map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
          ))}
          <div className="pt-2 border-t border-gray-100">
            <p className="text-sm font-medium text-gray-700 mb-3">Notificaciones</p>
            <div className="space-y-3">
              {[
                { key: "email" as const, label: "Notificaciones por correo" },
                { key: "sms" as const, label: "Notificaciones por SMS" },
                { key: "promos" as const, label: "Promociones y ofertas" },
              ].map(({ key, label }) => (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">{label}</span>
                  <button onClick={() => setNotifications((n) => ({ ...n, [key]: !n[key] }))}
                    className={cn("w-10 h-6 rounded-full transition-colors relative flex-shrink-0", notifications[key] ? "bg-[#355C7D]" : "bg-gray-200")}>
                    <div className={cn("absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform", notifications[key] ? "translate-x-5" : "translate-x-1")} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Dashboard: Favoritos ─────────────────────────────────────────────────────

function FavoritosPage({ favorites, setFavorites, goToRoom, navigate }: {
  favorites: Room[];
  setFavorites: (rooms: Room[]) => void;
  goToRoom: (r: Room) => void;
  navigate: (p: Page) => void;
}) {
  const removeFavorite = (id: number) => setFavorites(favorites.filter((r) => r.id !== id));

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Mis Favoritos</h1>
          <p className="text-sm text-gray-500 mt-0.5">{favorites.length} habitacion{favorites.length !== 1 ? "es" : ""} guardada{favorites.length !== 1 ? "s" : ""}</p>
        </div>
      </div>

      {favorites.length === 0 ? (
        <div className="bg-white rounded-2xl p-16 text-center shadow-sm border border-gray-100">
          <Heart size={44} className="text-gray-200 mx-auto mb-4" />
          <p className="text-gray-500 font-medium mb-2">No tienes favoritos guardados</p>
          <p className="text-gray-400 text-sm mb-6">Explora nuestras habitaciones y guarda las que más te gusten</p>
          <button onClick={() => navigate("habitaciones")} className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
            Ver habitaciones
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {favorites.map((room) => (
            <div key={room.id} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-md transition-shadow group">
              <div className="relative h-44 bg-gray-100 overflow-hidden">
                <img src={room.image} alt={room.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <button onClick={() => removeFavorite(room.id)}
                  className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center hover:bg-red-50 transition-colors group/btn">
                  <Heart size={15} fill="#F67280" stroke="#F67280" className="group-hover/btn:scale-110 transition-transform" />
                </button>
                <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-sm rounded-xl px-3 py-1.5">
                  <span className="text-sm font-bold text-[#355C7D]">S/{room.price}</span>
                  <span className="text-xs text-gray-400">/noche</span>
                </div>
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-gray-800 mb-1">{room.name}</h3>
                <div className="flex items-center gap-2 mb-3"><StarRating rating={room.rating} size={12} /><span className="text-xs text-gray-400">{room.rating} ({room.reviews})</span></div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 mb-4">
                  {room.amenities.slice(0, 3).map((key) => {
                    const info = AMENITY_INFO[key];
                    if (!info) return null;
                    const Icon = info.icon;
                    return (<div key={key} className="flex items-center gap-1 text-xs text-gray-400"><Icon size={11} className="text-[#355C7D]" /><span>{info.label}</span></div>);
                  })}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => goToRoom(room)} className="flex-1 py-2 rounded-xl text-xs font-semibold border border-[#355C7D]/20 text-[#355C7D] hover:bg-[#355C7D]/5 transition-colors">
                    Ver habitación
                  </button>
                  <button onClick={() => goToRoom(room)} className="flex-1 py-2 rounded-xl text-xs font-semibold text-white hover:opacity-90 transition-opacity" style={{ background: "linear-gradient(135deg, #F67280, #C06C84)" }}>
                    Reservar
                  </button>
                </div>
                <button onClick={() => removeFavorite(room.id)} className="w-full mt-2 py-1.5 rounded-xl text-xs text-red-400 hover:bg-red-50 transition-colors">
                  Eliminar de favoritos
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Dashboard: Configuración ─────────────────────────────────────────────────

function ConfiguracionPage() {
  const [notif, setNotif] = useState({ reservas: true, check: true, promos: false, news: false });
  const toggle = (k: keyof typeof notif) => setNotif((n) => ({ ...n, [k]: !n[k] }));

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <h1 className="text-xl font-bold text-gray-800">Configuración</h1>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="font-semibold text-gray-800 mb-4">Notificaciones</h3>
        <div className="space-y-4">
          {[
            { key: "reservas" as const, label: "Confirmaciones de reserva", desc: "Recibe un correo cuando tu reserva sea confirmada" },
            { key: "check" as const, label: "Recordatorios de check-in", desc: "Recibe un aviso 24h antes de tu llegada" },
            { key: "promos" as const, label: "Promociones exclusivas", desc: "Descuentos y ofertas especiales para miembros" },
            { key: "news" as const, label: "Novedades del hotel", desc: "Nuevos servicios y mejoras en Premier" },
          ].map(({ key, label, desc }) => (
            <div key={key} className="flex items-center justify-between gap-4 py-3 border-b border-gray-50 last:border-0">
              <div>
                <p className="text-sm font-medium text-gray-800">{label}</p>
                <p className="text-xs text-gray-400">{desc}</p>
              </div>
              <button onClick={() => toggle(key)} className={cn("w-10 h-6 rounded-full transition-colors relative flex-shrink-0", notif[key] ? "bg-[#355C7D]" : "bg-gray-200")}>
                <div className={cn("absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform", notif[key] ? "translate-x-5" : "translate-x-1")} />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="font-semibold text-gray-800 mb-4">Privacidad</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-4 bg-[#F8F9FC] rounded-xl">
            <div>
              <p className="text-sm font-medium text-gray-800">Compartir datos de análisis</p>
              <p className="text-xs text-gray-400">Ayúdanos a mejorar la experiencia</p>
            </div>
            <button className="w-10 h-6 rounded-full bg-[#355C7D] relative">
              <div className="absolute top-1 right-1 w-4 h-4 bg-white rounded-full shadow" />
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-red-100">
        <h3 className="font-semibold text-red-600 mb-4">Zona de peligro</h3>
        <p className="text-sm text-gray-500 mb-4">Estas acciones son irreversibles. Procede con cuidado.</p>
        <button className="px-5 py-2.5 rounded-xl text-sm font-semibold border border-red-200 text-red-500 hover:bg-red-50 transition-colors">
          Eliminar mi cuenta
        </button>
      </div>
    </div>
  );
}

// ─── Public Pages ─────────────────────────────────────────────────────────────

function HomePage({ setPage, setSelectedRoom, rooms, branding }: { setPage: (p: Page) => void; setSelectedRoom: (r: Room) => void; rooms: Room[]; branding: TenantBranding }) {
  const [heroIdx, setHeroIdx] = useState(0);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(1);

  useEffect(() => {
    const images = branding.imagenesHome?.length ? branding.imagenesHome : HERO_IMAGES;
    const t = setInterval(() => setHeroIdx((i) => (i + 1) % images.length), 5000);
    return () => clearInterval(t);
  }, [branding.imagenesHome]);

  const ICON_BY_KEY: Record<string, ElementType> = {
    wifi: Wifi,
    kitchen: UtensilsCrossed,
    clock: Clock,
    car: Car,
    shield: Shield,
    mappin: MapPin,
  };
  const FEATURES = (branding.ventajas?.length ? branding.ventajas : DEFAULT_BRANDING.ventajas || []).map((item) => ({
    Icon: ICON_BY_KEY[item.icono || "wifi"] || Wifi,
    title: item.titulo,
    desc: item.descripcion,
  }));
  const galleryImages = branding.galeria?.length ? branding.galeria : DEFAULT_BRANDING.galeria || [];
  const reviews = branding.testimonios?.length ? branding.testimonios : DEFAULT_BRANDING.testimonios || [];

  const heroImages = branding.imagenesHome?.length ? branding.imagenesHome : HERO_IMAGES;

  return (
    <div>
      <section className="relative h-screen min-h-[640px] flex items-center justify-center overflow-hidden">
        {heroImages.map((img, i) => (
          <div key={i} className="absolute inset-0 transition-opacity duration-1000" style={{ opacity: i === heroIdx ? 1 : 0 }}>
            <img src={img} alt={branding.nombrePublico} className="w-full h-full object-cover" />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/30 to-black/65" />
        <div className="relative z-10 text-center text-white px-4 max-w-4xl mx-auto w-full">
          <div className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-sm rounded-full px-4 py-1.5 text-xs font-medium mb-6 border border-white/20">
            <MapPin size={11} />{branding.ubicacionCorta}
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-tight mb-4 drop-shadow-lg">
            {branding.heroTitulo}
          </h1>
          <p className="text-lg sm:text-xl text-white/80 mb-8 max-w-2xl mx-auto leading-relaxed">
            {branding.heroSubtitulo}
          </p>
          <div className="flex justify-center gap-2 mb-10">
            {heroImages.map((_, i) => (
              <button key={i} onClick={() => setHeroIdx(i)} className={cn("h-1.5 rounded-full transition-all duration-300", i === heroIdx ? "w-8 bg-white" : "w-1.5 bg-white/40")} />
            ))}
          </div>
          <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-2xl max-w-3xl mx-auto">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
              {[
                { label: "Fecha de ingreso", value: checkIn, onChange: setCheckIn },
                { label: "Fecha de salida", value: checkOut, onChange: setCheckOut },
              ].map(({ label, value, onChange }) => (
                <div key={label} className="text-left">
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">{label}</label>
                  <div className="relative">
                    <Calendar size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#355C7D]" />
                    <input type="date" value={value} onChange={(e) => onChange(e.target.value)} className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#355C7D]/25 focus:border-[#355C7D]" />
                  </div>
                </div>
              ))}
              <div className="text-left">
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Huéspedes</label>
                <div className="relative">
                  <Users size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#355C7D]" />
                  <select value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#355C7D]/25 focus:border-[#355C7D] appearance-none bg-white">
                    {[1,2,3,4,5,6].map((n) => <option key={n} value={n}>{n} {n === 1 ? "huésped" : "huéspedes"}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <button onClick={() => { setPage("habitaciones"); window.scrollTo({ top: 0 }); }} className="w-full sm:w-auto sm:px-10 py-3 text-white text-sm font-semibold rounded-xl hover:opacity-90 transition-opacity flex items-center justify-center gap-2 shadow-md" style={{ background: "linear-gradient(135deg, #F67280, #C06C84)" }}>
              <Search size={15} />Buscar habitaciones
            </button>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 bg-[#F8F9FC]">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-end justify-between mb-10">
            <div>
              <p className="text-[#F67280] text-xs font-semibold uppercase tracking-widest mb-2">Alojamiento</p>
              <h2 className="text-3xl font-bold text-gray-800">Habitaciones destacadas</h2>
            </div>
            <button onClick={() => { setPage("habitaciones"); window.scrollTo({ top: 0 }); }} className="hidden sm:flex items-center gap-1.5 text-sm font-medium text-[#355C7D] hover:gap-3 transition-all">Ver todas <ArrowRight size={15} /></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {rooms.slice(0, 3).map((room) => <RoomCard key={room.id} room={room} setPage={setPage} setSelectedRoom={setSelectedRoom} />)}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-[#F67280] text-xs font-semibold uppercase tracking-widest mb-2">Nuestras ventajas</p>
            <h2 className="text-3xl font-bold text-gray-800 mb-3">¿Por qué elegir {branding.logoTexto || branding.nombrePublico}?</h2>
            <p className="text-gray-500 max-w-xl mx-auto text-sm">Más que un hotel, ofrecemos una experiencia completa diseñada para tu comodidad y satisfacción.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f, i) => {
              const Icon = f.Icon;
              return (
                <div key={i} className="bg-[#F8F9FC] rounded-2xl p-6 hover:shadow-md transition-all duration-300 group">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform" style={{ background: "linear-gradient(135deg, rgba(53,92,125,0.12), rgba(108,91,123,0.12))" }}>
                    <Icon size={22} className="text-[#355C7D]" />
                  </div>
                  <h3 className="font-semibold text-gray-800 mb-2">{f.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 bg-[#F8F9FC]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-[#F67280] text-xs font-semibold uppercase tracking-widest mb-2">Galería</p>
            <h2 className="text-3xl font-bold text-gray-800">Descubre {branding.nombrePublico}</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {galleryImages.map((img, i) => (
              <div key={i} className={cn("overflow-hidden rounded-2xl group cursor-pointer bg-gray-100", img.tall ? "row-span-2" : "")} style={{ height: img.tall ? "none" : "200px" }}>
                <img src={img.url} alt={img.alt} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 min-h-[200px]" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10">
            <p className="text-[#F67280] text-xs font-semibold uppercase tracking-widest mb-2">Ubicación</p>
            <h2 className="text-3xl font-bold text-gray-800 mb-2">{branding.ubicacionTitulo || "¿Dónde estamos?"}</h2>
            <p className="text-gray-500 text-sm">{branding.direccionPublica}{branding.ubicacionDescripcion ? ` — ${branding.ubicacionDescripcion}` : ""}</p>
          </div>
          <div className="rounded-2xl overflow-hidden shadow-lg h-80 bg-gray-100">
            <iframe title={`Ubicación ${branding.nombrePublico}`} src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d60282.71547296289!2d-70.28207!3d-18.01345!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x915237d0b6e63bb7%3A0x35a4e62f3debc35e!2sTacna%2C%20Peru!5e0!3m2!1ses!2spe!4v1700000000000!5m2!1ses!2spe" width="100%" height="100%" style={{ border: 0 }} loading="lazy" />
          </div>
        </div>
      </section>

      <section className="py-20 px-4 bg-[#F8F9FC]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-[#F67280] text-xs font-semibold uppercase tracking-widest mb-2">Testimonios</p>
            <h2 className="text-3xl font-bold text-gray-800 mb-3">Lo que dicen nuestros huéspedes</h2>
            <div className="flex items-center justify-center gap-2"><StarRating rating={4.8} /><span className="text-gray-500 text-sm">4.8 / 5 — basado en 589 reseñas</span></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.map((review, i) => (
              <div key={i} className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0" style={{ background: `linear-gradient(135deg, ${branding.colorPrimario}, ${branding.colorSecundario})` }}>{review.iniciales}</div>
                  <div><p className="font-semibold text-gray-800 text-sm">{review.nombre}</p><p className="text-xs text-gray-400">{review.ciudad}</p></div>
                </div>
                <StarRating rating={review.rating} size={13} />
                <p className="text-gray-600 text-sm leading-relaxed mt-3 mb-3">&ldquo;{review.comentario}&rdquo;</p>
                <p className="text-xs text-gray-400">{review.fecha}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function RoomsPage({ setPage, setSelectedRoom, rooms, loading }: { setPage: (p: Page) => void; setSelectedRoom: (r: Room) => void; rooms: Room[]; loading: boolean }) {
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("todos");
  const [filterCapacity, setFilterCapacity] = useState(0);
  const [filterAvailable, setFilterAvailable] = useState(false);
  const [maxPrice, setMaxPrice] = useState(500);

  const TYPES = [
    { value: "todos", label: "Todos" }, { value: "individual", label: "Individual" },
    { value: "doble", label: "Doble" }, { value: "matrimonial", label: "Matrimonial" },
    { value: "familiar", label: "Familiar" }, { value: "suite", label: "Suite" },
  ];

  const filtered = rooms.filter((r) => {
    if (search && !r.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterType !== "todos" && r.type !== filterType) return false;
    if (filterCapacity > 0 && r.capacity < filterCapacity) return false;
    if (filterAvailable && !r.available) return false;
    if (r.price > maxPrice) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-[#F8F9FC] pt-20">
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <p className="text-[#F67280] text-xs font-semibold uppercase tracking-widest mb-1">Alojamiento</p>
          <h1 className="text-3xl font-bold text-gray-800">Nuestras Habitaciones</h1>
          <p className="text-gray-500 text-sm mt-1">Encuentra el espacio perfecto para tu estadía en Tacna</p>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col lg:flex-row gap-8">
          <aside className="lg:w-60 flex-shrink-0">
            <div className="bg-white rounded-2xl p-6 shadow-sm sticky top-24">
              <h3 className="font-semibold text-gray-800 mb-5">Filtros</h3>
              <div className="mb-5">
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Buscar</label>
                <div className="relative"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input type="text" placeholder="Nombre..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-8 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/25 focus:border-[#355C7D]" /></div>
              </div>
              <div className="mb-5">
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Tipo</label>
                <div className="space-y-1">
                  {TYPES.map((t) => (<button key={t.value} onClick={() => setFilterType(t.value)} className={cn("w-full text-left px-3 py-2 rounded-xl text-sm transition-colors", filterType === t.value ? "bg-[#355C7D] text-white font-medium" : "text-gray-600 hover:bg-gray-50")}>{t.label}</button>))}
                </div>
              </div>
              <div className="mb-5">
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Precio máx: <span className="text-[#355C7D] normal-case font-bold">S/{maxPrice}</span></label>
                <input type="range" min={90} max={500} step={10} value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} className="w-full accent-[#355C7D]" />
                <div className="flex justify-between text-xs text-gray-400 mt-1"><span>S/90</span><span>S/500</span></div>
              </div>
              <div className="mb-5">
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Capacidad mínima</label>
                <select value={filterCapacity} onChange={(e) => setFilterCapacity(Number(e.target.value))} className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/25 appearance-none bg-white">
                  <option value={0}>Cualquiera</option>
                  {[1,2,3,4].map((n) => <option key={n} value={n}>{n}+ personas</option>)}
                </select>
              </div>
              <label className="flex items-center gap-3 cursor-pointer">
                <button onClick={() => setFilterAvailable(!filterAvailable)} className={cn("w-10 h-6 rounded-full transition-colors relative flex-shrink-0", filterAvailable ? "bg-[#355C7D]" : "bg-gray-200")}>
                  <div className={cn("absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform", filterAvailable ? "translate-x-5" : "translate-x-1")} />
                </button>
                <span className="text-sm text-gray-600">Solo disponibles</span>
              </label>
            </div>
          </aside>
          <div className="flex-1">
            <p className="text-sm text-gray-500 mb-5">{loading ? "Cargando habitaciones..." : `${filtered.length} habitación${filtered.length !== 1 ? "es" : ""} encontrada${filtered.length !== 1 ? "s" : ""}`}</p>
            {filtered.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-2xl">
                <Search size={40} className="text-gray-200 mx-auto mb-4" />
                <p className="text-gray-500 mb-4">No se encontraron habitaciones con estos filtros</p>
                <button onClick={() => { setSearch(""); setFilterType("todos"); setFilterCapacity(0); setFilterAvailable(false); setMaxPrice(500); }} className="text-[#355C7D] text-sm font-semibold hover:underline">Limpiar filtros</button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filtered.map((room) => <RoomCard key={room.id} room={room} setPage={setPage} setSelectedRoom={setSelectedRoom} />)}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function RoomDetailPage({ room, setPage, onReserve }: { room: Room; setPage: (p: Page) => void; onReserve: (data: BookingData) => void }) {
  const [mainImg, setMainImg] = useState(0);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(1);

  const nights = (() => {
    if (!checkIn || !checkOut) return 0;
    const diff = Math.ceil((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 86400000);
    return diff > 0 ? diff : 0;
  })();
  const subtotal = nights * room.price;
  const taxes = Math.round(subtotal * 0.18);
  const total = subtotal + taxes;

  return (
    <div className="min-h-screen bg-[#F8F9FC] pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center gap-2 text-sm text-gray-400 mb-6">
          <button onClick={() => setPage("inicio")} className="hover:text-[#355C7D] transition-colors">Inicio</button>
          <ChevronRight size={14} />
          <button onClick={() => setPage("habitaciones")} className="hover:text-[#355C7D] transition-colors">Habitaciones</button>
          <ChevronRight size={14} />
          <span className="text-gray-700">{room.name}</span>
        </div>
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-1 min-w-0">
            <div className="mb-6">
              <div className="rounded-2xl overflow-hidden h-72 sm:h-96 bg-gray-100 mb-3">
                <img src={room.images[mainImg]} alt={room.name} className="w-full h-full object-cover transition-all duration-500" />
              </div>
              <div className="flex gap-2">
                {room.images.map((img, i) => (
                  <button key={i} onClick={() => setMainImg(i)} className={cn("flex-1 rounded-xl overflow-hidden h-20 bg-gray-100 transition-all", mainImg === i ? "ring-2 ring-[#355C7D] ring-offset-2" : "opacity-60 hover:opacity-100")}>
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-2xl p-6 mb-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                <div>
                  <h1 className="text-2xl font-bold text-gray-800 mb-1">{room.name}</h1>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500">
                    <div className="flex items-center gap-1.5"><StarRating rating={room.rating} size={14} /><span className="font-semibold text-gray-700">{room.rating}</span></div>
                    <span>·</span><span>{room.reviews} reseñas</span><span>·</span>
                    <span className="flex items-center gap-1"><MapPin size={13} />Tacna, Perú</span>
                  </div>
                </div>
                <div className="text-right"><div className="text-3xl font-bold text-[#355C7D]">S/{room.price}</div><div className="text-xs text-gray-400">por noche</div></div>
              </div>
              <div className="flex flex-wrap gap-6 py-4 border-y border-gray-100">
                {[{ label: "Huéspedes", value: `${room.capacity} persona${room.capacity > 1 ? "s" : ""}` }, { label: "Tamaño", value: `${room.size} m²` }, { label: "Tipo", value: room.type.charAt(0).toUpperCase() + room.type.slice(1) }, { label: "Estado", value: room.available ? "Disponible" : "No disponible", color: room.available ? "text-emerald-600" : "text-red-500" }].map((item, i) => (
                  <div key={i}><p className={cn("text-sm font-semibold", (item as { color?: string }).color || "text-gray-700")}>{item.value}</p><p className="text-xs text-gray-400">{item.label}</p></div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-2xl p-6 mb-4 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-800 mb-3">Descripción</h2>
              <p className="text-gray-600 leading-relaxed text-sm">{room.fullDescription}</p>
            </div>
            <div className="bg-white rounded-2xl p-6 mb-4 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Servicios incluidos</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {Object.entries(AMENITY_INFO).map(([key, info]) => {
                  const included = room.amenities.includes(key);
                  const Icon = info.icon;
                  return (
                    <div key={key} className={cn("flex items-center gap-3 p-3 rounded-xl", included ? "bg-[#355C7D]/5" : "bg-gray-50 opacity-40")}>
                      <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0", included ? "bg-[#355C7D]/10" : "bg-gray-100")}>
                        <Icon size={15} className={included ? "text-[#355C7D]" : "text-gray-400"} />
                      </div>
                      <span className="text-sm text-gray-600">{info.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="bg-white rounded-2xl p-6 mb-4 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Reglas del hotel</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {["Check-in: 3:00 PM", "Check-out: 12:00 PM", "No fumar en las instalaciones", "No se admiten mascotas", "Silencio después de las 11:00 PM", "Máximo de huéspedes según habitación"].map((rule, i) => (
                  <div key={i} className="flex items-center gap-2.5 text-sm text-gray-600"><Check size={14} className="text-[#355C7D] flex-shrink-0" />{rule}</div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-2xl p-6 mb-4 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Ubicación</h2>
              <div className="rounded-xl overflow-hidden h-52 bg-gray-100">
                <iframe title="Mapa Hotel Premier" src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d60282.71547296289!2d-70.28207!3d-18.01345!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x915237d0b6e63bb7%3A0x35a4e62f3debc35e!2sTacna%2C%20Peru!5e0!3m2!1ses!2spe!4v1700000000000!5m2!1ses!2spe" width="100%" height="100%" style={{ border: 0 }} loading="lazy" />
              </div>
            </div>
            <div className="bg-white rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-semibold text-gray-800">Reseñas</h2>
                <div className="flex items-center gap-2"><StarRating rating={room.rating} /><span className="font-bold text-gray-700">{room.rating}</span><span className="text-gray-400 text-sm">({room.reviews})</span></div>
              </div>
              <div className="space-y-5">
                {REVIEWS.map((review, i) => (
                  <div key={i} className="flex gap-4 pb-5 border-b border-gray-100 last:border-0 last:pb-0">
                    <div className="w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center text-white text-sm font-bold" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>{review.initials}</div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1"><span className="font-medium text-sm text-gray-800">{review.name}</span><span className="text-xs text-gray-400">{review.date}</span></div>
                      <StarRating rating={review.rating} size={12} />
                      <p className="text-gray-600 text-sm leading-relaxed mt-1.5">&ldquo;{review.comment}&rdquo;</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="lg:w-80 flex-shrink-0">
            <div className="bg-white rounded-2xl shadow-xl p-6 sticky top-24 border border-gray-100">
              <div className="text-center pb-5 mb-5 border-b border-gray-100">
                <div className="text-3xl font-bold text-[#355C7D]">S/{room.price}</div>
                <div className="text-sm text-gray-400">por noche</div>
              </div>
              <div className="space-y-4 mb-5">
                {[{ label: "Fecha de ingreso", value: checkIn, onChange: setCheckIn }, { label: "Fecha de salida", value: checkOut, onChange: setCheckOut }].map(({ label, value, onChange }) => (
                  <div key={label}>
                    <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">{label}</label>
                    <div className="relative"><Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#355C7D]" /><input type="date" value={value} onChange={(e) => onChange(e.target.value)} className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/25 focus:border-[#355C7D]" /></div>
                  </div>
                ))}
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Huéspedes</label>
                  <div className="relative"><Users size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#355C7D]" /><select value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/25 appearance-none bg-white">{Array.from({ length: room.capacity }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} {n === 1 ? "huésped" : "huéspedes"}</option>)}</select></div>
                </div>
              </div>
              {nights > 0 && (
                <div className="bg-[#F8F9FC] rounded-xl p-4 mb-4 space-y-2">
                  <div className="flex justify-between text-sm text-gray-600"><span>S/{room.price} × {nights} noche{nights !== 1 ? "s" : ""}</span><span>S/{subtotal}</span></div>
                  <div className="flex justify-between text-sm text-gray-600"><span>IGV (18%)</span><span>S/{taxes}</span></div>
                  <div className="flex justify-between font-bold text-gray-800 pt-2 border-t border-gray-200 text-base"><span>Total</span><span>S/{total}</span></div>
                </div>
              )}
              <button
                disabled={!room.available || nights === 0}
                onClick={() => {
                  if (room.available && nights > 0) {
                    onReserve({
                      checkIn, checkOut, nights, guests,
                      pricePerNight: room.price,
                      subtotal, taxes, total,
                      services: { desayuno: false, lavanderia: false, transporte: false },
                      paymentMethod: "",
                      reservationCode: `PRE-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 900) + 100)}`,
                    });
                  }
                }}
                className={cn("w-full py-3.5 rounded-xl text-sm font-semibold transition-all mb-3", room.available && nights > 0 ? "text-white hover:opacity-90 shadow-md" : "bg-gray-100 text-gray-400 cursor-not-allowed")}
                style={room.available && nights > 0 ? { background: "linear-gradient(135deg, #F67280, #C06C84)" } : {}}
              >
                {!room.available ? "No disponible" : nights === 0 ? "Selecciona fechas" : "Confirmar Reserva"}
              </button>
              <div className="flex items-center justify-center gap-1.5 text-xs text-gray-400"><Shield size={12} /><span>Reserva segura · Sin cargos ocultos</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function LoginPage({
  setPage, onLogin, onDemoLogin, branding, tenantCode,
}: {
  setPage: (p: Page) => void;
  onLogin: (email: string, password: string) => Promise<void>;
  onDemoLogin: (role: UserRole) => Promise<void>;
  branding: TenantBranding;
  tenantCode: string;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const isPlatformLogin = new URLSearchParams(window.location.search).get("platform") === "1";

  const submit = async () => {
    setLoading(true);
    setError("");
    try {
      await onLogin(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesion");
    } finally {
      setLoading(false);
    }
  };

  const demo = async (role: UserRole) => {
    setLoading(true);
    setError("");
    try {
      await onDemoLogin(role);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesion");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-24" style={{ background: "linear-gradient(135deg, #355C7D 0%, #6C5B7B 50%, #C06C84 100%)" }}>
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 sm:p-10">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-extrabold text-2xl mx-auto mb-4" style={{ background: `linear-gradient(135deg, ${branding.colorPrimario}, ${branding.colorSecundario})` }}>{isPlatformLogin ? "S" : branding.logoLetra}</div>
          <h1 className="text-2xl font-bold text-gray-800">{isPlatformLogin ? "Acceso Superadministrador" : `Acceso a ${branding.nombrePublico}`}</h1>
          <p className="text-gray-500 text-sm mt-1">{isPlatformLogin ? "Inicia sesión en SaaS Hotel" : `Código de hotel: ${tenantCode}`}</p>
        </div>
        <div className="space-y-4">
          {!isPlatformLogin && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Código de hotel</label>
              <input value={tenantCode} disabled className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm bg-gray-50 text-gray-500" />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Correo electrónico</label>
            <div className="relative">
              <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="email" placeholder="tu@correo.com" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/25 focus:border-[#355C7D]" />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-medium text-gray-700">Contraseña</label>
              <button className="text-xs text-[#355C7D] hover:underline">¿Olvidé mi contraseña?</button>
            </div>
            <div className="relative">
              <Shield size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type={showPass ? "text" : "password"} placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full pl-10 pr-10 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/25 focus:border-[#355C7D]" />
              <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
          <button type="button" onClick={() => setRemember(!remember)} className="flex items-center gap-3 cursor-pointer w-full text-left">
            <div className={cn("w-5 h-5 rounded border-2 flex items-center justify-center transition-colors flex-shrink-0", remember ? "bg-[#355C7D] border-[#355C7D]" : "border-gray-300")}>
              {remember && <Check size={12} className="text-white" />}
            </div>
            <span className="text-sm text-gray-600">Recordarme</span>
          </button>

          {error && <div className="rounded-xl bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-600">{error}</div>}

          <button
            onClick={submit}
            disabled={loading}
            className="w-full py-3 text-white text-sm font-semibold rounded-xl hover:opacity-90 transition-opacity shadow-md"
            style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}
          >
            {loading ? "Ingresando..." : "Iniciar Sesión"}
          </button>

          <div className="relative flex items-center gap-3">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="text-xs text-gray-400">o continúa con</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          {!isPlatformLogin && (
            <button
              onClick={() => demo("cliente")}
              disabled={loading}
              className="w-full py-3 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2.5"
            >
              <Globe size={16} className="text-red-500" />
              Continuar con Google
            </button>
          )}

          <div className="relative flex items-center gap-3 pt-1">
            <div className="flex-1 h-px bg-gray-100" />
            <span className="text-xs text-gray-300">acceso demo</span>
            <div className="flex-1 h-px bg-gray-100" />
          </div>

          {isPlatformLogin ? (
            <button
              onClick={() => demo("superadmin")}
              disabled={loading}
              className="w-full py-2.5 border border-dashed border-sky-500/30 rounded-xl text-xs font-medium text-sky-700 hover:bg-sky-50 transition-colors flex items-center justify-center gap-2"
            >
              <Shield size={13} />
              Ingresar como Superadministrador (demo)
            </button>
          ) : (
            <>
              <button
                onClick={() => demo("admin")}
                disabled={loading}
                className="w-full py-2.5 border border-dashed border-[#355C7D]/30 rounded-xl text-xs font-medium text-[#355C7D] hover:bg-[#355C7D]/5 transition-colors flex items-center justify-center gap-2"
              >
                <Shield size={13} />
                Ingresar como Administrador (demo)
              </button>
              <button
                onClick={() => demo("recepcionista")}
                disabled={loading}
                className="w-full py-2.5 border border-dashed border-[#6C5B7B]/30 rounded-xl text-xs font-medium text-[#6C5B7B] hover:bg-[#6C5B7B]/5 transition-colors flex items-center justify-center gap-2"
              >
                <Users size={13} />
                Ingresar como Recepcionista (demo)
              </button>
            </>
          )}
        </div>
        {isPlatformLogin ? (
          <p className="text-center text-sm text-gray-500 mt-7">
            ¿Acceso a un hotel?{" "}
            <button onClick={() => { window.location.assign(`${window.location.pathname}?tenant=${tenantCode}`); }} className="text-[#355C7D] font-semibold hover:underline">
              Volver al acceso hotelero
            </button>
          </p>
        ) : (
          <p className="text-center text-sm text-gray-500 mt-7">
            ¿No tienes cuenta?{" "}
            <button onClick={() => setPage("registro")} className="text-[#355C7D] font-semibold hover:underline">
              Registrarse
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

function RegisterPage({ setPage, onRegister }: { setPage: (p: Page) => void; onRegister: (form: { nombre: string; apellido: string; dni: string; celular: string; email: string; password: string; confirm: string }) => Promise<void> }) {
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [form, setForm] = useState({ nombre: "", apellido: "", dni: "", celular: "", email: "", password: "", confirm: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const update = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async () => {
    if (!accepted) {
      setError("Debes aceptar los terminos y condiciones");
      return;
    }
    if (form.password !== form.confirm) {
      setError("Las contrasenas no coinciden");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await onRegister(form);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la cuenta");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-24" style={{ background: "linear-gradient(135deg, #355C7D 0%, #6C5B7B 50%, #C06C84 100%)" }}>
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg p-8 sm:p-10">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-extrabold text-2xl mx-auto mb-4" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>P</div>
          <h1 className="text-2xl font-bold text-gray-800">Crear cuenta</h1>
          <p className="text-gray-500 text-sm mt-1">Únete a la familia Premier</p>
        </div>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-sm font-medium text-gray-700 mb-1.5">Nombre</label><input type="text" placeholder="Juan" value={form.nombre} onChange={update("nombre")} className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/25 focus:border-[#355C7D]" /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1.5">Apellido</label><input type="text" placeholder="García" value={form.apellido} onChange={update("apellido")} className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/25 focus:border-[#355C7D]" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-sm font-medium text-gray-700 mb-1.5">DNI</label><input type="text" placeholder="12345678" value={form.dni} onChange={update("dni")} className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/25 focus:border-[#355C7D]" /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1.5">Celular</label><input type="tel" placeholder="+51 999 999 999" value={form.celular} onChange={update("celular")} className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/25 focus:border-[#355C7D]" /></div>
          </div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1.5">Correo electrónico</label><div className="relative"><Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" /><input type="email" placeholder="tu@correo.com" value={form.email} onChange={update("email")} className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/25 focus:border-[#355C7D]" /></div></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1.5">Contraseña</label><div className="relative"><Shield size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" /><input type={showPass ? "text" : "password"} placeholder="••••••••" value={form.password} onChange={update("password")} className="w-full pl-10 pr-10 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/25 focus:border-[#355C7D]" /><button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400">{showPass ? <EyeOff size={15} /> : <Eye size={15} />}</button></div></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1.5">Confirmar contraseña</label><div className="relative"><Shield size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" /><input type={showConfirm ? "text" : "password"} placeholder="••••••••" value={form.confirm} onChange={update("confirm")} className="w-full pl-10 pr-10 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/25 focus:border-[#355C7D]" /><button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400">{showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}</button></div></div>
          <button type="button" onClick={() => setAccepted(!accepted)} className="flex items-start gap-3 cursor-pointer w-full text-left">
            <div className={cn("w-5 h-5 rounded border-2 flex items-center justify-center mt-0.5 transition-colors flex-shrink-0", accepted ? "bg-[#355C7D] border-[#355C7D]" : "border-gray-300")}>{accepted && <Check size={12} className="text-white" />}</div>
            <span className="text-sm text-gray-600">Acepto los <span className="text-[#355C7D] font-medium">términos y condiciones</span> y la <span className="text-[#355C7D] font-medium">política de privacidad</span></span>
          </button>
          {error && <div className="rounded-xl bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-600">{error}</div>}
          <button onClick={submit} disabled={loading} className="w-full py-3 text-white text-sm font-semibold rounded-xl hover:opacity-90 transition-opacity shadow-md disabled:opacity-60" style={{ background: "linear-gradient(135deg, #F67280, #C06C84)" }}>{loading ? "Creando cuenta..." : "Registrarme"}</button>
        </div>
        <p className="text-center text-sm text-gray-500 mt-7">
          ¿Ya tienes una cuenta? <button onClick={() => setPage("login")} className="text-[#355C7D] font-semibold hover:underline">Iniciar Sesión</button>
        </p>
      </div>
    </div>
  );
}

// ─── Servicios Page ───────────────────────────────────────────────────────────

function ServiciosPage({ setPage }: { setPage: (p: Page) => void }) {
  const SERVICES = [
    { icon: Wifi, title: "WiFi Gratuito", desc: "Conexión de alta velocidad en todas las habitaciones y áreas comunes del hotel, sin límite de datos.", image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&h=400&fit=crop&auto=format", badge: "Incluido" },
    { icon: UtensilsCrossed, title: "Cocina Equipada", desc: "Suites con cocina completamente equipada: refrigeradora, microondas, vajilla y todos los utensilios.", image: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=600&h=400&fit=crop&auto=format", badge: "En suites" },
    { icon: Car, title: "Estacionamiento", desc: "Amplio estacionamiento privado y seguro disponible las 24 horas para todos nuestros huéspedes.", image: "https://images.unsplash.com/photo-1506521781263-d8422e82f27a?w=600&h=400&fit=crop&auto=format", badge: "Gratuito" },
    { icon: Clock, title: "Recepción 24 Horas", desc: "Personal capacitado disponible las 24 horas del día para atender cualquier solicitud o emergencia.", image: "https://images.unsplash.com/photo-1551632436-cbf8dd35adfa?w=600&h=400&fit=crop&auto=format", badge: "Siempre" },
    { icon: Wind, title: "Lavandería", desc: "Servicio de lavandería y planchado disponible todos los días con entrega en menos de 24 horas.", image: "https://images.unsplash.com/photo-1582735689369-4fe89db7114c?w=600&h=400&fit=crop&auto=format", badge: "Express" },
    { icon: Wind, title: "Aire Acondicionado", desc: "Control individual de temperatura en cada habitación para garantizar tu confort en cualquier época.", image: "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600&h=400&fit=crop&auto=format", badge: "Incluido" },
    { icon: Tv, title: "Smart TV", desc: "Televisores inteligentes con acceso a Netflix, YouTube y canales locales e internacionales en HD.", image: "https://images.unsplash.com/photo-1593359677879-a4bb92f4834a?w=600&h=400&fit=crop&auto=format", badge: "HD" },
    { icon: Bath, title: "Agua Caliente", desc: "Sistema de agua caliente disponible las 24 horas con presión constante para tu máximo confort.", image: "https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?w=600&h=400&fit=crop&auto=format", badge: "24h" },
  ];

  const EXTRAS = [
    { icon: Star, label: "Desayuno disponible", desc: "Buffet de desayuno peruano e internacional" },
    { icon: MapPin, label: "Traslados al aeropuerto", desc: "Servicio de transporte privado" },
    { icon: Shield, label: "Seguridad 24h", desc: "Cámaras y personal de seguridad" },
    { icon: Building2, label: "Sala de reuniones", desc: "Espacios para eventos corporativos" },
  ];

  return (
    <div className="pt-20 bg-[#F8F9FC] min-h-screen">
      {/* Hero */}
      <div className="relative bg-[#1a1a2e] py-24 px-4 overflow-hidden">
        <div className="absolute inset-0 opacity-20" style={{ background: "linear-gradient(135deg, #355C7D 0%, #6C5B7B 50%, #C06C84 100%)" }} />
        <div className="relative max-w-4xl mx-auto text-center">
          <span className="inline-block text-[#F8B195] text-sm font-semibold uppercase tracking-widest mb-4">Lo que ofrecemos</span>
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-5 leading-tight">Servicios de <span style={{ background: "linear-gradient(135deg, #F67280, #F8B195)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>primera clase</span></h1>
          <p className="text-gray-300 text-lg max-w-2xl mx-auto">Cada detalle está pensado para hacer de tu estadía una experiencia memorable en Hotel Premier Tacna.</p>
        </div>
      </div>

      {/* Service cards */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {SERVICES.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.title} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-300 group">
                <div className="relative h-40 overflow-hidden">
                  <img src={s.image} alt={s.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                  <span className="absolute top-3 right-3 text-xs font-bold px-2.5 py-1 rounded-full bg-white/90 text-[#355C7D]">{s.badge}</span>
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
                      <Icon size={16} className="text-white" />
                    </div>
                    <h3 className="font-bold text-gray-800">{s.title}</h3>
                  </div>
                  <p className="text-sm text-gray-500 leading-relaxed">{s.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Extras strip */}
        <div className="mt-14 bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
          <h2 className="text-xl font-bold text-gray-800 mb-6 text-center">Servicios adicionales</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
            {EXTRAS.map((e) => {
              const Icon = e.icon;
              return (
                <div key={e.label} className="text-center p-4 rounded-xl hover:bg-[#355C7D]/4 transition-colors">
                  <div className="w-12 h-12 rounded-2xl mx-auto mb-3 flex items-center justify-center" style={{ background: "linear-gradient(135deg, #F67280, #C06C84)" }}>
                    <Icon size={20} className="text-white" />
                  </div>
                  <p className="text-sm font-semibold text-gray-800 mb-1">{e.label}</p>
                  <p className="text-xs text-gray-400">{e.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* CTA */}
        <div className="mt-14 rounded-2xl p-10 text-center text-white overflow-hidden relative" style={{ background: "linear-gradient(135deg, #355C7D 0%, #6C5B7B 60%, #C06C84 100%)" }}>
          <h2 className="text-2xl font-bold mb-3">¿Listo para vivir la experiencia Premier?</h2>
          <p className="text-white/80 mb-6">Reserva hoy y disfruta de todos nuestros servicios sin costo adicional.</p>
          <button onClick={() => setPage("habitaciones")} className="px-8 py-3 bg-white rounded-full font-semibold text-[#355C7D] hover:shadow-lg transition-all hover:-translate-y-0.5">
            Ver habitaciones
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Nosotros Page ────────────────────────────────────────────────────────────

function NosotrosPage({ setPage }: { setPage: (p: Page) => void }) {
  const VALORES = [
    { icon: Star, title: "Excelencia", desc: "Cada detalle de tu estadía es cuidado con los más altos estándares de calidad." },
    { icon: Shield, title: "Confianza", desc: "Transparencia y honestidad en cada interacción con nuestros huéspedes." },
    { icon: Users, title: "Hospitalidad", desc: "Hacemos sentir a cada huésped como en casa, con calidez y atención personalizada." },
    { icon: Heart, title: "Compromiso", desc: "Dedicación total a superar las expectativas de cada persona que nos visita." },
  ];

  const RAZONES = [
    { num: "25+", label: "Habitaciones", sub: "diseñadas con detalle" },
    { num: "4.8★", label: "Calificación", sub: "promedio de huéspedes" },
    { num: "5k+", label: "Huéspedes", sub: "satisfechos al año" },
    { num: "24h", label: "Atención", sub: "siempre disponibles" },
  ];

  const FOTOS = [
    "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&h=500&fit=crop&auto=format",
    "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&h=500&fit=crop&auto=format",
    "https://images.unsplash.com/photo-1551632436-cbf8dd35adfa?w=800&h=500&fit=crop&auto=format",
    "https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=800&h=500&fit=crop&auto=format",
  ];

  return (
    <div className="pt-20 bg-[#F8F9FC] min-h-screen">
      {/* Hero */}
      <div className="relative h-72 sm:h-96 overflow-hidden">
        <img src="https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=1920&h=600&fit=crop&auto=format" alt="Hotel Premier" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1a1a2e]/80 to-[#355C7D]/60" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
          <span className="text-[#F8B195] text-sm font-semibold uppercase tracking-widest mb-3">Quiénes somos</span>
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4">Hotel Premier <span className="text-[#F8B195]">Tacna</span></h1>
          <p className="text-white/80 text-lg max-w-xl">Referente de hospitalidad y confort en el sur del Perú desde 2018.</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
        {/* Historia */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="text-[#F67280] text-xs font-bold uppercase tracking-widest">Nuestra historia</span>
            <h2 className="text-3xl font-bold text-gray-800 mt-2 mb-5">Nacimos con la visión de transformar la hospitalidad en Tacna</h2>
            <div className="space-y-4 text-gray-600 leading-relaxed">
              <p>Hotel Premier abrió sus puertas en el año 2018 con una visión clara: ofrecer una experiencia de alojamiento de nivel internacional en la ciudad de Tacna, el sur del Perú.</p>
              <p>Desde nuestra fundación, hemos recibido a miles de viajeros provenientes de todo el país y del mundo, consolidándonos como uno de los hoteles más valorados de la región por nuestra atención personalizada y comodidades de primer nivel.</p>
              <p>Hoy contamos con más de 25 habitaciones cuidadosamente diseñadas, personal altamente capacitado y una propuesta de valor que combina modernidad, calidez y accesibilidad.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {FOTOS.map((url, i) => (
              <div key={i} className={cn("overflow-hidden rounded-2xl shadow-sm", i === 0 ? "col-span-2 h-48" : "h-36")}>
                <img src={url} alt="" className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" />
              </div>
            ))}
          </div>
        </div>

        {/* Misión y Visión */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 rounded-bl-[60px] opacity-10" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }} />
            <span className="text-xs font-bold text-[#355C7D] uppercase tracking-widest">Misión</span>
            <h3 className="text-xl font-bold text-gray-800 mt-2 mb-4">¿Qué hacemos?</h3>
            <p className="text-gray-600 leading-relaxed">Brindar a cada huésped una experiencia de alojamiento memorable, combinando confort moderno, atención personalizada y los mejores servicios, en un ambiente que refleje la calidez y cultura del sur peruano.</p>
          </div>
          <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 rounded-bl-[60px] opacity-10" style={{ background: "linear-gradient(135deg, #F67280, #C06C84)" }} />
            <span className="text-xs font-bold text-[#F67280] uppercase tracking-widest">Visión</span>
            <h3 className="text-xl font-bold text-gray-800 mt-2 mb-4">¿A dónde vamos?</h3>
            <p className="text-gray-600 leading-relaxed">Ser el hotel de referencia en Tacna y el sur del Perú para el año 2030, reconocido por excelencia en hospitalidad, innovación en servicios y su contribución al desarrollo turístico de la región.</p>
          </div>
        </div>

        {/* Valores */}
        <div>
          <div className="text-center mb-10">
            <span className="text-[#F67280] text-xs font-bold uppercase tracking-widest">Nuestros valores</span>
            <h2 className="text-3xl font-bold text-gray-800 mt-2">Lo que nos define</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {VALORES.map((v) => {
              const Icon = v.icon;
              return (
                <div key={v.title} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 text-center hover:shadow-md transition-shadow">
                  <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
                    <Icon size={22} className="text-white" />
                  </div>
                  <h3 className="font-bold text-gray-800 mb-2">{v.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{v.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* ¿Por qué Premier? */}
        <div className="rounded-2xl overflow-hidden" style={{ background: "linear-gradient(135deg, #1a1a2e 0%, #355C7D 100%)" }}>
          <div className="px-8 py-12 text-center">
            <span className="text-[#F8B195] text-xs font-bold uppercase tracking-widest">¿Por qué elegirnos?</span>
            <h2 className="text-3xl font-bold text-white mt-2 mb-10">Lo que nos hace únicos</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 mb-10">
              {RAZONES.map((r) => (
                <div key={r.label} className="text-center">
                  <p className="text-4xl font-black text-white mb-1">{r.num}</p>
                  <p className="text-[#F8B195] font-semibold text-sm">{r.label}</p>
                  <p className="text-white/50 text-xs mt-0.5">{r.sub}</p>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
              {["Ubicación privilegiada en el centro de Tacna, a minutos de los principales atractivos.", "Habitaciones diseñadas con materiales premium y atención a cada detalle del confort.", "Personal con más de 5 años de experiencia en hotelería de alto nivel."].map((t, i) => (
                <div key={i} className="flex items-start gap-3 bg-white/10 rounded-xl p-4">
                  <Check size={16} className="text-[#F8B195] flex-shrink-0 mt-0.5" />
                  <p className="text-white/80 text-sm leading-relaxed">{t}</p>
                </div>
              ))}
            </div>
            <button onClick={() => setPage("habitaciones")} className="mt-8 px-8 py-3 bg-white rounded-full font-semibold text-[#355C7D] hover:shadow-lg transition-all hover:-translate-y-0.5">
              Reservar ahora
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Contacto Page ────────────────────────────────────────────────────────────

function ContactoPage() {
  const [form, setForm] = useState({ nombre: "", email: "", telefono: "", asunto: "", mensaje: "" });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: { preventDefault: () => void }) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await apiRequest("/contacts", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setSent(true);
      setTimeout(() => setSent(false), 4000);
      setForm({ nombre: "", email: "", telefono: "", asunto: "", mensaje: "" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo enviar el mensaje");
    } finally {
      setLoading(false);
    }
  };

  const INFO = [
    { icon: MapPin, label: "Dirección", value: "Av. Bolognesi 125, Tacna, Perú", sub: "Centro de Tacna" },
    { icon: Phone, label: "Teléfono", value: "+51 052 123 456", sub: "Llamadas directas" },
    { icon: Mail, label: "Correo", value: "info@hotelpremier.pe", sub: "Respuesta en 24h" },
    { icon: Clock, label: "Atención", value: "Todos los días", sub: "7:00 am – 11:00 pm" },
  ];

  const HORARIOS = [
    { dia: "Lunes – Viernes", hora: "7:00 am – 11:00 pm" },
    { dia: "Sábados", hora: "7:00 am – 11:00 pm" },
    { dia: "Domingos", hora: "8:00 am – 10:00 pm" },
    { dia: "Recepción 24h", hora: "Emergencias y check-in" },
  ];

  return (
    <div className="pt-20 bg-[#F8F9FC] min-h-screen">
      {/* Hero */}
      <div className="bg-[#1a1a2e] py-20 px-4 text-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-20" style={{ background: "linear-gradient(135deg, #355C7D 0%, #6C5B7B 100%)" }} />
        <div className="relative">
          <span className="text-[#F8B195] text-sm font-semibold uppercase tracking-widest">Estamos aquí para ti</span>
          <h1 className="text-4xl sm:text-5xl font-bold text-white mt-3 mb-4">Contáctanos</h1>
          <p className="text-gray-300 text-lg max-w-xl mx-auto">Nuestro equipo está listo para atender tus consultas y ayudarte a planificar la estadía perfecta.</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        {/* Info cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-12">
          {INFO.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 text-center hover:shadow-md transition-shadow">
                <div className="w-12 h-12 rounded-2xl mx-auto mb-3 flex items-center justify-center" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
                  <Icon size={18} className="text-white" />
                </div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">{item.label}</p>
                <p className="text-sm font-bold text-gray-800">{item.value}</p>
                <p className="text-xs text-gray-400 mt-0.5">{item.sub}</p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Left: map + whatsapp + horarios */}
          <div className="lg:col-span-2 space-y-5">
            {/* Map embed */}
            <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100">
              <div className="h-52 bg-gray-100 relative overflow-hidden">
                <iframe
                  title="Hotel Premier Tacna"
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3830.1!2d-70.0219!3d-18.0066!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTjCsDAwJzIzLjgiUyA3MMKwMDEnMTguOCJX!5e0!3m2!1ses!2spe!4v1620000000000!5m2!1ses!2spe"
                  width="100%" height="100%"
                  style={{ border: 0 }}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
              <div className="p-4 flex items-start gap-3">
                <MapPin size={16} className="text-[#F67280] flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-gray-800">Av. Bolognesi 125</p>
                  <p className="text-xs text-gray-400">Tacna, Tacna – Perú</p>
                </div>
              </div>
            </div>

            {/* WhatsApp */}
            <a href="https://wa.me/51952000000?text=Hola%2C%20quisiera%20información%20sobre%20Hotel%20Premier" target="_blank" rel="noreferrer"
              className="flex items-center gap-4 p-4 bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all hover:-translate-y-0.5 group cursor-pointer">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-emerald-500 flex-shrink-0">
                <Phone size={20} className="text-white" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-800">WhatsApp</p>
                <p className="text-xs text-gray-400">+51 952 000 000 — Respuesta inmediata</p>
              </div>
              <ArrowRight size={16} className="text-gray-300 ml-auto group-hover:text-emerald-500 transition-colors" />
            </a>

            {/* Horarios */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Clock size={16} className="text-[#355C7D]" />Horario de Atención</h3>
              <div className="space-y-2.5">
                {HORARIOS.map((h) => (
                  <div key={h.dia} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                    <span className="text-sm font-medium text-gray-700">{h.dia}</span>
                    <span className="text-sm text-[#355C7D] font-semibold">{h.hora}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: contact form */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-2xl p-7 shadow-sm border border-gray-100">
              <h2 className="text-xl font-bold text-gray-800 mb-1">Envíanos un mensaje</h2>
              <p className="text-sm text-gray-500 mb-6">Completa el formulario y te responderemos en menos de 24 horas.</p>

              {sent && (
                <div className="mb-5 p-4 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center gap-3">
                  <Check size={16} className="text-emerald-600 flex-shrink-0" />
                  <p className="text-sm font-medium text-emerald-700">¡Mensaje enviado! Te responderemos pronto.</p>
                </div>
              )}
              {error && (
                <div className="mb-5 p-4 bg-red-50 border border-red-100 rounded-xl text-sm font-medium text-red-600">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Nombre completo</label>
                    <input required value={form.nombre} onChange={(e) => setForm(f => ({ ...f, nombre: e.target.value }))} placeholder="Juan García" className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20 focus:border-[#355C7D]/20 transition-all" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Correo electrónico</label>
                    <input required type="email" value={form.email} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} placeholder="correo@ejemplo.com" className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20 focus:border-[#355C7D]/20 transition-all" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Teléfono</label>
                    <div className="relative"><Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input value={form.telefono} onChange={(e) => setForm(f => ({ ...f, telefono: e.target.value }))} placeholder="+51 999 999 999" className="w-full pl-9 pr-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20 focus:border-[#355C7D]/20 transition-all" /></div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Asunto</label>
                    <select value={form.asunto} onChange={(e) => setForm(f => ({ ...f, asunto: e.target.value }))} className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20 bg-white appearance-none">
                      <option value="">Seleccionar...</option>
                      <option>Consulta de reserva</option>
                      <option>Información de servicios</option>
                      <option>Grupos y eventos</option>
                      <option>Reclamos y sugerencias</option>
                      <option>Otro</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Mensaje</label>
                  <textarea required value={form.mensaje} onChange={(e) => setForm(f => ({ ...f, mensaje: e.target.value }))} rows={5} placeholder="Escribe tu mensaje aquí..." className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20 focus:border-[#355C7D]/20 transition-all resize-none" />
                </div>
                <button type="submit" disabled={loading} className="w-full py-3.5 rounded-xl font-semibold text-white hover:opacity-90 transition-all hover:-translate-y-0.5 shadow-sm disabled:opacity-60 disabled:hover:translate-y-0" style={{ background: "linear-gradient(135deg, #F67280, #C06C84)" }}>
                  {loading ? "Enviando..." : "Enviar mensaje"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ComingSoonPage({ title, subtitle, setPage }: { title: string; subtitle: string; setPage: (p: Page) => void }) {
  return (
    <div className="min-h-screen bg-[#F8F9FC] pt-20 flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6" style={{ background: "linear-gradient(135deg, #355C7D22, #6C5B7B22)" }}>
          <Building2 size={36} className="text-[#355C7D]" />
        </div>
        <h1 className="text-3xl font-bold text-gray-800 mb-3">{title}</h1>
        <p className="text-gray-500 mb-8">{subtitle}</p>
        <button onClick={() => { setPage("inicio"); window.scrollTo({ top: 0 }); }} className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-white text-sm font-semibold hover:opacity-90 transition-opacity" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
          Volver al inicio <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}

// ─── Booking Flow ─────────────────────────────────────────────────────────────

function ConfirmacionReservaPage({ room, bookingData, setBookingData, navigate }: {
  room: Room; bookingData: BookingData;
  setBookingData: (d: BookingData) => void; navigate: (p: Page) => void;
}) {
  const [services, setServices] = useState(bookingData.services);

  const svcCost = (services.desayuno ? 15 * bookingData.nights : 0) + (services.lavanderia ? 25 : 0) + (services.transporte ? 50 : 0);
  const subtotal = bookingData.pricePerNight * bookingData.nights + svcCost;
  const taxes = Math.round(subtotal * 0.18);
  const total = subtotal + taxes;

  const SVCS = [
    { key: "desayuno" as const, label: "Desayuno incluido", desc: `S/15 por noche (S/${15 * bookingData.nights} total)`, icon: UtensilsCrossed },
    { key: "lavanderia" as const, label: "Servicio de lavandería", desc: "S/25 por estancia", icon: Wind },
    { key: "transporte" as const, label: "Transporte aeropuerto", desc: "S/50 por traslado", icon: Car },
  ];

  const handleContinue = () => {
    setBookingData({ ...bookingData, services, subtotal, taxes, total });
    navigate("metodo-pago");
  };

  return (
    <div className="min-h-screen bg-[#F8F9FC] py-10 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Back */}
        <button onClick={() => navigate("detalle")} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 mb-6 transition-colors">
          <ArrowLeft size={16} /> Volver a la habitación
        </button>

        {/* Steps indicator */}
        <div className="flex items-center gap-3 mb-8">
          {["Confirmación", "Método de pago", "Comprobante"].map((step, i) => (
            <div key={step} className="flex items-center gap-2">
              <div className={cn("w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold", i === 0 ? "text-white" : "bg-gray-200 text-gray-400")} style={i === 0 ? { background: "linear-gradient(135deg, #355C7D, #6C5B7B)" } : {}}>
                {i + 1}
              </div>
              <span className={cn("text-sm font-medium", i === 0 ? "text-gray-800" : "text-gray-400")}>{step}</span>
              {i < 2 && <ChevronRight size={14} className="text-gray-300" />}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Left */}
          <div className="lg:col-span-3 space-y-5">
            {/* Room card */}
            <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100">
              <div className="flex gap-4 p-5">
                <img src={room.image} alt={room.name} className="w-24 h-20 rounded-xl object-cover flex-shrink-0" />
                <div>
                  <h2 className="font-bold text-gray-800 text-lg">{room.name}</h2>
                  <p className="text-sm text-gray-500">{room.type} · Capacidad: {room.capacity} persona{room.capacity !== 1 ? "s" : ""}</p>
                  <p className="text-sm font-semibold text-[#355C7D] mt-1">S/{room.price}/noche</p>
                </div>
              </div>
              <div className="border-t border-gray-100 px-5 py-4 grid grid-cols-2 gap-4 bg-gray-50">
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Check-in</p>
                  <p className="text-sm font-semibold text-gray-800">{bookingData.checkIn}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Check-out</p>
                  <p className="text-sm font-semibold text-gray-800">{bookingData.checkOut}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Noches</p>
                  <p className="text-sm font-semibold text-gray-800">{bookingData.nights}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Huéspedes</p>
                  <p className="text-sm font-semibold text-gray-800">{bookingData.guests}</p>
                </div>
              </div>
            </div>

            {/* Services */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <h3 className="font-semibold text-gray-800 mb-4">Servicios adicionales</h3>
              <div className="space-y-3">
                {SVCS.map(({ key, label, desc, icon: Icon }) => (
                  <button key={key} onClick={() => setServices(s => ({ ...s, [key]: !s[key] }))} className={cn("w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all text-left", services[key] ? "border-[#355C7D] bg-[#355C7D]/5" : "border-gray-100 hover:border-gray-200")}>
                    <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0", services[key] ? "bg-[#355C7D] text-white" : "bg-gray-100 text-gray-500")}>
                      <Icon size={18} />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-gray-800">{label}</p>
                      <p className="text-xs text-gray-400">{desc}</p>
                    </div>
                    <div className={cn("w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0", services[key] ? "border-[#355C7D] bg-[#355C7D]" : "border-gray-300")}>
                      {services[key] && <Check size={11} className="text-white" />}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Price summary */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 sticky top-5">
              <h3 className="font-semibold text-gray-800 mb-4">Resumen de pago</h3>
              <div className="space-y-2.5 mb-4">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>S/{room.price} × {bookingData.nights} noche{bookingData.nights !== 1 ? "s" : ""}</span>
                  <span>S/{bookingData.pricePerNight * bookingData.nights}</span>
                </div>
                {services.desayuno && <div className="flex justify-between text-sm text-gray-600"><span>Desayuno</span><span>S/{15 * bookingData.nights}</span></div>}
                {services.lavanderia && <div className="flex justify-between text-sm text-gray-600"><span>Lavandería</span><span>S/25</span></div>}
                {services.transporte && <div className="flex justify-between text-sm text-gray-600"><span>Transporte</span><span>S/50</span></div>}
                <div className="flex justify-between text-sm text-gray-600"><span>IGV (18%)</span><span>S/{taxes}</span></div>
                <div className="flex justify-between font-bold text-gray-800 text-base pt-3 border-t border-gray-100">
                  <span>Total</span><span>S/{total}</span>
                </div>
              </div>
              <button onClick={handleContinue} className="w-full py-3.5 rounded-xl text-sm font-bold text-white hover:opacity-90 transition-opacity shadow-md" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
                Continuar al pago
              </button>
              <div className="flex items-center justify-center gap-1.5 text-xs text-gray-400 mt-3">
                <Shield size={12} />Pago 100% seguro · Sin cargos ocultos
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetodoPagoPage({ room, bookingData, setBookingData, navigate, onConfirmPayment }: {
  room: Room; bookingData: BookingData;
  setBookingData: (d: BookingData) => void; navigate: (p: Page) => void;
  onConfirmPayment: (paymentMethod: string) => Promise<void>;
}) {
  const [selected, setSelected] = useState("");
  const [cardNum, setCardNum] = useState("");
  const [cardExp, setCardExp] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const METHODS = [
    { id: "visa", label: "Visa", sub: "Tarjeta de crédito / débito", icon: CreditCard, color: "#1A1F71", bg: "#EEF0F9" },
    { id: "mastercard", label: "Mastercard", sub: "Tarjeta de crédito / débito", icon: CreditCard, color: "#EB001B", bg: "#FDEAEA" },
    { id: "yape", label: "Yape", sub: "Pago con QR desde tu app", icon: Smartphone, color: "#6A0DAD", bg: "#F3EEF9" },
    { id: "plin", label: "Plin", sub: "Transferencia inmediata", icon: Smartphone, color: "#00C853", bg: "#EAF8F0" },
    { id: "transferencia", label: "Transferencia Bancaria", sub: "Banco de Crédito / BBVA / Interbank", icon: Building2, color: "#355C7D", bg: "#EEF4F9" },
    { id: "recepcion", label: "Pagar en Recepción", sub: "Paga al momento del check-in", icon: Banknote, color: "#C06C84", bg: "#FAEDF0" },
  ];

  const handlePay = async () => {
    const updated = { ...bookingData, paymentMethod: selected };
    setBookingData(updated);
    setLoading(true);
    setError("");
    try {
      await onConfirmPayment(selected);
      if (selected === "recepcion") navigate("mis-reservas");
      else navigate("pago-exitoso");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo confirmar la reserva");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FC] py-10 px-4">
      <div className="max-w-4xl mx-auto">
        <button onClick={() => navigate("confirmacion-reserva")} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 mb-6 transition-colors">
          <ArrowLeft size={16} /> Volver a confirmación
        </button>

        {/* Steps */}
        <div className="flex items-center gap-3 mb-8">
          {["Confirmación", "Método de pago", "Comprobante"].map((step, i) => (
            <div key={step} className="flex items-center gap-2">
              <div className={cn("w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold", i === 1 ? "text-white" : i === 0 ? "bg-[#355C7D]/20 text-[#355C7D]" : "bg-gray-200 text-gray-400")} style={i === 1 ? { background: "linear-gradient(135deg, #355C7D, #6C5B7B)" } : {}}>
                {i === 0 ? <Check size={12} /> : i + 1}
              </div>
              <span className={cn("text-sm font-medium", i === 1 ? "text-gray-800" : i === 0 ? "text-[#355C7D]" : "text-gray-400")}>{step}</span>
              {i < 2 && <ChevronRight size={14} className="text-gray-300" />}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 space-y-4">
            <h2 className="text-xl font-bold text-gray-800">Elige tu método de pago</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {METHODS.map(({ id, label, sub, icon: Icon, color, bg }) => (
                <button key={id} onClick={() => setSelected(id)} className={cn("flex items-center gap-3 p-4 rounded-2xl border-2 text-left transition-all", selected === id ? "border-[#355C7D] shadow-md" : "border-gray-100 bg-white hover:border-gray-200")}>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: bg }}>
                    <Icon size={18} style={{ color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800">{label}</p>
                    <p className="text-xs text-gray-400 truncate">{sub}</p>
                  </div>
                  {selected === id && <div className="w-4 h-4 rounded-full flex-shrink-0" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}><Check size={10} className="text-white m-auto mt-0.5 ml-0.5" /></div>}
                </button>
              ))}
            </div>

            {/* Method-specific details */}
            {(selected === "visa" || selected === "mastercard") && (
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 space-y-3">
                <h3 className="font-semibold text-gray-800 text-sm">Datos de la tarjeta</h3>
                <input value={cardNum} onChange={(e) => setCardNum(e.target.value)} placeholder="1234 5678 9012 3456" maxLength={19} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20" />
                <div className="grid grid-cols-2 gap-3">
                  <input value={cardExp} onChange={(e) => setCardExp(e.target.value)} placeholder="MM/AA" maxLength={5} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20" />
                  <input value={cardCvv} onChange={(e) => setCardCvv(e.target.value)} placeholder="CVV" maxLength={3} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#355C7D]/20" />
                </div>
              </div>
            )}
            {(selected === "yape" || selected === "plin") && (
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 text-center">
                <div className="w-32 h-32 bg-gray-100 rounded-2xl mx-auto mb-3 flex items-center justify-center">
                  <div className="grid grid-cols-4 gap-1">{Array.from({length:16}).map((_,i) => <div key={i} className="w-2 h-2 rounded-sm" style={{background: Math.random() > 0.5 ? "#355C7D" : "#fff"}} />)}</div>
                </div>
                <p className="text-sm font-semibold text-gray-700">Escanea el código QR</p>
                <p className="text-xs text-gray-400 mt-1">O transfiere al número: <span className="font-semibold text-gray-700">+51 952 345 678</span></p>
              </div>
            )}
            {selected === "transferencia" && (
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 space-y-2">
                <h3 className="font-semibold text-gray-800 text-sm mb-3">Datos bancarios</h3>
                {[["Banco", "BCP — Banco de Crédito del Perú"], ["Cuenta", "193-7265344-0-58"], ["CCI", "00219300726534405877"], ["Titular", "Hotel Premier S.A.C."]].map(([k, v]) => (
                  <div key={k} className="flex justify-between text-sm py-1 border-b border-gray-50 last:border-0">
                    <span className="text-gray-500">{k}</span>
                    <span className="font-semibold text-gray-800">{v}</span>
                  </div>
                ))}
              </div>
            )}
            {selected === "recepcion" && (
              <div className="bg-amber-50 rounded-2xl p-5 border border-amber-100">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-amber-100 rounded-xl flex items-center justify-center flex-shrink-0"><Banknote size={16} className="text-amber-600" /></div>
                  <div>
                    <p className="text-sm font-semibold text-amber-800">Pago en recepción</p>
                    <p className="text-xs text-amber-700 mt-1">Tu reserva quedará registrada. Deberás presentarte en recepción y abonar el monto total al momento del check-in. Puedes pagar en efectivo, tarjeta o transferencia.</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Summary */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 sticky top-5">
              <h3 className="font-semibold text-gray-800 mb-3">Tu reserva</h3>
              <div className="flex gap-3 mb-4 pb-4 border-b border-gray-100">
                <img src={room.image} alt={room.name} className="w-14 h-12 rounded-xl object-cover flex-shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-gray-800">{room.name}</p>
                  <p className="text-xs text-gray-400">{bookingData.checkIn} → {bookingData.checkOut}</p>
                  <p className="text-xs text-gray-400">{bookingData.nights} noches · {bookingData.guests} huésped{bookingData.guests !== 1 ? "es" : ""}</p>
                </div>
              </div>
              <div className="flex justify-between font-bold text-gray-800 text-base mb-4">
                <span>Total</span><span>S/{bookingData.total}</span>
              </div>
              {error && <div className="rounded-xl bg-red-50 border border-red-100 px-3 py-2 text-xs text-red-600 mb-3">{error}</div>}
              <button
                onClick={handlePay}
                disabled={!selected || loading}
                className={cn("w-full py-3.5 rounded-xl text-sm font-bold text-white transition-all shadow-md", selected ? "hover:opacity-90" : "opacity-50 cursor-not-allowed")}
                style={{ background: "linear-gradient(135deg, #F67280, #C06C84)" }}
              >
                {loading ? "Confirmando..." : selected === "recepcion" ? "Confirmar Reserva" : "Pagar ahora"}
              </button>
              <div className="flex items-center justify-center gap-1.5 text-xs text-gray-400 mt-3">
                <Shield size={12} />Transacción cifrada y segura
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PagoExitosoPage({ room, bookingData, navigate }: {
  room: Room; bookingData: BookingData; navigate: (p: Page) => void;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center py-24 px-4" style={{ background: "linear-gradient(135deg, #355C7D 0%, #6C5B7B 50%, #C06C84 100%)" }}>
      <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-10 text-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle size={40} className="text-green-500" />
        </div>
        <h1 className="text-2xl font-bold text-gray-800 mb-2">¡Pago realizado con éxito!</h1>
        <p className="text-gray-500 mb-6">Tu reserva ha sido confirmada. Recibirás un correo con los detalles.</p>
        <div className="bg-[#F8F9FC] rounded-2xl p-5 mb-6 text-left space-y-2">
          <div className="flex justify-between text-sm"><span className="text-gray-500">Código de reserva</span><span className="font-bold text-gray-800 font-mono">{bookingData.reservationCode}</span></div>
          <div className="flex justify-between text-sm"><span className="text-gray-500">Habitación</span><span className="font-semibold text-gray-700">{room.name}</span></div>
          <div className="flex justify-between text-sm"><span className="text-gray-500">Fechas</span><span className="font-semibold text-gray-700">{bookingData.checkIn} → {bookingData.checkOut}</span></div>
          <div className="flex justify-between text-sm"><span className="text-gray-500">Noches</span><span className="font-semibold text-gray-700">{bookingData.nights}</span></div>
          <div className="flex justify-between text-sm pt-2 border-t border-gray-200"><span className="text-gray-500 font-semibold">Total pagado</span><span className="font-bold text-[#355C7D] text-base">S/{bookingData.total}</span></div>
        </div>
        <div className="space-y-3">
          <button onClick={() => navigate("comprobante")} className="w-full py-3.5 rounded-xl text-sm font-bold text-white hover:opacity-90 transition-opacity" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
            <span className="flex items-center justify-center gap-2"><FileText size={15} />Ver comprobante</span>
          </button>
          <button onClick={() => navigate("mis-reservas")} className="w-full py-3.5 rounded-xl text-sm font-semibold border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors">
            Ir a Mis Reservas
          </button>
        </div>
      </div>
    </div>
  );
}

function ComprobantePage({ room, bookingData, navigate }: {
  room: Room; bookingData: BookingData; navigate: (p: Page) => void;
}) {
  return (
    <div className="min-h-screen bg-[#F8F9FC] py-10 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => navigate("pago-exitoso")} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 transition-colors">
            <ArrowLeft size={16} /> Volver
          </button>
          <button className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border border-gray-200 text-gray-600 hover:bg-gray-100 transition-colors">
            <Printer size={15} /> Imprimir
          </button>
        </div>

        {/* Receipt */}
        <div className="bg-white rounded-3xl shadow-lg border border-gray-100 overflow-hidden">
          {/* Header */}
          <div className="p-8 text-white text-center" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-extrabold text-2xl mx-auto mb-4 bg-white/20">P</div>
            <h1 className="text-xl font-bold">Hotel Premier</h1>
            <p className="text-sm text-white/70">Av. Bolognesi 543, Tacna, Perú</p>
            <div className="mt-4 inline-block bg-white/20 rounded-xl px-5 py-2">
              <p className="text-xs text-white/70 mb-0.5">Comprobante de reserva</p>
              <p className="text-lg font-bold font-mono tracking-wider">{bookingData.reservationCode}</p>
            </div>
          </div>

          {/* Body */}
          <div className="p-8 space-y-6">
            {/* Guest */}
            <div>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Datos del huésped</h3>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full flex items-center justify-center text-white font-bold" style={{ background: "linear-gradient(135deg, #6C5B7B, #C06C84)" }}>JP</div>
                <div>
                  <p className="text-sm font-semibold text-gray-800">Juan Pérez</p>
                  <p className="text-xs text-gray-400">juan@correo.com · +51 987 654 321</p>
                </div>
              </div>
            </div>

            {/* Room */}
            <div>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Habitación</h3>
              <div className="flex gap-3 items-center">
                <img src={room.image} alt={room.name} className="w-16 h-14 rounded-xl object-cover flex-shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-gray-800">{room.name}</p>
                  <p className="text-xs text-gray-400">{room.type} · Capacidad {room.capacity} personas</p>
                </div>
              </div>
            </div>

            {/* Dates & details */}
            <div>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Detalles de la estadía</h3>
              <div className="grid grid-cols-2 gap-3">
                {[
                  ["Check-in", bookingData.checkIn],
                  ["Check-out", bookingData.checkOut],
                  ["Noches", String(bookingData.nights)],
                  ["Huéspedes", String(bookingData.guests)],
                  ["Método de pago", bookingData.paymentMethod || "Tarjeta"],
                ].map(([k, v]) => (
                  <div key={k} className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-0.5">{k}</p>
                    <p className="text-sm font-semibold text-gray-800">{v}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Services */}
            {(bookingData.services.desayuno || bookingData.services.lavanderia || bookingData.services.transporte) && (
              <div>
                <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Servicios incluidos</h3>
                <div className="flex flex-wrap gap-2">
                  {bookingData.services.desayuno && <span className="text-xs bg-[#355C7D]/10 text-[#355C7D] font-semibold px-3 py-1.5 rounded-full">Desayuno</span>}
                  {bookingData.services.lavanderia && <span className="text-xs bg-[#6C5B7B]/10 text-[#6C5B7B] font-semibold px-3 py-1.5 rounded-full">Lavandería</span>}
                  {bookingData.services.transporte && <span className="text-xs bg-[#C06C84]/10 text-[#C06C84] font-semibold px-3 py-1.5 rounded-full">Transporte</span>}
                </div>
              </div>
            )}

            {/* Price breakdown */}
            <div className="border-t border-gray-100 pt-5">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Desglose de pago</h3>
              <div className="space-y-2">
                <div className="flex justify-between text-sm text-gray-600"><span>Habitación ({bookingData.nights} noches)</span><span>S/{bookingData.pricePerNight * bookingData.nights}</span></div>
                {bookingData.services.desayuno && <div className="flex justify-between text-sm text-gray-600"><span>Desayuno</span><span>S/{15 * bookingData.nights}</span></div>}
                {bookingData.services.lavanderia && <div className="flex justify-between text-sm text-gray-600"><span>Lavandería</span><span>S/25</span></div>}
                {bookingData.services.transporte && <div className="flex justify-between text-sm text-gray-600"><span>Transporte</span><span>S/50</span></div>}
                <div className="flex justify-between text-sm text-gray-600"><span>IGV (18%)</span><span>S/{bookingData.taxes}</span></div>
                <div className="flex justify-between font-bold text-gray-800 text-base pt-2 border-t border-gray-200">
                  <span>Total</span><span>S/{bookingData.total}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="bg-gray-50 border-t border-gray-100 px-8 py-5 text-center">
            <p className="text-xs text-gray-400">¡Gracias por elegir Hotel Premier! Para consultas: +51 952 345 678 · info@hotelpremier.pe</p>
          </div>
        </div>

        <div className="mt-5 flex gap-3">
          <button onClick={() => navigate("mis-reservas")} className="flex-1 py-3 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity" style={{ background: "linear-gradient(135deg, #355C7D, #6C5B7B)" }}>
            Ir a Mis Reservas
          </button>
          <button onClick={() => navigate("inicio")} className="flex-1 py-3 rounded-xl text-sm font-semibold border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors">
            Volver al inicio
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [tenantCode, setTenantCode] = useState(DEFAULT_TENANT_CODE);
  const [branding, setBranding] = useState<TenantBranding>(DEFAULT_BRANDING);
  const [page, setPage] = useState<Page>(DEFAULT_VIEW as Page);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState<UserRole>("cliente");
  const [authToken, setAuthToken] = useState(() => localStorage.getItem("premier_token") || "");
  const [currentUser, setCurrentUser] = useState<ApiUser | null>(() => {
    const saved = localStorage.getItem("premier_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [rooms, setRooms] = useState<Room[]>(ROOMS);
  const [roomsLoading, setRoomsLoading] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<Room>(ROOMS[0]);
  const [selectedReservation, setSelectedReservation] = useState<Reservation>(DEFAULT_RESERVATIONS[0]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [bookingData, setBookingData] = useState<BookingData>({
    checkIn: "", checkOut: "", nights: 0, guests: 1,
    pricePerNight: 0, subtotal: 0, taxes: 0, total: 0,
    services: { desayuno: false, lavanderia: false, transporte: false },
    paymentMethod: "", reservationCode: "",
  });
  const [sessionNotice, setSessionNotice] = useState<string>("");

  const publicPath = (path: string) => `${path}${path.includes("?") ? "&" : "?"}tenant=${encodeURIComponent(tenantCode)}`;

  const resetClientState = (nextPage: Page, notice = "") => {
    localStorage.removeItem("premier_token");
    localStorage.removeItem("premier_user");
    setIsLoggedIn(false);
    setUserRole("cliente");
    setAuthToken("");
    setCurrentUser(null);
    setReservations([]);
    setSelectedRoom(ROOMS[0]);
    setSelectedReservation(DEFAULT_RESERVATIONS[0]);
    setBookingData({
      checkIn: "", checkOut: "", nights: 0, guests: 1,
      pricePerNight: 0, subtotal: 0, taxes: 0, total: 0,
      services: { desayuno: false, lavanderia: false, transporte: false },
      paymentMethod: "", reservationCode: "",
    });
    setSessionNotice(notice);
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    setIsLoggedIn(Boolean(authToken && currentUser));
    if (currentUser) setUserRole(currentUser.role);
  }, [authToken, currentUser]);

  useEffect(() => {
    const onSessionExpired = () => {
      resetClientState("login", "Tu sesion expiro. Inicia sesion nuevamente.");
    };

    window.addEventListener("premier:session-expired", onSessionExpired);
    return () => window.removeEventListener("premier:session-expired", onSessionExpired);
  }, []);

  useEffect(() => {
    const nextTenant = new URLSearchParams(window.location.search).get("tenant") || DEFAULT_TENANT_CODE;
    setTenantCode(nextTenant);
    if (new URLSearchParams(window.location.search).get("view") === "login") {
      setPage("login");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiRequest<TenantBranding>(publicPath("/public/tenant-branding"))
      .then((data) => {
        if (!cancelled) setBranding({ ...DEFAULT_BRANDING, ...data });
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, [tenantCode]);

  useEffect(() => {
    let cancelled = false;
    const loadRooms = async () => {
      setRoomsLoading(true);
      try {
        const apiRooms = await apiRequest<ApiRoom[]>(publicPath("/rooms"));
        if (cancelled) return;
        const mapped = apiRooms.map(roomFromApi);
        setRooms(mapped);
        setSelectedRoom((current) => mapped.find((room) => room.id === current.id) || mapped[0] || current);
      } catch {
        if (!cancelled) setRooms(ROOMS);
      } finally {
        if (!cancelled) setRoomsLoading(false);
      }
    };
    loadRooms();
    return () => { cancelled = true; };
  }, [tenantCode]);

  useEffect(() => {
    let cancelled = false;
    const loadReservations = async () => {
      if (!authToken || !currentUser) {
        setReservations([]);
        return;
      }
      try {
        const apiReservations = await apiRequest<ApiReservation[]>("/my/reservations", {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (!cancelled) {
          const mapped = apiReservations.map((reservation) => reservationFromApi(reservation, rooms));
          setReservations(mapped);
          setSelectedReservation((current) => mapped.find((reservation) => reservation.id === current.id) || mapped[0] || current);
        }
      } catch {
        if (!cancelled) setReservations([]);
      }
    };
    loadReservations();
    return () => { cancelled = true; };
  }, [authToken, currentUser, rooms]);

  const navigate = (p: Page) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const saveSession = (token: string, user: ApiUser) => {
    localStorage.setItem("premier_token", token);
    localStorage.setItem("premier_user", JSON.stringify(user));
    setIsLoggedIn(true);
    setAuthToken(token);
    setCurrentUser(user);
    setUserRole(user.role);
    if (user.role === "superadmin") navigate("superadmin-dashboard");
    else if (user.role === "admin") navigate("admin-dashboard");
    else if (user.role === "recepcionista") navigate("recep-dashboard");
    else navigate("dashboard");
  };

  const handleLogin = async (email: string, password: string) => {
    const isPlatformLogin = new URLSearchParams(window.location.search).get("platform") === "1";
    const { token, user } = await apiRequest<{ token: string; user: ApiUser }>(isPlatformLogin ? "/auth/login" : publicPath("/auth/login"), {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    saveSession(token, user);
  };

  const handleDemoLogin = async (role: UserRole) => {
    const credentials: Record<UserRole, { email: string; password: string }> = {
      cliente: { email: "maria@example.com", password: "cliente123" },
      admin: { email: "admin@premier.pe", password: "admin123" },
      recepcionista: { email: "recepcion@premier.pe", password: "recep123" },
      superadmin: { email: "admin@saashotel.pe", password: "superadmin123" },
    };
    await handleLogin(credentials[role].email, credentials[role].password);
  };

  const handleRegister = async (form: { nombre: string; apellido: string; dni: string; celular: string; email: string; password: string }) => {
    await apiRequest(publicPath("/auth/register"), {
      method: "POST",
      body: JSON.stringify({
        name: form.nombre,
        lastName: form.apellido,
        dni: form.dni,
        phone: form.celular,
        email: form.email,
        password: form.password,
      }),
    });
    await handleLogin(form.email, form.password);
  };

  const handleConfirmPayment = async (paymentMethod: string) => {
    if (!authToken || !currentUser) {
      throw new Error("Inicia sesion antes de confirmar tu reserva");
    }

    const reservation = await apiRequest<ApiReservation>("/reservations", {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({
        guest: `${currentUser.name} ${currentUser.lastName}`,
        roomId: selectedRoom.id,
        room: selectedRoom.name,
        checkIn: bookingData.checkIn,
        checkOut: bookingData.checkOut,
        nights: bookingData.nights,
        guests: bookingData.guests,
        total: bookingData.total,
        status: paymentMethod === "recepcion" ? "pendiente" : "confirmada",
        services: bookingData.services,
      }),
    });

    const nextBooking = { ...bookingData, paymentMethod, reservationCode: reservation.id };
    setBookingData(nextBooking);

    await apiRequest("/payments", {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({
        reservationId: reservation.id,
        guest: `${currentUser.name} ${currentUser.lastName}`,
        amount: bookingData.total,
        method: paymentMethod,
        status: paymentMethod === "recepcion" ? "pendiente" : "completado",
        date: new Date().toISOString().slice(0, 10),
      }),
    });

    setReservations((current) => [reservationFromApi({ ...reservation, paymentMethod }, rooms), ...current]);
  };

  const handleLogout = () => {
    resetClientState("inicio", "Sesion cerrada correctamente.");
  };

  // Admin panel layout
  if (SUPERADMIN_PAGES.includes(page as Page) || page.startsWith("superadmin-inquilino-detalle:")) {
    return (
      <SuperadminRouter
        page={page}
        navigate={(p) => navigate(p as Page)}
        onLogout={handleLogout}
        authToken={authToken}
      />
    );
  }

  // Admin panel layout
  if (ADMIN_PAGES.includes(page)) {
    return (
      <AdminRouter
        page={page as Parameters<typeof AdminRouter>[0]["page"]}
        navigate={(p) => navigate(p as Page)}
        onLogout={handleLogout}
        authToken={authToken}
      />
    );
  }

  // Receptionist panel layout
  if (RECEP_PAGES.includes(page)) {
    return (
      <ReceptionistRouter
        page={page}
        navigate={(p) => navigate(p as Page)}
        onLogout={handleLogout}
        authToken={authToken}
      />
    );
  }

  // Client dashboard layout
  if (DASH_PAGES.includes(page)) {
    return (
      <DashboardLayout
        page={page}
        setPage={navigate}
        onLogout={handleLogout}
        selectedReservation={selectedReservation}
        setSelectedReservation={setSelectedReservation}
        setSelectedRoom={setSelectedRoom}
        currentUser={currentUser}
        reservations={reservations}
      />
    );
  }

  const showFooter = page !== "login" && page !== "registro";
  const dashboardTarget: Page = userRole === "superadmin"
    ? "superadmin-dashboard"
    : userRole === "admin"
      ? "admin-dashboard"
      : userRole === "recepcionista"
        ? "recep-dashboard"
        : "dashboard";

  return (
    <div className="min-h-screen bg-[#F8F9FC]">
      {sessionNotice && (
        <div className="sticky top-0 z-[60] bg-emerald-50 border-b border-emerald-100 px-4 py-3 text-sm font-medium text-emerald-700">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <span>{sessionNotice}</span>
            <button onClick={() => setSessionNotice("")} className="rounded-lg px-2 py-1 text-emerald-700/70 hover:bg-emerald-100 hover:text-emerald-800 transition-colors">
              Cerrar
            </button>
          </div>
        </div>
      )}
      <Navbar
        page={page}
        setPage={navigate}
        isLoggedIn={isLoggedIn}
        onDashboard={() => navigate(dashboardTarget)}
        branding={branding}
      />

      {page === "inicio" && <HomePage setPage={navigate} setSelectedRoom={setSelectedRoom} rooms={rooms} branding={branding} />}
      {page === "habitaciones" && <RoomsPage setPage={navigate} setSelectedRoom={setSelectedRoom} rooms={rooms} loading={roomsLoading} />}
      {page === "detalle" && <RoomDetailPage room={selectedRoom} setPage={navigate} onReserve={(data) => { setBookingData(data); navigate("confirmacion-reserva"); }} />}
      {page === "login" && <LoginPage setPage={navigate} onLogin={handleLogin} onDemoLogin={handleDemoLogin} branding={branding} tenantCode={tenantCode} />}
      {page === "registro" && <RegisterPage setPage={navigate} onRegister={handleRegister} />}
      {page === "servicios" && <ServiciosPage setPage={navigate} />}
      {page === "nosotros" && <NosotrosPage setPage={navigate} />}
      {page === "contacto" && <ContactoPage />}
      {page === "confirmacion-reserva" && <ConfirmacionReservaPage room={selectedRoom} bookingData={bookingData} setBookingData={setBookingData} navigate={navigate} />}
      {page === "metodo-pago" && <MetodoPagoPage room={selectedRoom} bookingData={bookingData} setBookingData={setBookingData} navigate={navigate} onConfirmPayment={handleConfirmPayment} />}
      {page === "pago-exitoso" && <PagoExitosoPage room={selectedRoom} bookingData={bookingData} navigate={navigate} />}
      {page === "comprobante" && <ComprobantePage room={selectedRoom} bookingData={bookingData} navigate={navigate} />}

      {showFooter && <Footer setPage={navigate} branding={branding} />}
    </div>
  );
}
