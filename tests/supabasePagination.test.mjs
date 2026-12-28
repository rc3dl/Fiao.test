import test from "node:test";
import assert from "node:assert/strict";
import { fetchAllPages } from "../src/lib/supabasePagination.js";
import { SERVER_MESSAGE } from "../src/lib/apiError.js";

test("fetchAllPages combines every page and advances inclusive ranges", async () => {
  const calls = [];
  const all = await fetchAllPages(async (from, to) => {
    calls.push([from, to]);
    const rows = Array.from({ length: 5 }, (_, i) => i);
    return { data: rows.slice(from, to + 1), error: null };
  }, 2);
  assert.deepEqual(all, [0, 1, 2, 3, 4]);
  assert.deepEqual(calls, [[0, 1], [2, 3], [4, 5]]);
});

test("una fila repetida entre dos páginas se cuenta una sola vez", async () => {
  // Orden descendente: mientras se bajan las páginas otro equipo guarda "nuevo" y todo se corre un puesto.
  const before = ["c", "b", "a"].map((id) => ({ id }));
  const after = ["nuevo", "c", "b", "a"].map((id) => ({ id }));
  const all = await fetchAllPages(async (from, to) => ({ data: (from === 0 ? before : after).slice(from, to + 1), error: null }), 2);
  assert.deepEqual(all.map((row) => row.id), ["c", "b", "a"]);
});

test("fetchAllPages requests the final empty page for an exact multiple", async () => {
  const calls = [];
  const all = await fetchAllPages(async (from, to) => {
    calls.push([from, to]);
    return { data: from < 4 ? [from, from + 1] : [], error: null };
  }, 2);
  assert.deepEqual(all, [0, 1, 2, 3]);
  assert.deepEqual(calls, [[0, 1], [2, 3], [4, 5]]);
});

test("fetchAllPages returns an empty array for an empty result", async () => {
  assert.deepEqual(await fetchAllPages(async () => ({ data: [], error: null }), 3), []);
});

test("fetchAllPages sanitizes unknown database errors without losing the private diagnostic", async () => {
  const failure = Object.assign(new Error("Blocked by a rule"), { code: "P0001" });
  await assert.rejects(
    () => fetchAllPages(async () => ({ data: null, error: failure }), 3),
    (error) => {
      assert.equal(error.message, SERVER_MESSAGE);
      assert.equal(error.code, "P0001");
      assert.equal(error.detail, "Blocked by a rule");
      return true;
    }
  );
});

test("fetchAllPages rejects invalid page sizes", async () => {
  await assert.rejects(() => fetchAllPages(async () => ({ data: [], error: null }), 0), RangeError);
});
