// Errores de red y de base de datos convertidos en algo que el comerciante pueda entender.
// Puro: no conoce Supabase ni el navegador, así se prueba con Node.

export const OFFLINE_MESSAGE = "Could not connect. Check your internet connection and try again.";
export const UNCONFIRMED_MESSAGE =
  "We could not confirm that it was saved. Check your connection and try again: it will not be duplicated.";
export const SERVER_MESSAGE = "The service is not responding right now. Try again in a moment.";
export const SESSION_MESSAGE = "Your session has expired. Please sign in again.";
export const FORBIDDEN_MESSAGE = "You don't have permission to do that.";
export const INVALID_MESSAGE = "Some of the information is not valid. Review it and try again.";
export const GONE_MESSAGE = "This record no longer exists. Refresh the page.";

const NETWORK_TEXT =
  /failed to fetch|networkerror|network error|network request|load failed|fetch failed|timeout|timed out|offline|connection_error/i;

// ¿El error es de conexión (sin internet, tiempo agotado...) y no una respuesta del servidor?
export function isNetworkError(error) {
  if (!error) return false;
  if (typeof error === "string") return NETWORK_TEXT.test(error);
  if (error.network === true) return true;
  return NETWORK_TEXT.test(`${error.name || ""} ${error.message || ""}`);
}

// ¿Es un fallo pasajero? Red caída, servidor saturado o en mantenimiento (408, 429, 5xx).
// Nunca significa "tu sesión no vale" ni "una regla lo impide": lo correcto es reintentar.
export function isTransientError(error, status = error?.status) {
  if (!error) return false;
  if (isNetworkError(error) || error.name === "AuthRetryableFetchError") return true;
  const code = Number(status);
  return code === 408 || code === 429 || code >= 500;
}

// ¿Falta la función en la base de datos? Solo esos dos códigos lo indican: un "schema cache" suelto es un fallo pasajero.
export const isMissingFunction = (error) => error?.code === "PGRST202" || error?.code === "42883";

export class ApiError extends Error {
  /** @param {string} message @param {{ code?: string, status?: number, network?: boolean, detail?: string }} [info] */
  constructor(message, { code, status, network = false, detail } = {}) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.network = network;
    this.detail = detail; // texto original, solo para la consola
  }
}

// Whitelist de mensajes P0001 que describen reglas de negocio y se pueden localizar sin exponer diagnósticos del servidor.

const DATABASE_RULES = [
  new RegExp("^Stock and minimum stock must be whole numbers for unit .+[.]$"),
  new RegExp("^Correct stock and minimum stock before changing to whole units[.]$"),
  new RegExp("^Stock must be a whole number for unit .+[.]$"),
  new RegExp("^Minimum stock must be a whole number for unit .+[.]$"),
  new RegExp("^Customer not found or already archived[.]$"),
  new RegExp("^The payment [(]B/[.] .+[)] is higher than the debt [(]B/[.] .+[)][.]$"),
  new RegExp("^Blocked: debt [(]B/[.] .+[)] plus this credit [(]B/[.] .+[)] is over the limit [(]B/[.] .+[)][.]$"),
  new RegExp("^Customer not found[.]$"),
  new RegExp("^Cannot archive a customer with an outstanding balance[.]$"),
  new RegExp("^An idempotency key is required to register a credit sale[.]$"),
  new RegExp("^Add at least one product[.]$"),
  new RegExp("^Quantities must be greater than 0[.]$"),
  new RegExp("^Product not found[.]$"),
  new RegExp("^Not enough stock of .+: only .+ available[.]$"),
  new RegExp("^The total must be greater than 0[.]$"),
  new RegExp("^Please wait a minute before sending another message[.]$"),
  new RegExp("^Invalid operation[.]$"),
  new RegExp("^Unknown operation type[.]$"),
  new RegExp("^The customer was changed on another device[.]$"),
  new RegExp("^The product was changed on another device[.]$"),
];

export function localizableDatabaseRuleMessage(message) {
  if (typeof message !== "string") return null;
  if (/^Stock and minimum stock must be whole numbers for unit .+[.]$/.test(message)) return "Stock and minimum stock must be whole numbers for this unit.";
  if (/^Stock must be a whole number for unit .+[.]$/.test(message)) return "Stock must be a whole number for this unit.";
  if (/^Minimum stock must be a whole number for unit .+[.]$/.test(message)) return "Minimum stock must be a whole number for this unit.";
  return DATABASE_RULES.some((pattern) => pattern.test(message)) ? message : null;
}

export function isKnownDatabaseRuleMessage(message) {
  return localizableDatabaseRuleMessage(message) !== null;
}

// Texto para la persona. Los P0001 desconocidos se convierten en un mensaje genérico; el original queda en detail.
function messageFor(error, status) {
  const code = String(error.code || "");
  if (isNetworkError(error)) return OFFLINE_MESSAGE;
  if (code === "P0001") {
    if (error.message === "Not authenticated.") return SESSION_MESSAGE;
    return localizableDatabaseRuleMessage(error.message) || SERVER_MESSAGE;
  }
  if (/^PGRST30/.test(code) || Number(status) === 401) return SESSION_MESSAGE;
  if (code === "42501" || Number(status) === 403) return FORBIDDEN_MESSAGE;
  if (/^2[23]/.test(code)) return INVALID_MESSAGE; // tipo de dato o restricción que no se cumple
  if (isTransientError(error, status)) return SERVER_MESSAGE;
  return null;
}

/** @param {any} error @param {number} [status] */
export function toApiError(error, status = error?.status) {
  if (error instanceof ApiError) return error;
  const known = messageFor(error, status);
  const network = isNetworkError(error);
  if (known !== error.message) console.error("Supabase:", error.code || status || "", error.message);
  return new ApiError(known ?? SERVER_MESSAGE, { code: error.code, status, network, detail: error.message });
}

// Devuelve los datos de una respuesta de supabase-js o lanza un error entendible.
/** @template T @param {{ data?: T, error?: any, status?: number }} response @returns {T} */
export function unwrap({ data, error, status }) {
  if (error) throw toApiError(error, status);
  return data;
}
