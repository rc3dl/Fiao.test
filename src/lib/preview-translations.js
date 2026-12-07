// Extensiones del diccionario para el shell y la presentación previa.
// Se mantienen separadas para no duplicar el diccionario funcional extenso de la app.
import { translations } from "@/lib/translations";

Object.assign(translations.es.nav, {
  creditPayments: "Fiados y pagos",
  productsInventory: "Productos e inventario",
  help: "Ayuda",
  settings: "Configuración",
  mainNav: "Navegación principal",
  secondaryNav: "Ayuda y configuración",
  skipToContent: "Saltar al contenido",
  collapseMenu: "Contraer menú",
  expandMenu: "Expandir menú",
});
Object.assign(translations.en.nav, {
  creditPayments: "Credit and payments",
  productsInventory: "Products and inventory",
  help: "Help",
  settings: "Settings",
  mainNav: "Main navigation",
  secondaryNav: "Help and settings",
  skipToContent: "Skip to content",
  collapseMenu: "Collapse menu",
  expandMenu: "Expand menu",
});
Object.assign(translations.es.copy, {
  "PRICE": "PRECIO",
  "STOCK": "EXISTENCIAS",
  "purchase": "compra",
  "product is": "producto está",
  "products are": "productos están",
});
Object.assign(translations.en.copy, {
  "PRICE": "PRICE",
  "STOCK": "STOCK",
  "purchase": "purchase",
});
