import { createClient } from "@/lib/supabase/client";

// El repartidor no tiene "email" de verdad: cada repartidor tiene una
// cuenta técnica de Supabase Auth cuyo email es fijo y derivado de su id
// (el repartidor nunca lo ve ni lo escribe, solo toca su nombre + PIN).
export function emailTecnicoRepartidor(repartidorId: string) {
  return `r-${repartidorId}@interno.boutiquedelpan.app`;
}

export async function iniciarSesionRepartidor(repartidorId: string, pin: string) {
  const supabase = createClient();
  return supabase.auth.signInWithPassword({
    email: emailTecnicoRepartidor(repartidorId),
    password: pin,
  });
}

export async function iniciarSesionAdmin(email: string, password: string) {
  const supabase = createClient();
  return supabase.auth.signInWithPassword({ email, password });
}

export async function cerrarSesion() {
  const supabase = createClient();
  await supabase.auth.signOut();
}

export type SesionActual =
  | { rol: "admin"; nombre: string }
  | { rol: "repartidor"; nombre: string; repartidorId: string }
  | { rol: null };

// Determina si el usuario logueado es admin o repartidor, consultando
// las tablas correspondientes (protegidas por RLS: cada uno solo puede
// leer su propia fila con las políticas admin_read_self / repartidor).
export async function obtenerSesionActual(): Promise<SesionActual> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { rol: null };

  const { data: admin } = await supabase
    .from("admins")
    .select("nombre")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (admin) return { rol: "admin", nombre: admin.nombre };

  const { data: repartidor } = await supabase
    .from("repartidores")
    .select("id, nombre")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (repartidor) {
    return { rol: "repartidor", nombre: repartidor.nombre, repartidorId: repartidor.id };
  }

  return { rol: null };
}
