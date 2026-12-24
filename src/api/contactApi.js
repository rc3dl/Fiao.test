// Envía el mensaje del formulario de Contact a la tabla contact_messages.
import { supabase } from "@/api/supabaseClient";
import { unwrap } from "@/lib/apiError";

export async function sendContactMessage({ name, email, message }) {
  unwrap(await supabase.from("contact_messages").insert({ name, email, message }));
}
