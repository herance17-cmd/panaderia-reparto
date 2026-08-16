import { createClient } from "@/lib/supabase/client";
import { entregasPendientesDeSync, marcarSincronizada } from "./db";

// Recorre la cola local y sube al servidor todo lo que quedó pendiente
// mientras el repartidor estaba sin conexión. Se llama:
//  - al recuperar conexión (evento "online")
//  - periódicamente en segundo plano como red de seguridad
export async function sincronizarEntregasPendientes() {
  if (typeof navigator !== "undefined" && !navigator.onLine) return;

  const pendientes = await entregasPendientesDeSync();
  if (pendientes.length === 0) return;

  const supabase = createClient();

  for (const entrega of pendientes) {
    const { error } = await supabase.from("entregas").insert({
      fecha: entrega.fecha,
      repartidor_id: entrega.repartidor_id,
      cliente_id: entrega.cliente_id,
      producto_id: entrega.producto_id,
      cantidad: entrega.cantidad,
      precio_aplicado: entrega.precio_aplicado,
      registrado_por_tipo: "repartidor",
      registrado_por_id: entrega.repartidor_id,
    });

    // Si falla (ej. sin red a mitad de sync), se deja para el siguiente intento.
    if (!error) {
      await marcarSincronizada(entrega.id);
    } else {
      break;
    }
  }
}

export function iniciarListenerDeSync() {
  if (typeof window === "undefined") return;
  window.addEventListener("online", sincronizarEntregasPendientes);
  // red de seguridad: reintenta cada 30s aunque el evento "online" no dispare
  setInterval(sincronizarEntregasPendientes, 30_000);
}
