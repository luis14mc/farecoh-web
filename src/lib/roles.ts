/** Etiquetas de roles: módulo sin dependencias de servidor, seguro para componentes del navegador. */
import type { StaffRole } from "./rbac-policy";

export const ROLE_LABELS: Record<StaffRole, string> = {
  super_admin: "Super administrador",
  event_manager: "Gestor de eventos",
  seller: "Vendedor",
  checkin_operator: "Operador de acceso",
};
