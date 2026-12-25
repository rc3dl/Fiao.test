// Lo que alguien escribe en la libreta de la portada, para no pedírselo otra vez al configurar su tienda.
// Vive solo en esta pestaña (sessionStorage) y se borra al guardar la tienda: no se envía a ningún sitio antes.
const KEY = "fiao:store-draft";

/** @returns {{ store_name?: string, province?: string }} */
export function readStoreDraft() {
  try {
    const { store_name, province } = JSON.parse(sessionStorage.getItem(KEY)) ?? {};
    return { ...(store_name && { store_name: String(store_name) }), ...(province && { province: String(province) }) };
  } catch {
    return {};
  }
}

export function saveStoreDraft({ store_name, province }) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ store_name: store_name.trim(), province }));
  } catch {
    /* sin almacenamiento, se escribe otra vez al configurar */
  }
}

export function clearStoreDraft() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* nada que borrar */
  }
}
