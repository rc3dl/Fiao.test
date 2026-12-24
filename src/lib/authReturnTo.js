// Página a la que se vuelve después de entrar (?returnTo=). Lo usan Login, Register y ProtectedRoute.
// La validación vive en un solo lugar porque de ella depende que nadie redirija a otra web.

// Devuelve una ruta interna segura, o "/dashboard".
//
// No basta con comprobar el origen: "/.//evil.com" o "/\\evil.com" parecen internas, pero al asignarlas
// a location.href se convierten en "//evil.com". Por eso se exige una sola barra inicial y ninguna invertida.
export function safeReturnTo() {
  const raw = new URLSearchParams(window.location.search).get("returnTo");
  if (!raw) return "/dashboard";
  try {
    const url = new URL(raw, window.location.origin);
    if (url.origin !== window.location.origin) return "/dashboard";
    // Un enlace nunca debe poder colar una credencial en la página de destino.
    for (const p of ["access_token", "refresh_token"]) url.searchParams.delete(p);
    const path = url.pathname + url.search;
    if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return "/dashboard";
    return path;
  } catch {
    return "/dashboard";
  }
}

const withReturn = (page, returnTo) =>
  returnTo === "/dashboard" ? page : `${page}?returnTo=${encodeURIComponent(returnTo)}`;

// Enlaces entre las pantallas de acceso que conservan la página pedida.
export const loginLink = (returnTo) => withReturn("/login", returnTo);
export const registerLink = (returnTo) => withReturn("/register", returnTo);
