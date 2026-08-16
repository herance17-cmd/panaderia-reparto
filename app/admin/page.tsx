"use client";

import { useState } from "react";

// -----------------------------------------------------------------------
// PROTOTIPO del panel de admin. Datos de ejemplo — en la versión conectada:
//  - "resumenHoy" viene de una consulta agregada sobre `entregas` + `pagos`
//    del día para todos los repartidores.
//  - "cargaInventario" escribe filas en `inventario_diario`.
// -----------------------------------------------------------------------

const REPARTIDORES_DEMO = [
  { id: "r1", nombre: "Antonio" },
  { id: "r2", nombre: "Marta" },
  { id: "r3", nombre: "Javier" },
];

const PRODUCTOS_DEMO = [
  { id: "p1", nombre: "Barra de pan" },
  { id: "p2", nombre: "Veneciana" },
  { id: "p3", nombre: "Magdalenas (pack)" },
  { id: "p4", nombre: "Empanada" },
  { id: "p5", nombre: "Empanadilla (pack)" },
];

const RESUMEN_HOY_DEMO = [
  { repartidor: "Antonio", entregado: 340.5, cobrado: 260.0, pendiente: 80.5 },
  { repartidor: "Marta", entregado: 290.0, cobrado: 290.0, pendiente: 0 },
  { repartidor: "Javier", entregado: 410.75, cobrado: 300.0, pendiente: 110.75 },
];

export default function AdminPage() {
  const [tab, setTab] = useState<"resumen" | "inventario">("resumen");
  const [repartidorSel, setRepartidorSel] = useState(REPARTIDORES_DEMO[0].id);
  const [cantidades, setCantidades] = useState<Record<string, number>>({});

  const totalPendiente = RESUMEN_HOY_DEMO.reduce((s, r) => s + r.pendiente, 0);

  return (
    <main className="min-h-screen max-w-2xl mx-auto p-4 pb-24">
      <header className="flex items-center justify-between py-3">
        <h1 className="text-lg font-bold text-masa-700">Panel admin</h1>
        <span className="text-xs text-gray-500">Demo — sin conectar aún</span>
      </header>

      <nav className="flex gap-2 mb-6">
        <button
          onClick={() => setTab("resumen")}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${
            tab === "resumen" ? "bg-masa-700 text-white" : "bg-white text-masa-700 border border-masa-100"
          }`}
        >
          Resumen de hoy
        </button>
        <button
          onClick={() => setTab("inventario")}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${
            tab === "inventario" ? "bg-masa-700 text-white" : "bg-white text-masa-700 border border-masa-100"
          }`}
        >
          Cargar inventario
        </button>
      </nav>

      {tab === "resumen" && (
        <section className="flex flex-col gap-3">
          <div className="bg-white rounded-xl p-4 border border-masa-100">
            <p className="text-sm text-gray-500">Pendiente de cobro (todos)</p>
            <p className="text-2xl font-bold text-masa-700">{totalPendiente.toFixed(2)} €</p>
          </div>
          {RESUMEN_HOY_DEMO.map((r) => (
            <div key={r.repartidor} className="bg-white rounded-xl p-4 border border-masa-100 flex justify-between items-center">
              <div>
                <p className="font-semibold">{r.repartidor}</p>
                <p className="text-xs text-gray-500">
                  Entregado {r.entregado.toFixed(2)} € · Cobrado {r.cobrado.toFixed(2)} €
                </p>
              </div>
              <span
                className={`text-sm font-bold ${r.pendiente > 0 ? "text-amber-600" : "text-green-600"}`}
              >
                {r.pendiente > 0 ? `${r.pendiente.toFixed(2)} € pdte.` : "Al día"}
              </span>
            </div>
          ))}
        </section>
      )}

      {tab === "inventario" && (
        <section className="flex flex-col gap-4">
          <div>
            <label className="text-sm text-gray-600">Repartidor</label>
            <select
              value={repartidorSel}
              onChange={(e) => setRepartidorSel(e.target.value)}
              className="w-full mt-1 rounded-lg border border-masa-100 p-3"
            >
              {REPARTIDORES_DEMO.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-3">
            {PRODUCTOS_DEMO.map((p) => (
              <div key={p.id} className="flex items-center justify-between bg-white rounded-xl p-3 border border-masa-100">
                <span>{p.nombre}</span>
                <input
                  type="number"
                  min={0}
                  value={cantidades[p.id] ?? ""}
                  onChange={(e) =>
                    setCantidades((c) => ({ ...c, [p.id]: Number(e.target.value) }))
                  }
                  placeholder="0"
                  className="w-24 rounded-lg border border-masa-100 p-2 text-right"
                />
              </div>
            ))}
          </div>

          <button className="btn-touch bg-masa-700 text-white">
            Guardar carga del día
          </button>
        </section>
      )}
    </main>
  );
}
