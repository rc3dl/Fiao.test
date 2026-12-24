// Campos de un formulario que son distintos de lo guardado.
// "" , null y undefined cuentan como "vacío"; 12.5 y "12.50" son el mismo número.
export function changedFields(before, values) {
  const same = (a, b) => {
    const emptyA = a === null || a === undefined || a === "";
    const emptyB = b === null || b === undefined || b === "";
    if (emptyA || emptyB) return emptyA && emptyB;
    if (typeof a === "number" || typeof b === "number") return Number(a) === Number(b);
    return a === b;
  };
  return Object.fromEntries(Object.entries(values).filter(([key, value]) => !same(before[key], value)));
}
