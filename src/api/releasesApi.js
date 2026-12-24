// Versiones publicadas de la app Android. Se leen sin cuenta: la portada también las consulta.
import { supabase } from "@/api/supabaseClient";
import { unwrap } from "@/lib/apiError";

// La última versión publicada, o null si no hay ninguna.
export async function fetchLatestAndroidRelease() {
  const rows = unwrap(
    await supabase
      .from("app_releases")
      .select("version_name, version_code, apk_url, notes_es, notes_en, mandatory, created_at")
      .eq("platform", "android")
      .eq("published", true)
      .order("version_code", { ascending: false })
      .limit(1)
  );
  return rows?.[0] ?? null;
}
