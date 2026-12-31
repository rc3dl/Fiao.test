// Ayuda de cada página: las dudas que se pueden tocar y qué parte de la pantalla responde a cada una.
// Los textos están en helpTexts.js, con el mismo id. Las dudas van de la más común a la menos común.
//
//   target     elemento que se señala: coincide con data-tour="..." en la página
//   part       qué trozo de target se señala, si está (por ejemplo, solo la primera tarjeta de una lista)
//   click      se pulsa antes de señalar (por ejemplo, una pestaña). Nunca algo que guarde ni que elija a un cliente.
//   fallback   qué señalar si target no está, en orden: { target, first }. first = qué hay que hacer antes ("pick" o "add")
//   only       "mobile" = solo en pantallas pequeñas (menos de 1024 px)
//   placement  lado preferido de la tarjeta en pantallas grandes

const NO_ACCOUNT = [
  { target: "credit-customer", first: "pick" },
  { target: "credit-empty", first: "add" },
];

export const PAGE_HELP = {
  "/dashboard": [
    { id: "dash-quick", target: "dash-quick" },
    { id: "dash-collect", target: "dash-collect", placement: "auto" },
    { id: "dash-stats", target: "dash-stats" },
    { id: "bell", target: "bell" },
    { id: "nav-menu", target: "nav-menu", part: "button:last-of-type", only: "mobile" },
  ],
  "/clients": [
    { id: "clients-new", target: "clients-new" },
    { id: "clients-open", target: "clients-table", part: "li", fallback: [{ target: "clients-main" }] },
    { id: "clients-reminder", target: "clients-collections", placement: "left", fallback: [{ target: "clients-table" }, { target: "clients-main" }] },
    { id: "clients-late", target: "clients-filters" },
  ],
  "/credit": [
    { id: "credit-fiado", target: "credit-new", click: "credit-tab-fiado", placement: "auto", fallback: NO_ACCOUNT },
    { id: "credit-pago", target: "credit-payment", click: "credit-tab-pago", placement: "auto", fallback: NO_ACCOUNT },
    { id: "credit-fix", target: "credit-fix", placement: "top", fallback: [...NO_ACCOUNT, { target: "credit-history" }] },
    { id: "credit-limit", target: "credit-card", placement: "right", fallback: NO_ACCOUNT },
    { id: "credit-reminder", target: "credit-card", placement: "right", fallback: NO_ACCOUNT },
  ],
  "/products": [
    { id: "products-sale", target: "products-content", click: "products-tab-fiado", placement: "auto" },
    { id: "products-add", target: "products-add", click: "products-tab-inventory" },
    { id: "products-edit", target: "products-grid", part: "li", click: "products-tab-inventory", fallback: [{ target: "products-content" }] },
  ],
  "/reports": [
    { id: "reports-filters", target: "reports-filters" },
    { id: "reports-export", target: "reports-export" },
    { id: "reports-cards", target: "reports-cards" },
    { id: "reports-chart", target: "reports-chart", placement: "auto" },
  ],
  "/profile": [
    { id: "profile-rules", target: "profile-rules", placement: "auto" },
    { id: "profile-info", target: "profile-info", placement: "auto" },
    { id: "profile-account", target: "profile-account", placement: "auto" },
  ],
  "/contact": [
    { id: "contact-faq", target: "contact-faq", placement: "right" },
    { id: "contact-form", target: "contact-form", placement: "left" },
  ],
};

export const helpFor = (pathname, mobile = false) => (PAGE_HELP[pathname] ?? []).filter((item) => item.only !== "mobile" || mobile);
