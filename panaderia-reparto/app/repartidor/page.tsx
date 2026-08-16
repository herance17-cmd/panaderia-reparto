"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { cerrarSesion, obtenerSesionActual } from "@/lib/supabase/auth";
import { guardarEntregaLocal } from "@/lib/offline/db";
import { sincronizarEntregasPendientes, iniciarListenerDeSync } from "@/lib/offline/sync";
import type { Cliente, ItemInventario } from "@/lib/types";

type Paso = "cliente" | "producto" | "cantidad" | "pago" | "confirmado";

const hoy = () => new Date().toISOString().slice(0, 10);

export default function RepartidorPage() {
  const router = useRouter();
  const supabase = createClient();

  const [comprobandoSesion, setComprobandoSesion] = useState(true);
  const [repartidorId, setRepartidorId] = useState<string | null>(null);
  const [nombreRepartidor, setNombreRepartidor] = useState("");

  const [inventario, setInventario] = useState<ItemInventario[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [cargando, setCargando] = useState(true);

  const [paso, setPaso] = useState<Paso>("cliente");
  const [clienteSel, setClienteSel] = useState<Cliente | null>(null);
  const [productoSel, setProductoSel] = useState<ItemInventario | null>(null);
  const [cantidad, setCantidad] = useState(1);
  const [historial, setHistorial] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  // ---- Sesión ----
  useEffect(() => {
    obtenerSesionActual().then((s) => {
      if (s.rol !== "repartidor") {
        router.push("/repartidor/login");
        return;
      }
      setRepartidorId(s.repartidorId);
      setNombreRepartidor(s.nombre);
      setComprobandoSesion(false);
    });
    iniciarListenerDeSync();
  }, [router]);

  const cargarInventarioYClientes = useCallback(async () => {
    if (!repartidorId) return;
    setCargando(true);
    const fecha = hoy();

    const [{ data: cargas }, { data: entregasHoy }, { data: clientesData }] = await Promise.all([
      supabase
        .from("inventario_diario")
        .select("producto_id, cantidad_cargada, productos(nombre)")
        .eq("fecha", fecha)
        .eq("repartidor_id", repartidorId),
      supabase.from("entregas").select("producto_id, cantidad").eq("fecha", fecha).eq("repartidor_id", repartidorId),
      supabase.from("clientes").select("id, nombre, tipo_entidad, repartidor_habitual_id, punto_venta_referencia").eq("repartidor_habitual_id", repartidorId).eq("activo", true).order("nombre"),
    ]);

    const entregadoPorProducto: Record<string, number> = {};
    (entregasHoy ?? []).forEach((e: any) => {
      entregadoPorProducto[e.producto_id] = (entregadoPorProducto[e.producto_id] ?? 0) + Number(e.cantidad);
    });

    setInventario(
      (cargas ?? []).map((c: any) => ({
        producto_id: c.producto_id,
        nombre: c.productos?.nombre ?? "Producto",
        cantidad_cargada: Number(c.cantidad_cargada),
        cantidad_entregada: entregadoPorProducto[c.producto_id] ?? 0,
      }))
    );
    setClientes(clientesData ?? []);
    setCargando(false);
  }, [repartidorId, supabase]);

  useEffect(() => {
    if (repartidorId) cargarInventarioYClientes();
  }, [repartidorId, cargarInventarioYClientes]);

  function elegirCliente(c: Cliente) {
    setClienteSel(c);
    setPaso("producto");
    setError(null);
  }

  function elegirProducto(p: ItemInventario) {
    setProductoSel(p);
    setCantidad(1);
    setPaso("cantidad");
  }

  async function confirmarEntrega(cobrarAhora: boolean) {
    if (!clienteSel || !productoSel || !repartidorId) return;
    setError(null);

    const id = crypto.randomUUID();
    const fecha = hoy();

    // Optimista: se descuenta en pantalla al momento. Si luego el
    // servidor rechaza la entrega (por ejemplo, inventario insuficiente
    // detectado al sincronizar), se avisa y se revierte.
    setInventario((inv) =>
      inv.map((i) => (i.producto_id === productoSel.producto_id ? { ...i, cantidad_entregada: i.cantidad_entregada + cantidad } : i))
    );

    const enLinea = typeof navigator === "undefined" || navigator.onLine;

    if (enLinea) {
      const { error: rpcError } = await supabase.rpc("registrar_entrega", {
        p_cliente_id: clienteSel.id,
        p_producto_id: productoSel.producto_id,
        p_cantidad: cantidad,
        p_cobrar_ahora: cobrarAhora,
        p_fecha: fecha,
        p_idempotency_key: id,
      });

      if (rpcError) {
        // revertir el descuento optimista y avisar
        setInventario((inv) =>
          inv.map((i) => (i.producto_id === productoSel.producto_id ? { ...i, cantidad_entregada: i.cantidad_entregada - cantidad } : i))
        );
        setError(rpcError.message);
        return;
      }
    } else {
      // Sin conexión: se guarda en el móvil y se sube en cuanto haya señal.
      await guardarEntregaLocal({
        id,
        fecha,
        cliente_id: clienteSel.id,
        producto_id: productoSel.producto_id,
        cantidad,
        cobrar_ahora: cobrarAhora,
        sincronizado: false,
        creado_en: new Date().toISOString(),
      });
    }
    sincronizarEntregasPendientes();

    setHistorial((h) => [
      `${clienteSel.nombre} · ${productoSel.nombre} x${cantidad} · ${cobrarAhora ? "Pagado" : "A cuenta"}${enLinea ? "" : " (pendiente de subir)"}`,
      ...h,
    ]);
    setPaso("confirmado");
  }

  function nuevaEntrega() {
    setClienteSel(null);
    setProductoSel(null);
    setCantidad(1);
    setError(null);
    setPaso("cliente");
  }

  if (comprobandoSesion || cargando) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Cargando…</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen p-4 pb-24 max-w-md mx-auto">
      <header className="flex items-center justify-between py-3">
        <h1 className="text-lg font-bold text-masa-700">{nombreRepartidor}</h1>
        <button
          onClick={async () => {
            await cerrarSesion();
            router.push("/repartidor/login");
          }}
          className="text-sm text-gray-500 underline"
        >
          Salir
        </button>
      </header>

      {error && <div className="mb-3 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>}

      {inventario.length === 0 && paso === "cliente" && (
        <p className="text-sm text-gray-500 text-center mt-6">
          Todavía no tienes inventario cargado hoy. Pide al admin que te lo asigne.
        </p>
      )}

      {paso === "cliente" && inventario.length > 0 && (
        <section className="flex flex-col gap-3">
          <p className="text-sm text-gray-600">Selecciona el cliente</p>
          {clientes.length === 0 && <p className="text-sm text-gray-500">No tienes clientes asignados todavía.</p>}
          {clientes.map((c) => (
            <button key={c.id} onClick={() => elegirCliente(c)} className="btn-touch bg-white border border-masa-100 text-masa-700">
              {c.nombre}
            </button>
          ))}
        </section>
      )}

      {paso === "producto" && clienteSel && (
        <section className="flex flex-col gap-3">
          <p className="text-sm text-gray-600">
            Entregando a <b>{clienteSel.nombre}</b> — elige producto
          </p>
          {inventario.map((p) => {
            const disponible = p.cantidad_cargada - p.cantidad_entregada;
            return (
              <button
                key={p.producto_id}
                disabled={disponible <= 0}
                onClick={() => elegirProducto(p)}
                className="btn-touch bg-white border border-masa-100 text-masa-700 justify-between px-5 disabled:opacity-40"
              >
                <span>{p.nombre}</span>
                <span className="text-sm text-gray-500">{disponible} disp.</span>
              </button>
            );
          })}
          <button onClick={() => setPaso("cliente")} className="text-sm text-gray-500 mt-2">
            ← Cambiar cliente
          </button>
        </section>
      )}

      {paso === "cantidad" && productoSel && (
        <section className="flex flex-col items-center gap-6 mt-6">
          <p className="text-sm text-gray-600">{productoSel.nombre}</p>
          <div className="flex items-center gap-6">
            <button onClick={() => setCantidad((c) => Math.max(1, c - 1))} className="btn-touch w-16 bg-masa-100 text-masa-700 text-2xl">
              −
            </button>
            <span className="text-4xl font-bold w-20 text-center">{cantidad}</span>
            <button onClick={() => setCantidad((c) => c + 1)} className="btn-touch w-16 bg-masa-100 text-masa-700 text-2xl">
              +
            </button>
          </div>
          <button onClick={() => setPaso("pago")} className="btn-touch bg-masa-700 text-white w-full">
            Continuar
          </button>
        </section>
      )}

      {paso === "pago" && (
        <section className="flex flex-col gap-3 mt-6">
          <p className="text-sm text-gray-600">¿Cómo paga?</p>
          <button onClick={() => confirmarEntrega(true)} className="btn-touch bg-green-600 text-white">
            Paga ahora
          </button>
          <button onClick={() => confirmarEntrega(false)} className="btn-touch bg-amber-500 text-white">
            Queda a cuenta
          </button>
          <p className="text-xs text-gray-400 text-center mt-1">
            El pago vía punto de venta/albarán solo lo registra el admin.
          </p>
        </section>
      )}

      {paso === "confirmado" && (
        <section className="flex flex-col items-center gap-4 mt-10">
          <div className="text-5xl">✓</div>
          <p className="text-center text-gray-700">Entrega registrada</p>
          <button onClick={nuevaEntrega} className="btn-touch bg-masa-700 text-white w-full">
            Siguiente entrega
          </button>
        </section>
      )}

      {historial.length > 0 && (
        <section className="mt-10">
          <p className="text-xs text-gray-400 mb-2">Registrado hoy</p>
          <ul className="text-sm text-gray-600 flex flex-col gap-1">
            {historial.map((h, i) => (
              <li key={i}>{h}</li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
