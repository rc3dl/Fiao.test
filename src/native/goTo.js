// Pantalla pedida desde fuera de la app: el widget, un acceso del icono o una notificación.
// Puede llegar antes de que React esté listo, así que se guarda hasta que MobileShell la recoja.
let wanted = null;
let onWanted = null;

export function goTo(path) {
  wanted = path;
  onWanted?.();
}

// Entrega el destino pendiente y los que lleguen después. Devuelve la función para dejar de escuchar.
export function listenGoTo(open) {
  onWanted = () => {
    if (!wanted) return;
    const path = wanted;
    wanted = null;
    open(path);
  };
  onWanted();
  return () => {
    onWanted = null;
  };
}
