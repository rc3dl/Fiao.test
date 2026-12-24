// Enlaces de descarga y caché del perfil.
// Las reglas de SQL, sesión y cola offline se ejecutan de verdad en database, web-data y offline-sync.
import test from "node:test";
import assert from "node:assert/strict";
import { isTrustedReleaseUrl } from "../src/lib/trustedReleaseUrl.js";
import { mergeProfileCache } from "../src/lib/profileCache.js";

const supabaseUrl = "https://demo-project.supabase.co";

test("APK links must come from the project's public app-releases bucket", () => {
  assert.equal(
    isTrustedReleaseUrl("https://demo-project.supabase.co/storage/v1/object/public/app-releases/fiao.apk", supabaseUrl),
    true
  );
  assert.equal(
    isTrustedReleaseUrl("https://attacker.example/app.apk", supabaseUrl),
    false
  );
  assert.equal(
    isTrustedReleaseUrl("http://demo-project.supabase.co/storage/v1/object/public/app-releases/fiao.apk", supabaseUrl),
    false
  );
  assert.equal(
    isTrustedReleaseUrl("https://demo-project.supabase.co/storage/v1/object/public/other/fiao.apk", supabaseUrl),
    false
  );
  assert.equal(
    isTrustedReleaseUrl("https://demo-project.supabase.co/storage/v1/object/public/app-releases/fiao.zip", supabaseUrl),
    false
  );
});

test("profile cache merges offline setup fields without creating an unverified session", () => {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  values.set("fiao:me:u1", JSON.stringify({ id: "u1", email: "test@example.com", full_name: "Old", store_name: "Old store" }));

  assert.equal(mergeProfileCache(storage, "u1", { full_name: "New", store_name: "New store" }), true);
  assert.deepEqual(JSON.parse(values.get("fiao:me:u1")), {
    id: "u1",
    email: "test@example.com",
    full_name: "New",
    store_name: "New store",
  });
  assert.equal(mergeProfileCache(storage, "u2", { store_name: "Wrong account" }), false);
  assert.equal(values.has("fiao:me:u2"), false);
});
