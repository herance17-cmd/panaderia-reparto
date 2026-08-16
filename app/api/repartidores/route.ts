import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { emailTecnicoRepartidor } from "@/lib/supabase/auth";

// Ruta de servidor: da de alta un repartidor nuevo (cuenta de acceso +
// fila en la tabla `repartidores`). Se ejecuta en el servidor de Vercel,
// nunca en el navegador, porque necesita la clave secreta de Supabase
// para poder crear usuarios de autenticación. El navegador del admin
// solo le manda su token de sesión para demostrar que es admin.
export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    const token = authHeader?.replace("Bearer ", "");
    if (!token) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    // Cliente "normal" (clave pública) usado solo para comprobar, con el
    // token del que llama, que efectivamente es un admin — igual que
    // comprobaría la base de datos si lo hiciera directamente el navegador.
    const callerClient = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { global: { headers: { Authorization: `Bearer ${token}` } } }
    );

    const {
      data: { user },
    } = await callerClient.auth.getUser(token);

    if (!user) {
      return NextResponse.json({ error: "Token inválido" }, { status: 401 });
    }

    const { data: admin } = await callerClient
      .from("admins")
      .select("id")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (!admin) {
      return NextResponse.json({ error: "Solo un admin puede dar de alta repartidores" }, { status: 403 });
    }

    const { nombre, telefono, pin } = await req.json();

    if (!nombre || typeof nombre !== "string" || nombre.trim().length < 2) {
      return NextResponse.json({ error: "Nombre inválido" }, { status: 400 });
    }
    if (!pin || !/^\d{6}$/.test(pin)) {
      return NextResponse.json({ error: "El PIN debe tener exactamente 6 dígitos" }, { status: 400 });
    }

    const repartidorId = randomUUID();
    const email = emailTecnicoRepartidor(repartidorId);

    const admin_client = createAdminClient();

    const { data: authUser, error: authError } = await admin_client.auth.admin.createUser({
      email,
      password: pin,
      email_confirm: true,
    });

    if (authError || !authUser.user) {
      return NextResponse.json(
        { error: authError?.message ?? "No se pudo crear la cuenta de acceso" },
        { status: 500 }
      );
    }

    const { error: insertError } = await admin_client.from("repartidores").insert({
      id: repartidorId,
      nombre: nombre.trim(),
      telefono: telefono ?? null,
      auth_user_id: authUser.user.id,
    });

    if (insertError) {
      // limpieza: si falla la fila, no dejamos huérfana la cuenta de acceso
      await admin_client.auth.admin.deleteUser(authUser.user.id);
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json({ id: repartidorId, nombre: nombre.trim() });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
