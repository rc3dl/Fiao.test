import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { isKnownDatabaseRuleMessage, localizableDatabaseRuleMessage, toApiError, SERVER_MESSAGE, SESSION_MESSAGE } from "../src/lib/apiError.js";

test("todos los errores P0001 de las migraciones están en la lista blanca", () => {
  const known = [
    "Stock and minimum stock must be whole numbers for unit unit.",
    "Correct stock and minimum stock before changing to whole units.",
    "Stock must be a whole number for unit kg.",
    "Minimum stock must be a whole number for unit box.",
    "Customer not found or already archived.",
    "The payment (B/. 15.00) is higher than the debt (B/. 10.00).",
    "Blocked: debt (B/. 40.00) plus this credit (B/. 20.00) is over the limit (B/. 50.00).",
    "Customer not found.",
    "Cannot archive a customer with an outstanding balance.",
    "An idempotency key is required to register a credit sale.",
    "Add at least one product.",
    "Quantities must be greater than 0.",
    "Product not found.",
    "Not enough stock of Rice: only 2 available.",
    "The total must be greater than 0.",
    "Please wait a minute before sending another message.",
    "Invalid operation.",
    "Unknown operation type.",
    "The customer was changed on another device.",
    "The product was changed on another device."
  ];
  for (const message of known) {
    assert.equal(isKnownDatabaseRuleMessage(message), true, message);
    const expected = message.startsWith("Stock and minimum stock must be whole numbers")
      ? "Stock and minimum stock must be whole numbers for this unit."
      : message.startsWith("Stock must be a whole number")
        ? "Stock must be a whole number for this unit."
        : message.startsWith("Minimum stock must be a whole number")
          ? "Minimum stock must be a whole number for this unit."
          : message;
    assert.equal(toApiError({ code: "P0001", message }).message, expected);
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

test("los errores SQL de unidades no exponen el código interno de unidad", () => {
  assert.equal(
    localizableDatabaseRuleMessage("Stock must be a whole number for unit box."),
    "Stock must be a whole number for this unit."
  );
  assert.equal(
    localizableDatabaseRuleMessage("Minimum stock must be a whole number for unit kg."),
    "Minimum stock must be a whole number for this unit."
  );
  assert.equal(localizableDatabaseRuleMessage("unrecognized SQL detail"), null);
});


test("el acceso nativo con Google normaliza los errores antes de mostrarlos", async () => {
  const source = await readFile(new URL("../src/api/authClient.js", import.meta.url), "utf8");
  assert.match(source, /\/Google did not return an ID token\/i, "Google did not return an ID token\. Please try again\."/);
  assert.match(
    source,
    /if \(IS_NATIVE && provider === "google"\) \{[\s\S]*?try \{\s*await loginWithGoogleNative\(returnTo\);\s*\} catch \(error\) \{\s*fail\(error\);\s*\}/
  );
  assert.match(
    source,
    /try \{\s*const \{ Browser \} = await import\("@capacitor\/browser"\);[\s\S]*?await Browser\.open\(\{ url \}\);\s*\} catch \(error\) \{\s*fail\(error\);\s*\}/
  );
});
