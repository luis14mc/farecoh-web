export type AdminNavKey =
  | "events"
  | "projects"
  | "dashboard"
  | "users"
  | "sales"
  | "reservations"
  | "tickets"
  | "batches"
  | "checkin"
  | "vendors"
  | "band-assignments"
  | "reports"
  | "printing"
  | "delivery";

export interface AdminNavItem {
  label: string;
  href: string;
  icon: string;
  key: AdminNavKey;
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { label: "Panel", href: "/admin", icon: "dashboard", key: "dashboard" },
  { label: "Eventos", href: "/admin/events", icon: "event", key: "events" },
  { label: "Proyectos", href: "/admin/projects", icon: "newspaper", key: "projects" },
  { label: "Usuarios", href: "/admin/users", icon: "admin_panel_settings", key: "users" },
  { label: "Ventas", href: "/admin/sales", icon: "payments", key: "sales" },
  { label: "Reservas", href: "/admin/reservations", icon: "reservations", key: "reservations" },
  { label: "Entrega", href: "/admin/delivery", icon: "share", key: "delivery" },
  { label: "Boletos", href: "/admin/tickets", icon: "confirmation_number", key: "tickets" },
  { label: "Lotes", href: "/admin/batches", icon: "inventory_2", key: "batches" },
  { label: "Acceso", href: "/admin/checkin", icon: "qr_code_scanner", key: "checkin" },
  { label: "Vendedores", href: "/admin/vendors", icon: "group", key: "vendors" },
  { label: "Banda", href: "/admin/band-assignments", icon: "music_note", key: "band-assignments" },
  { label: "Reportes", href: "/admin/reports", icon: "monitoring", key: "reports" },
  { label: "Impresión", href: "/admin/printing", icon: "print", key: "printing" },
];
