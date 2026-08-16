import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// SOLO para uso en el servidor (rutas API de Next.js). Nunca importar
// este archivo desde un componente "use client" — usa la clave secreta
// (service role), que se salta todos los permisos por rol (RLS).
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en las variables de entorno del servidor."
    );
  }

  return createSupabaseClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
