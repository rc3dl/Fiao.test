// Guarda de una sola vez la configuración inicial, también en la cola offline de Android.
import { supabase } from "@/api/supabaseClient";
import { mutate } from "@/offline";
import { mergeProfileCache } from "@/lib/profileCache";
import { currentUser } from "@/api/session";
import { unwrap } from "@/lib/apiError";

const SETUP_FIELDS = [
  "full_name",
  "store_name",
  "phone",
  "address",
  "ruc",
  "default_credit_limit",
  "default_due_days",
  "auto_block",
];

export async function completeSetup(values) {
  const user = await currentUser();

  const payload = Object.fromEntries(
    SETUP_FIELDS.filter((key) => key in values).map((key) => [key, values[key]])
  );
  const row = { id: user.id, ...payload, updated_at: new Date().toISOString() };

  const result = await mutate(
    {
      type: "profile.update",
      table: "profiles",
      record_id: user.id,
      group: `profiles:${user.id}`,
      payload,
    },
    async () => {
      unwrap(await supabase.from("profiles").upsert(row));
    }
  );
  mergeProfileCache(localStorage, user.id, payload);
  return result;
}
