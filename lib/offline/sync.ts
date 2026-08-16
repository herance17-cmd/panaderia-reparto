import { createClient } from "@/lib/supabase/client";
import { entregasPendientesDeSync, marcarSincronizada } from "./db";

// Recorre la cola local y sube al servidor todo lo que quedó pendiente
// mientras el repartidor estaba sin conexión. Se llama:
//  - al recuperar conexión (evento "online")
//  - periódicamente en segundo plano como red de seguridad
//
// Cada entrega lleva su propio id generado en el móvil, que se manda como
// "clave de idempotencia" a la base de datos: si esta función se ejecuta
// dos veces para la misma entrega (por ejemplo, un reintento tras un corte
// a mitad de la subida), el servidor detecta que ya existe y no la duplica.
export async function sincronizarEntregasPendientes() {
  if (typeof navigator !== "undefined" && !navigator.onLine) return;

  const pendientes = await entregasPendientesDeSync();
  if (pendientes.length === 0) return;

  const supabase = createClient();

  for (const entrega of pendientes) {
    const { error } = await supabase.rpc("registrar_entrega", {
      p_cliente_id: entrega.cliente_id,
      p_producto_id: entrega.producto_id,
      p_cantidad: entrega.cantidad,
      p_cobrar_ahora: entrega.cobrar_ahora,
      p_fecha: entrega.fecha,
      p_idempotency_key: entrega.id,
    });

    if (!error) {
      await marcarSincronizada(entrega.id);
    } else {
      // Si el error es de sesión caducada, no tiene sentido seguir
      // intentando el resto ahora mismo — se reintentará en el próximo
      // ciclo, cuando el repartidor haya vuelto a entrar.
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
