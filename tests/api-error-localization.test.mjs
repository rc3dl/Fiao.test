import test from "node:test";
import assert from "node:assert/strict";
import { isKnownDatabaseRuleMessage, toApiError, SERVER_MESSAGE, SESSION_MESSAGE } from "../src/lib/apiError.js";

test("los errores P0001 conocidos se conservan como claves localizables", () => {
  const known = [
    "Stock and minimum stock must be whole numbers for unit unit.",
    "Stock must be a whole number for unit kg.",
    "Minimum stock must be a whole number for unit box.",
    "The payment (B/. 15.00) is higher than the debt (B/. 10.00).",
    "Blocked: debt (B/. 40.00) plus this credit (B/. 20.00) is over the limit (B/. 50.00).",
    "Not enough stock of Rice: only 2 available.",
    "The customer was changed on another device.",
    "The product was changed on another device."
  ];
  for (const message of known) {
    assert.equal(isKnownDatabaseRuleMessage(message), true, message);
    assert.equal(toApiError({ code: "P0001", message }).message, message);
  }
});

test("los P0001 desconocidos no exponen texto del servidor", () => {
  const apiError = toApiError({ code: "P0001", message: "internal SQL debug detail" });
  assert.equal(apiError.message, SERVER_MESSAGE);
  assert.equal(apiError.detail, "internal SQL debug detail");
});

test("no autenticado usa el mensaje de sesión y no el diagnóstico SQL", () => {
  const apiError = toApiError({ code: "P0001", message: "Not authenticated." });
  assert.equal(apiError.message, SESSION_MESSAGE);
});
