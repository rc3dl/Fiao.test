// Reglas de una contraseña nueva (registro y recuperación). Devuelve "" si está bien o una clave de traducción.
export const MIN_PASSWORD = 8;
export const PASSWORD_HINT = "At least 8 characters.";

export function checkNewPassword(password, confirmation) {
  if (password.length < MIN_PASSWORD) return "The password must have at least 8 characters.";
  if (password !== confirmation) return "Passwords do not match";
  return "";
}
