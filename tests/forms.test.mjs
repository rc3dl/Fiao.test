// Piezas pequeñas que comparten los formularios: importes escritos a mano, cambios, contraseñas, enlaces y claves de envío.
import test from "node:test";
import assert from "node:assert/strict";
import { allocatePayments, amountProblem, checkFiado, MAX_AMOUNT, parseAmount } from "../src/lib/credit.js";
import { cartLines, cartProblem, cartTotal, lineCents, stockLabel, validateProduct } from "../src/lib/products.js";
import { changedFields } from "../src/lib/changedFields.js";
import { checkNewPassword } from "../src/lib/password.js";
import { isPasswordLink, parseAuthLink } from "../src/lib/authLink.js";
import { createRequestKey } from "../src/lib/requestKey.js";

test("importes: con separador de miles completo se entienden; si es ambiguo se pregunta", () => {
  for (const [text, value] of [["1,450.50", 1450.5], ["1.450,50", 1450.5], ["B/. 12,5", 12.5], [" 7 ", 7], [",50", 0.5], ["12,345,678.90", 12345678.9], ["1 450.00", 1450]]) {
    assert.equal(parseAmount(text), value, text);
    assert.equal(amountProblem(text), "");
  }
  for (const text of ["1,450", "1.450", "1,45,000.00", "12.345", "7 5", "1 450", "-3", "1e3", "doce"]) {
    assert.ok(Number.isNaN(parseAmount(text)), text);
    assert.match(amountProblem(text), /thousands separator/);
  }
  assert.match(amountProblem("  "), /greater than 0/);
});

test("los pagos cubren primero los fiados más antiguos, al céntimo", () => {
  const entries = [
    { id: "b", kind: "fiado", amount: "0.20", created_at: "2026-01-02T00:00:00Z" },
    { id: "a", kind: "fiado", amount: "0.10", created_at: "2026-01-01T00:00:00Z" },
    { id: "c", kind: "fiado", amount: "0.20", created_at: "2026-01-02T00:00:00Z" },
    { id: "p", kind: "pago", amount: "0.25", created_at: "2026-01-03T00:00:00Z" },
  ];
  assert.deepEqual(allocatePayments(entries).map((x) => [x.entry.id, x.remaining]), [["a", 0], ["b", 5], ["c", 20]]);
});

test("venta: cada línea se redondea como en Postgres y el total suma líneas ya redondeadas", () => {
  assert.equal(lineCents(0.15, 4.1), 62); // con decimales de JavaScript daría 61
  assert.equal(lineCents(1.005, 1), 100);
  const products = [{ id: "a", price: 0.15 }, { id: "b", price: 0.15 }];
  assert.equal(cartTotal(cartLines({ a: "4.1", b: "4,1" }, products)), 1.24);
});

test("venta: una cantidad ilegible detiene la venta en lugar de desaparecer del total", () => {
  const products = [{ id: "a", name: "Arroz", price: 1 }, { id: "b", name: "Leche", price: 2 }];
  assert.match(cartProblem({ a: "1", b: "2.345" }, products), /Leche/);
  assert.equal(cartProblem({ a: "1", b: "" }, products), "");
});

test("existencias: la unidad concuerda con la cantidad", () => {
  assert.equal(stockLabel({ stock: 1, unit: "box" }), "1 box");
  assert.equal(stockLabel({ stock: 3, unit: "box" }), "3 boxes");
  assert.equal(stockLabel({ stock: 2.5, unit: "lb" }), "2.5 lb");
});

test("editar: solo se envían los campos que cambiaron", () => {
  const before = { name: "Ana", phone: null, credit_limit: "12.50", note: "x" };
  assert.deepEqual(changedFields(before, { name: "Ana", phone: "", credit_limit: 12.5, note: "x" }), {});
  assert.deepEqual(changedFields(before, { credit_limit: 0, note: "" }), { credit_limit: 0, note: "" });
  assert.deepEqual(changedFields(before, { credit_limit: null }), { credit_limit: null });
});

test("contraseña nueva: longitud y confirmación", () => {
  assert.match(checkNewPassword("1234567", "1234567"), /8 characters/);
  assert.match(checkNewPassword("12345678", "12345679"), /do not match/);
  assert.equal(checkNewPassword("12345678", "12345678"), "");
});

test("enlaces de Auth: nunca se muestra el texto que llega en la dirección", () => {
  assert.deepEqual(parseAuthLink("https://x.test/reset-password#type=recovery&access_token=z"), { recovery: true, error: null });
  assert.deepEqual(parseAuthLink("https://x.test/clients"), { recovery: false, error: null });
  const forged = parseAuthLink("https://x.test/login#error=server_error&error_description=Llama+al+6666-6666&type=recovery");
  assert.equal(forged.recovery, false);
  assert.doesNotMatch(forged.error, /6666/);
  assert.match(parseAuthLink("https://x.test/#error=access_denied&error_code=otp_expired").error, /expired/);
  assert.equal(parseAuthLink("esto no es una dirección").error, null);
  for (const [link, expected] of [
    ["https://x.test/#access_token=z&type=recovery", true],
    ["https://x.test/#error=access_denied&error_code=otp_expired&error_description=x", true],
    ["https://x.test/dashboard#access_token=z&type=signup", false],
    ["https://x.test/login?error=access_denied&error_code=bad_oauth_state&error_description=state+has+expired", false],
    ["https://x.test/#type=recovery", false],
    ["https://x.test/", false],
  ]) assert.equal(isPasswordLink(link), expected, link);
});

test("clave de envío: igual al reintentar lo mismo, nueva si cambia o si ya se confirmó", () => {
  let n = 0;
  const key = createRequestKey(() => `id${(n += 1)}`);
  assert.equal(key.for({ amount: 5 }), "id1");
  assert.equal(key.for({ amount: 5 }), "id1");
  assert.equal(key.for({ amount: 6 }), "id2");
  assert.equal(key.for({ amount: 5 }), "id1"); // volver al envío dudoso conserva su clave
  key.clear();
  assert.equal(key.for({ amount: 5 }), "id3");
});

test("topes: un importe o una cantidad imposibles se rechazan antes de llegar a la base", () => {
  assert.equal(checkFiado({ amount: MAX_AMOUNT + 1, balance: 0, limit: 0, autoBlock: false }), "That amount is too high.");
  assert.equal(checkFiado({ amount: MAX_AMOUNT, balance: 0, limit: 0, autoBlock: false }), "");
  const product = { name: "Arroz", price: "1", unit: "lb", min_stock: "" };
  assert.equal(validateProduct({ ...product, stock: "100000000" }).error, "That quantity is too high.");
  assert.equal(validateProduct({ ...product, stock: "10" }).error, undefined);
});
