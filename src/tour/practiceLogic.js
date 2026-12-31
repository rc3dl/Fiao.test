// La práctica del tutorial, sin pantalla (así se puede probar aparte).
// Todo es inventado y vive en la memoria de la ventana: aquí no se importa nada que lea o guarde datos.

export const PRACTICE_STEPS = ["fiado", "pago", "cobrar", "listo"];
export const ITEMS = [
  { id: "bread", cents: 125 },
  { id: "milk", cents: 225 },
  { id: "rice", cents: 150 },
];
export const PARTIAL_CENTS = 100; // menos que el artículo más barato: siempre queda algo por pagar

export const START = { step: "fiado", picked: /** @type {string[]} */ ([]), fiado: 0, paid: 0, missed: "" };

export const totalOf = (picked) => ITEMS.reduce((sum, item) => sum + (picked.includes(item.id) ? item.cents : 0), 0);
export const debtOf = (state) => state.fiado - state.paid;

// Igual que en la app: lo vencido va primero.
export function debtorsOf(state) {
  const mine = debtOf(state);
  return [
    { id: "late", cents: 800, late: true },
    { id: "tomorrow", cents: 500, late: false },
    ...(mine > 0 ? [{ id: "customer", cents: mine, late: false }] : []),
  ];
}

/**
 * @param {typeof START} state
 * @param {{ type: string, id?: string, full?: boolean }} action
 * @returns {typeof START}
 */
export function practiceReducer(state, action) {
  switch (action.type) {
    case "toggle":
      if (state.step !== "fiado") return state;
      return { ...state, picked: state.picked.includes(action.id) ? state.picked.filter((id) => id !== action.id) : [...state.picked, action.id] };
    case "fiado": {
      const total = totalOf(state.picked);
      return state.step === "fiado" && total > 0 ? { ...state, step: "pago", fiado: total } : state;
    }
    case "pago":
      return state.step === "pago" ? { ...state, step: "cobrar", paid: action.full ? state.fiado : PARTIAL_CENTS } : state;
    case "cobrar": {
      if (state.step !== "cobrar") return state;
      const chosen = debtorsOf(state).find((d) => d.id === action.id);
      if (!chosen) return state;
      return chosen.late ? { ...state, step: "listo", missed: "" } : { ...state, missed: chosen.id };
    }
    default:
      return state;
  }
}
