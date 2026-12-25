// Enlaces internos de la app Android: los usan el widget y los accesos del icono (com.fiao.panama://app/<destino>).
// Es una lista cerrada: el enlace solo elige una pantalla, no lleva importes ni clientes y nunca registra nada.
const DESTINATIONS = new Map([
  ["panel", "/dashboard"],
  ["fiado", "/credit?new=fiado"],
  ["pago", "/credit?new=pago"],
  ["clientes", "/clients"],
  ["productos", "/products"],
]);

// "com.fiao.panama://app/pago" -> "/credit?new=pago". null si no es uno de los nuestros.
export function parseAppLink(raw) {
  const match = /^com\.fiao\.panama:\/\/app\/([a-z]+)$/.exec(String(raw ?? ""));
  return (match && DESTINATIONS.get(match[1])) ?? null;
}
