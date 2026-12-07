import { BarChart3, Home, LifeBuoy, Package, Settings, Users, Wallet } from "lucide-react";

// Navegación del shell web. Las rutas son las mismas de App.jsx; solo cambian etiquetas y agrupación.
// Orden de la guía: Inicio, Fiados y pagos, Clientes, Productos e inventario, Informes.
export const PRIMARY_NAV = [
  { key: "home", path: "/dashboard", icon: Home, labelKey: "nav.home" },
  { key: "credit", path: "/credit", icon: Wallet, labelKey: "nav.creditPayments" },
  { key: "clients", path: "/clients", icon: Users, labelKey: "nav.clients" },
  { key: "products", path: "/products", icon: Package, labelKey: "nav.productsInventory" },
  { key: "reports", path: "/reports", icon: BarChart3, labelKey: "nav.reports" },
];

// Ayuda y Configuración van aparte, como elementos secundarios.
export const SECONDARY_NAV = [
  { key: "help", path: "/contact", icon: LifeBuoy, labelKey: "nav.help" },
  { key: "settings", path: "/profile", icon: Settings, labelKey: "nav.settings", tour: "profile-link" },
];
