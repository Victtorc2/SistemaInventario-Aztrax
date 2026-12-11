/**
 * Configuración central de navegación.
 *
 * Única fuente de verdad para el menú del Sidebar y para el Breadcrumb.
 * Si se añade un módulo nuevo, basta con registrarlo aquí, en su grupo.
 */

import {
  LayoutDashboard,
  Tags,
  Package,
  Truck,
  ShoppingCart,
  AlertTriangle,
  History,
  TrendingUp,
  Users,
  LineChart,
  Wallet,
  Receipt,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  /** Ruta absoluta del módulo. */
  to: string;
  /** Etiqueta visible en el menú y el breadcrumb. */
  label: string;
  /** Icono de lucide-react. */
  icon: LucideIcon;
}

export interface NavGroup {
  /** Título del grupo. Sin título, los módulos van sueltos arriba. */
  label?: string;
  items: NavItem[];
}

/** Módulos agrupados por tarea, de lo más usado a lo más ocasional. */
export const NAV_GROUPS: NavGroup[] = [
  {
    items: [{ to: "/inicio", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Ventas y clientes",
    items: [
      { to: "/ventas", label: "Ventas", icon: ShoppingCart },
      { to: "/historial", label: "Historial", icon: History },
      { to: "/clientes", label: "Clientes", icon: Users },
    ],
  },
  {
    label: "Inventario",
    items: [
      { to: "/productos", label: "Productos", icon: Package },
      { to: "/categorias", label: "Categorías", icon: Tags },
      { to: "/productos-por-pedir", label: "Productos por pedir", icon: AlertTriangle },
      { to: "/proveedores", label: "Proveedores", icon: Truck },
    ],
  },
  {
    label: "Dinero",
    items: [
      { to: "/caja", label: "Caja diaria", icon: Wallet },
      { to: "/gastos", label: "Gastos y saldo", icon: Receipt },
    ],
  },
  {
    label: "Reportes",
    items: [
      { to: "/ventas-por-producto", label: "Más vendidos", icon: TrendingUp },
      { to: "/rentabilidad", label: "Rentabilidad", icon: LineChart },
    ],
  },
];

/** Mapa ruta -> etiqueta, usado por el breadcrumb. */
export const ROUTE_LABELS: Record<string, string> = Object.fromEntries(
  NAV_GROUPS.flatMap((grupo) => grupo.items).map((item) => [item.to, item.label]),
);
