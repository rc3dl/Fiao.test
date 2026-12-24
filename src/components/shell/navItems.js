import { BarChart3, Home, LifeBuoy, NotebookPen, Package, Users } from "lucide-react";

// Pantallas del menú, en el orden en que se usan. main: salen también en la barra inferior del celular.
export const NAV_ITEMS = [
  { path: "/dashboard", label: "nav.home", icon: Home, main: true },
  { path: "/credit", label: "nav.credit", icon: NotebookPen, main: true },
  { path: "/clients", label: "nav.clients", icon: Users, main: true },
  { path: "/products", label: "nav.products", icon: Package, main: true },
  { path: "/reports", label: "nav.reports", icon: BarChart3 },
  { path: "/contact", label: "nav.contact", icon: LifeBuoy },
];
