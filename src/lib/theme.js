// Tema guardado. main.jsx lo aplica antes del primer dibujo: así el modo oscuro no arranca con un destello claro.
const KEY = "fiao-theme";

export function initialTheme() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    /* sin almacenamiento se usa el del sistema */
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyTheme(theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* el tema elegido dura hasta cerrar la página */
  }
}
