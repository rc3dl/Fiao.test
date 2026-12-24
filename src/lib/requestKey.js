// Clave de idempotencia de un formulario: la misma mientras el contenido no cambie.
// Si el envío falla y se repite igual, el servidor reconoce la clave y no lo guarda dos veces.
// Al confirmarse, se llama a clear() y el siguiente envío (aunque sea idéntico) es uno nuevo.
export function createRequestKey(makeId = () => crypto.randomUUID()) {
  let ids = new Map();
  return {
    for(content) {
      const signature = JSON.stringify(content);
      if (!ids.has(signature)) ids.set(signature, makeId());
      return ids.get(signature);
    },
    clear() {
      ids = new Map();
    },
  };
}
