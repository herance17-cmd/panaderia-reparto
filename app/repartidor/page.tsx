"use client";

import { useState } from "react";
import type { Cliente, ItemInventario, TipoPago } from "@/lib/types";
import { guardarEntregaLocal } from "@/lib/offline/db";
import { sincronizarEntregasPendientes } from "@/lib/offline/sync";

// -----------------------------------------------------------------------
// PROTOTIPO FUNCIONAL del flujo de entrega del repartidor.
// Los datos de "clientes" e "inventario" son de ejemplo (MVP fase 1):
// en la versión conectada, ambos se cargan desde Supabase al iniciar
// sesión (tabla `clientes` filtrada por repartidor, y `inventario_diario`
// del día de hoy para ese repartidor).
// -----------------------------------------------------------------------

const REPARTIDOR_ID_DEMO = "demo-repartidor-1";

const CLIENTES_DEMO: Cliente[] = [
  { id: "c1", nombre: "Bar Los Álamos", tipo_entidad: "bar", repartidor_habitual_id: REPARTIDOR_ID_DEMO, punto_venta_referencia: null },
  { id: "c2", nombre: "Restaurante El Puerto", tipo_entidad: "restaurante", repartidor_habitual_id: REPARTIDOR_ID_DEMO, punto_venta_referencia: "Panadería Centro" },
  { id: "c3", nombre: "Cafetería Sol", tipo_entidad: "bar", repartidor_habitual_id: REPARTIDOR_ID_DEMO, punto_venta_referencia: null },
];

const INVENTARIO_DEMO: ItemInventario[] = [
  { producto_id: "p1", nombre: "Barra de pan", cantidad_cargada: 80, cantidad_entregada: 0 },
  { producto_id: "p2", nombre: "Veneciana", cantidad_cargada: 30, cantidad_entregada: 0 },
  { producto_id: "p3", nombre: "Magdalenas (pack)", cantidad_cargada: 25, cantidad_entregada: 0 },
  { producto_id: "p4", nombre: "Empanada", cantidad_cargada: 15, cantidad_entregada: 0 },
  { producto_id: "p5", nombre: "Empanadilla (pack)", cantidad_cargada: 40, cantidad_entregada: 0 },
];

type Paso = "cliente" | "producto" | "cantidad" | "pago" | "confirmado";

export default function RepartidorPage() {
  const [inventario, setInventario] = useState(INVENTARIO_DEMO);
  const [paso, setPaso] = useState<Paso>("cliente");
  const [clienteSel, setClienteSel] = useState<Cliente | null>(null);
  const [productoSel, setProductoSel] = useState<ItemInventario | null>(null);
  const [cantidad, setCantidad] = useState(1);
  const [historial, setHistorial] = useState<string[]>([]);

  function elegirCliente(c: Cliente) {
    setClienteSel(c);
    setPaso("producto");
  }

  function elegirProducto(p: ItemInventario) {
    setProductoSel(p);
    setCantidad(1);
    setPaso("cantidad");
  }

  async function confirmarPago(tipo: TipoPago) {
    if (!clienteSel || !productoSel) return;

    // Descuenta del inventario visible en la app del repartidor
    setInventario((inv) =>
      inv.map((i) =>
        i.producto_id === productoSel.producto_id
          ? { ...i, cantidad_entregada: i.cantidad_entregada + cantidad }
          : i
      )
    );

    // Guarda primero en local (funciona sin conexión) y luego intenta subir.
    // Este es el patrón "offline-first": nunca se pierde un registro por
    // falta de cobertura en el reparto.
    await guardarEntregaLocal({
      id: crypto.randomUUID(),
      fecha: new Date().toISOString().slice(0, 10),
      repartidor_id: REPARTIDOR_ID_DEMO,
      cliente_id: clienteSel.id,
      producto_id: productoSel.producto_id,
      cantidad,
      precio_aplicado: 0, // en la versión conectada: precio_actual del producto
      tipo_pago: tipo,
      sincronizado: false,
      creado_en: new Date().toISOString(),
    });
    sincronizarEntregasPendientes();

    setHistorial((h) => [
      `${clienteSel.nombre} · ${productoSel.nombre} x${cantidad} · ${etiquetaPago(tipo)}`,
      ...h,
    ]);

    setPaso("confirmado");
  }

  function nuevaEntrega() {
    setClienteSel(null);
    setProductoSel(null);
    setCantidad(1);
    setPaso("cliente");
  }

  return (
    <main className="min-h-screen p-4 pb-24 max-w-md mx-auto">
      <header className="flex items-center justify-between py-3">
        <h1 className="text-lg font-bold text-masa-700">Mi reparto de hoy</h1>
        <span className="text-xs text-gray-500">Demo — sin conectar aún</span>
      </header>

      {paso === "cliente" && (
        <section className="flex flex-col gap-3">
          <p className="text-sm text-gray-600">Selecciona el cliente</p>
          {CLIENTES_DEMO.map((c) => (
            <button
              key={c.id}
              onClick={() => elegirCliente(c)}
              className="btn-touch bg-white border border-masa-100 text-masa-700"
            >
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
            <button
              onClick={() => setCantidad((c) => Math.max(1, c - 1))}
              className="btn-touch w-16 bg-masa-100 text-masa-700 text-2xl"
            >
              −
            </button>
            <span className="text-4xl font-bold w-20 text-center">{cantidad}</span>
            <button
              onClick={() => setCantidad((c) => c + 1)}
              className="btn-touch w-16 bg-masa-100 text-masa-700 text-2xl"
            >
              +
            </button>
          </div>
          <button
            onClick={() => setPaso("pago")}
            className="btn-touch bg-masa-700 text-white w-full"
          >
            Continuar
          </button>
        </section>
      )}

      {paso === "pago" && (
        <section className="flex flex-col gap-3 mt-6">
          <p className="text-sm text-gray-600">¿Cómo paga?</p>
          <button
            onClick={() => confirmarPago("inmediato")}
            className="btn-touch bg-green-600 text-white"
          >
            Paga ahora
          </button>
          <button
            onClick={() => confirmarPago("acumulado")}
            className="btn-touch bg-amber-500 text-white"
          >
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
          <button
            onClick={nuevaEntrega}
            className="btn-touch bg-masa-700 text-white w-full"
          >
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

function etiquetaPago(tipo: TipoPago) {
  if (tipo === "inmediato") return "Pagado";
  if (tipo === "acumulado") return "A cuenta";
  return "Punto de venta";
}
