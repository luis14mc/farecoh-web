import {
  BarChart3,
  CalendarDays,
  Bookmark,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Music2,
  Newspaper,
  Package,
  Printer,
  ScanLine,
  Send,
  Shield,
  Ticket,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { AdminNavKey } from "@/lib/admin-nav";

export const ADMIN_NAV_ICONS: Record<AdminNavKey, LucideIcon> = {
  dashboard: LayoutDashboard,
  events: CalendarDays,
  projects: Newspaper,
  users: Shield,
  sales: CreditCard,
  reservations: Bookmark,
  tickets: Ticket,
  delivery: Send,
  batches: Package,
  checkin: ScanLine,
  vendors: Users,
  "band-assignments": Music2,
  reports: BarChart3,
  printing: Printer,
};

export { Menu, LogOut };
