import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const readEntries = (xml) => {
  const entries = new Map();
  const expression = /<(string|plurals)\s+name="([^"]+)"([^>]*)>([\s\S]*?)<\/\1>/g;
  for (const match of xml.matchAll(expression)) {
    const [, , id, attributes, body] = match;
    if (attributes.includes('translatable="false"')) continue;
    entries.set(id, body);
  }
  return entries;
};

const formatSpecifiers = (value) =>
  [...new Set([...value.matchAll(/%(?:\d+\$)?[sdif]/g)].map((match) => match[0]))].sort();

test("los recursos Android chinos conservan los 61 IDs traducibles y los marcadores", async () => {
  const source = readEntries(await readFile(new URL("../android/app/src/main/res/values/strings.xml", import.meta.url), "utf8"));
  const simplified = readEntries(await readFile(new URL("../android/app/src/main/res/values-b+zh+Hans/strings.xml", import.meta.url), "utf8"));
  const traditional = readEntries(await readFile(new URL("../android/app/src/main/res/values-b+zh+Hant+TW/strings.xml", import.meta.url), "utf8"));
  assert.equal(source.size, 61);
  for (const [language, locale] of [["zh-Hans", simplified], ["zh-Hant-TW", traditional]]) {
    assert.deepEqual([...locale.keys()].sort(), [...source.keys()].sort(), language + " resource IDs");
    for (const [id, original] of source) {
      assert.deepEqual(formatSpecifiers(locale.get(id)), formatSpecifiers(original), language + ": " + id);
    }
  }
});

test("el widget de resumen de hoy usa el mismo nombre chino que las notas de versión", async () => {
  const hans = await readFile(new URL("../android/app/src/main/res/values-b+zh+Hans/strings.xml", import.meta.url), "utf8");
  const hant = await readFile(new URL("../android/app/src/main/res/values-b+zh+Hant+TW/strings.xml", import.meta.url), "utf8");
  assert.match(hans, /name="widget_dia_nombre">今日概览</);
  assert.match(hant, /name="widget_dia_nombre">今日概覽</);
});

test("los errores de instalación tradicional usan frases naturales en taiwanés", async () => {
  const xml = await readFile(new URL("../android/app/src/main/res/values-b+zh+Hant+TW/strings.xml", import.meta.url), "utf8");
  assert.match(xml, /此版本需要較新版的 Android 系統。/);
  assert.match(xml, /此檔案的版本並未高於目前版本，因此不會安裝。/);
  assert.doesNotMatch(xml, /此版本需要較新版本/);
});

test("el generador de vistas previas cubre cada idioma y tema que dibuja MuestrasTest", async () => {
  const [script, instrumentation] = await Promise.all([
    readFile(new URL("../scripts/muestras-widgets.py", import.meta.url), "utf8"),
    readFile(new URL("../android/app/src/androidTest/java/com/fiao/panama/MuestrasTest.kt", import.meta.url), "utf8"),
  ]);
  const folders = {
    "es-dia": "drawable-xxhdpi",
    "es-noche": "drawable-night-xxhdpi",
    "en-dia": "drawable-en-xxhdpi",
    "en-noche": "drawable-en-night-xxhdpi",
    "zh-Hans-dia": "drawable-b+zh+Hans-xxhdpi",
    "zh-Hans-noche": "drawable-b+zh+Hans-night-xxhdpi",
    "zh-Hant-TW-dia": "drawable-b+zh+Hant+TW-xxhdpi",
    "zh-Hant-TW-noche": "drawable-b+zh+Hant+TW-night-xxhdpi",
  };
  for (const [suffix, folder] of Object.entries(folders)) {
    assert.ok(script.includes(`"${suffix}": "${folder}"`), suffix + " preview folder");
  }
  assert.match(instrumentation, /for \(idioma in listOf\("es", "en", "zh-Hans", "zh-Hant-TW"\)\) for \(oscuro in listOf\(false, true\)\)/);
  assert.match(script, /for widget in \("resumen", "anotar", "cobrar", "dia"\)/);
});


test("el acceso Android permite cambiar el idioma antes de iniciar sesión", async () => {
  const source = await readFile(new URL("../src/components/AuthLayout.jsx", import.meta.url), "utf8");
  const nativeLayout = source.split("if (IS_NATIVE) {")[1]?.split("const highlights")[0] ?? "";
  assert.match(nativeLayout, /<LanguageButton/);
});


test("CI ejecuta los widgets chinos en emulador y conserva las vistas previas como artefacto", async () => {
  const workflow = await readFile(new URL("../.github/workflows/deploy.yml", import.meta.url), "utf8");
  const script = await readFile(new URL("../scripts/ci-android-widget-previews.sh", import.meta.url), "utf8");
  const instrumented = await readFile(new URL("../android/app/src/androidTest/java/com/fiao/panama/MuestrasTest.kt", import.meta.url), "utf8");
  assert.match(script, /bash \.\/gradlew connectedDebugAndroidTest --stacktrace/);
  assert.match(script, /connectedDebugAndroidTest exit:/);
  assert.match(script, /adb logcat -d/);
  assert.match(script, /muestras-widgets\.py/);
  assert.ok(script.includes('app/build/reports/androidTests/connected/debug'));
  assert.ok(script.includes('app/build/outputs/androidTest-results/connected/debug'));
  assert.ok(script.includes('for idioma in es en zh-Hans zh-Hant-TW; do'));
  assert.ok(script.includes('for tema in dia noche; do'));
  assert.ok(script.includes('for widget in resumen anotar cobrar dia; do'));
  assert.ok(script.includes('cat "files/muestras/$nombre"'));
  assert.ok(script.includes("TARGET_PACKAGE=") || script.includes("TARGET_PACKAGE"));
  assert.ok(script.includes("pm list packages"));
  assert.ok(script.includes('run-as "$target_package"'));
  assert.ok(script.includes("PNG files extracted: %s / 32"));
  assert.ok(script.includes('mkdir -p "$OUT_DIR/reports"'));
  assert.ok(instrumented.includes("LocaleList.forLanguageTags(tag)"));
  assert.ok(instrumented.includes("assertEquals(\"deben guardarse los 4 widgets × 4 locales × 2 temas\", 32, pngs.size)"));
  assert.ok(instrumented.includes('it.name.startsWith("muestra_")'));
  assert.ok(instrumented.includes('"Poppins conserva los glifos numéricos"'));
  assert.match(script, /exit "\$test_status"/);
  assert.ok(workflow.includes("uses: reactivecircus/android-emulator-runner@v2.38.0"));
  assert.ok(workflow.includes("script: bash ../scripts/ci-android-widget-previews.sh"));
  assert.ok(workflow.includes("if: always() && github.event_name == 'pull_request'"));
  assert.ok(workflow.includes("path: android/widget-preview-output/"));

  assert.ok(workflow.includes("$ANDROID_HOME/cmdline-tools/latest/bin"));
  assert.ok(workflow.includes("$HOME/.android/avd"));
  assert.ok(workflow.includes("pre-emulator-launch-script:"));
  assert.ok(workflow.includes('test -f "$ANDROID_AVD_HOME/test.ini"'));
  assert.match(workflow, /actions\/upload-artifact@v4/);
  assert.match(workflow, /widget-preview-output/);
});
