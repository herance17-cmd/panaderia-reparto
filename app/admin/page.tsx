"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { cerrarSesion, obtenerSesionActual } from "@/lib/supabase/auth";

interface Repartidor {
  id: string;
  nombre: string;
  telefono: string | null;
  activo: boolean;
}
interface Cliente {
  id: string;
  nombre: string;
  tipo_entidad: string;
  repartidor_habitual_id: string | null;
  punto_venta_referencia: string | null;
  activo: boolean;
}
interface Producto {
  id: string;
  nombre: string;
  unidad: string;
  precio_actual: number;
  activo: boolean;
}
interface FilaResumen {
  repartidor_id: string;
  nombre: string;
  entregado: number;
  cobrado: number;
}

type Tab = "resumen" | "inventario" | "repartidores" | "clientes" | "productos";

const hoy = () => new Date().toISOString().slice(0, 10);

export default function AdminPage() {
  const router = useRouter();
  const supabase = createClient();

  const [comprobandoSesion, setComprobandoSesion] = useState(true);
  const [nombreAdmin, setNombreAdmin] = useState("");
  const [tab, setTab] = useState<Tab>("resumen");

  const [repartidores, setRepartidores] = useState<Repartidor[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [resumen, setResumen] = useState<FilaResumen[]>([]);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState<string | null>(null);

  // ---- Sesión ----
  useEffect(() => {
    obtenerSesionActual().then((s) => {
      if (s.rol !== "admin") {
        router.push("/admin/login");
        return;
      }
      setNombreAdmin(s.nombre);
      setComprobandoSesion(false);
    });
  }, [router]);

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    const [{ data: r }, { data: c }, { data: p }] = await Promise.all([
      supabase.from("repartidores").select("id, nombre, telefono, activo").order("nombre"),
      supabase.from("clientes").select("id, nombre, tipo_entidad, repartidor_habitual_id, punto_venta_referencia, activo").order("nombre"),
      supabase.from("productos").select("id, nombre, unidad, precio_actual, activo").order("nombre"),
    ]);
    setRepartidores(r ?? []);
    setClientes(c ?? []);
    setProductos(p ?? []);
    setCargando(false);
  }, [supabase]);

  const cargarResumen = useCallback(async () => {
    const fecha = hoy();
    const { data: entregas } = await supabase
      .from("entregas")
      .select("repartidor_id, importe")
      .eq("fecha", fecha);

    const { data: pagos } = await supabase
      .from("pagos")
      .select("importe, entregas!inner(repartidor_id, fecha)")
      .eq("entregas.fecha", fecha);

    const porRepartidor: Record<string, { entregado: number; cobrado: number }> = {};
    (entregas ?? []).forEach((e: any) => {
      porRepartidor[e.repartidor_id] ??= { entregado: 0, cobrado: 0 };
      porRepartidor[e.repartidor_id].entregado += Number(e.importe);
    });
    (pagos ?? []).forEach((p: any) => {
      const repId = p.entregas?.repartidor_id;
      if (!repId) return;
      porRepartidor[repId] ??= { entregado: 0, cobrado: 0 };
      porRepartidor[repId].cobrado += Number(p.importe);
    });

    setResumen(
      repartidores
        .filter((r) => porRepartidor[r.id])
        .map((r) => ({
          repartidor_id: r.id,
          nombre: r.nombre,
          entregado: porRepartidor[r.id]?.entregado ?? 0,
          cobrado: porRepartidor[r.id]?.cobrado ?? 0,
        }))
    );
  }, [supabase, repartidores]);

  useEffect(() => {
    if (!comprobandoSesion) cargarDatos();
  }, [comprobandoSesion, cargarDatos]);

  useEffect(() => {
    if (tab === "resumen" && repartidores.length > 0) cargarResumen();
  }, [tab, repartidores, cargarResumen]);

  async function altaRepartidor(nombre: string, telefono: string, pin: string) {
    setMensaje(null);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const res = await fetch("/api/repartidores", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session?.access_token}`,
      },
      body: JSON.stringify({ nombre, telefono, pin }),
    });
    const body = await res.json();
    if (!res.ok) {
      setMensaje(`Error: ${body.error}`);
      return false;
    }
    setMensaje(`Repartidor "${nombre}" creado. PIN: ${pin} (compártelo solo con él).`);
    await cargarDatos();
    return true;
  }

  async function altaCliente(datos: Partial<Cliente>) {
    const { error } = await supabase.from("clientes").insert(datos);
    if (error) {
      setMensaje(`Error: ${error.message}`);
      return false;
    }
    await cargarDatos();
    return true;
  }

  async function altaProducto(datos: Partial<Producto>) {
    const { error } = await supabase.from("productos").insert(datos);
    if (error) {
      setMensaje(`Error: ${error.message}`);
      return false;
    }
    await cargarDatos();
    return true;
  }

  if (comprobandoSesion) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Comprobando sesión…</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen max-w-2xl mx-auto p-4 pb-24">
      <header className="flex items-center justify-between py-3">
        <div>
          <h1 className="text-lg font-bold text-masa-700">Panel admin</h1>
          <p className="text-xs text-gray-500">{nombreAdmin}</p>
        </div>
        <button
          onClick={async () => {
            await cerrarSesion();
            router.push("/admin/login");
          }}
          className="text-sm text-gray-500 underline"
        >
          Salir
        </button>
      </header>

      <nav className="flex gap-2 mb-6 overflow-x-auto">
        {(
          [
            ["resumen", "Resumen"],
            ["inventario", "Inventario"],
            ["repartidores", "Repartidores"],
            ["clientes", "Clientes"],
            ["productos", "Productos"],
          ] as [Tab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap ${
              tab === key ? "bg-masa-700 text-white" : "bg-white text-masa-700 border border-masa-100"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {mensaje && (
        <div className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-800">
          {mensaje}
        </div>
      )}

      {cargando ? (
        <p className="text-gray-500">Cargando…</p>
      ) : (
        <>
          {tab === "resumen" && <TabResumen filas={resumen} />}
          {tab === "inventario" && <TabInventario repartidores={repartidores} productos={productos} supabase={supabase} onGuardado={() => setMensaje("Inventario del día guardado.")} />}
          {tab === "repartidores" && <TabRepartidores repartidores={repartidores} onAlta={altaRepartidor} />}
          {tab === "clientes" && <TabClientes clientes={clientes} repartidores={repartidores} onAlta={altaCliente} />}
          {tab === "productos" && <TabProductos productos={productos} onAlta={altaProducto} />}
        </>
      )}
    </main>
  );
}

function TabResumen({ filas }: { filas: FilaResumen[] }) {
  const totalPendiente = filas.reduce((s, f) => s + (f.entregado - f.cobrado), 0);
  return (
    <section className="flex flex-col gap-3">
      <div className="bg-white rounded-xl p-4 border border-masa-100">
        <p className="text-sm text-gray-500">Pendiente de cobro hoy (todos)</p>
        <p className="text-2xl font-bold text-masa-700">{totalPendiente.toFixed(2)} €</p>
      </div>
      {filas.length === 0 && <p className="text-sm text-gray-500">Todavía no hay entregas registradas hoy.</p>}
      {filas.map((f) => {
        const pendiente = f.entregado - f.cobrado;
        return (
          <div key={f.repartidor_id} className="bg-white rounded-xl p-4 border border-masa-100 flex justify-between items-center">
            <div>
              <p className="font-semibold">{f.nombre}</p>
              <p className="text-xs text-gray-500">
                Entregado {f.entregado.toFixed(2)} € · Cobrado {f.cobrado.toFixed(2)} €
              </p>
            </div>
            <span className={`text-sm font-bold ${pendiente > 0.001 ? "text-amber-600" : "text-green-600"}`}>
              {pendiente > 0.001 ? `${pendiente.toFixed(2)} € pdte.` : "Al día"}
            </span>
          </div>
        );
      })}
    </section>
  );
}

function TabInventario({
  repartidores,
  productos,
  supabase,
  onGuardado,
}: {
  repartidores: Repartidor[];
  productos: Producto[];
  supabase: ReturnType<typeof createClient>;
  onGuardado: () => void;
}) {
  const [repartidorId, setRepartidorId] = useState(repartidores[0]?.id ?? "");
  const [cantidades, setCantidades] = useState<Record<string, number>>({});
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    if (!repartidorId) return;
    setGuardando(true);
    const filas = Object.entries(cantidades)
      .filter(([, cantidad]) => cantidad > 0)
      .map(([producto_id, cantidad_cargada]) => ({
        fecha: hoy(),
        repartidor_id: repartidorId,
        producto_id,
        cantidad_cargada,
      }));
    if (filas.length > 0) {
      await supabase.from("inventario_diario").upsert(filas, { onConflict: "fecha,repartidor_id,producto_id" });
    }
    setGuardando(false);
    onGuardado();
  }

  if (repartidores.length === 0) {
    return <p className="text-sm text-gray-500">Da de alta al menos un repartidor antes de cargar inventario.</p>;
  }

  return (
    <section className="flex flex-col gap-4">
      <div>
        <label className="text-sm text-gray-600">Repartidor</label>
        <select
          value={repartidorId}
          onChange={(e) => setRepartidorId(e.target.value)}
          className="w-full mt-1 rounded-lg border border-masa-100 p-3"
        >
          {repartidores.map((r) => (
            <option key={r.id} value={r.id}>
              {r.nombre}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-3">
        {productos.map((p) => (
          <div key={p.id} className="flex items-center justify-between bg-white rounded-xl p-3 border border-masa-100">
            <span>{p.nombre}</span>
            <input
              type="number"
              min={0}
              value={cantidades[p.id] ?? ""}
              onChange={(e) => setCantidades((c) => ({ ...c, [p.id]: Number(e.target.value) }))}
              placeholder="0"
              className="w-24 rounded-lg border border-masa-100 p-2 text-right"
            />
          </div>
        ))}
      </div>

      <button disabled={guardando} onClick={guardar} className="btn-touch bg-masa-700 text-white disabled:opacity-50">
        {guardando ? "Guardando…" : "Guardar carga del día"}
      </button>
    </section>
  );
}

function TabRepartidores({
  repartidores,
  onAlta,
}: {
  repartidores: Repartidor[];
  onAlta: (nombre: string, telefono: string, pin: string) => Promise<boolean>;
}) {
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [pin, setPin] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function crear() {
    setGuardando(true);
    const ok = await onAlta(nombre, telefono, pin);
    setGuardando(false);
    if (ok) {
      setNombre("");
      setTelefono("");
      setPin("");
    }
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 bg-white rounded-xl p-4 border border-masa-100">
        <p className="text-sm font-semibold">Dar de alta un repartidor</p>
        <input placeholder="Nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} className="rounded-lg border border-masa-100 p-3" />
        <input placeholder="Teléfono (opcional)" value={telefono} onChange={(e) => setTelefono(e.target.value)} className="rounded-lg border border-masa-100 p-3" />
        <input
          placeholder="PIN de 6 dígitos"
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
          className="rounded-lg border border-masa-100 p-3"
        />
        <button
          disabled={guardando || !nombre || pin.length !== 6}
          onClick={crear}
          className="btn-touch bg-masa-700 text-white disabled:opacity-50"
        >
          {guardando ? "Creando…" : "Crear acceso"}
        </button>
      </div>

      {repartidores.map((r) => (
        <div key={r.id} className="bg-white rounded-xl p-3 border border-masa-100 flex justify-between">
          <span>{r.nombre}</span>
          <span className="text-xs text-gray-400">{r.activo ? "Activo" : "Inactivo"}</span>
        </div>
      ))}
    </section>
  );
}

function TabClientes({
  clientes,
  repartidores,
  onAlta,
}: {
  clientes: Cliente[];
  repartidores: Repartidor[];
  onAlta: (datos: Partial<Cliente>) => Promise<boolean>;
}) {
  const [nombre, setNombre] = useState("");
  const [tipo, setTipo] = useState("bar");
  const [repartidorHabitual, setRepartidorHabitual] = useState("");
  const [puntoVenta, setPuntoVenta] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function crear() {
    setGuardando(true);
    const ok = await onAlta({
      nombre,
      tipo_entidad: tipo,
      repartidor_habitual_id: repartidorHabitual || null,
      punto_venta_referencia: puntoVenta || null,
    });
    setGuardando(false);
    if (ok) {
      setNombre("");
      setPuntoVenta("");
    }
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 bg-white rounded-xl p-4 border border-masa-100">
        <p className="text-sm font-semibold">Dar de alta un cliente</p>
        <input placeholder="Nombre (ej. Bar Los Álamos)" value={nombre} onChange={(e) => setNombre(e.target.value)} className="rounded-lg border border-masa-100 p-3" />
        <select value={tipo} onChange={(e) => setTipo(e.target.value)} className="rounded-lg border border-masa-100 p-3">
          <option value="bar">Bar</option>
          <option value="restaurante">Restaurante</option>
          <option value="otro">Otro</option>
        </select>
        <select value={repartidorHabitual} onChange={(e) => setRepartidorHabitual(e.target.value)} className="rounded-lg border border-masa-100 p-3">
          <option value="">Repartidor habitual (opcional)</option>
          {repartidores.map((r) => (
            <option key={r.id} value={r.id}>
              {r.nombre}
            </option>
          ))}
        </select>
        <input
          placeholder="Punto de venta cercano donde puede pagar (opcional)"
          value={puntoVenta}
          onChange={(e) => setPuntoVenta(e.target.value)}
          className="rounded-lg border border-masa-100 p-3"
        />
        <button disabled={guardando || !nombre} onClick={crear} className="btn-touch bg-masa-700 text-white disabled:opacity-50">
          {guardando ? "Creando…" : "Crear cliente"}
        </button>
      </div>

      {clientes.map((c) => (
        <div key={c.id} className="bg-white rounded-xl p-3 border border-masa-100">
          <p className="font-medium">{c.nombre}</p>
          <p className="text-xs text-gray-400">{c.tipo_entidad}</p>
        </div>
      ))}
    </section>
  );
}

function TabProductos({
  productos,
  onAlta,
}: {
  productos: Producto[];
  onAlta: (datos: Partial<Producto>) => Promise<boolean>;
}) {
  const [nombre, setNombre] = useState("");
  const [precio, setPrecio] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function crear() {
    setGuardando(true);
    const ok = await onAlta({ nombre, unidad: "unidad", precio_actual: Number(precio) || 0 });
    setGuardando(false);
    if (ok) {
      setNombre("");
      setPrecio("");
    }
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 bg-white rounded-xl p-4 border border-masa-100">
        <p className="text-sm font-semibold">Dar de alta un producto</p>
        <input placeholder="Nombre (ej. Barra de pan)" value={nombre} onChange={(e) => setNombre(e.target.value)} className="rounded-lg border border-masa-100 p-3" />
        <input
          placeholder="Precio por unidad (€)"
          type="number"
          step="0.01"
          value={precio}
          onChange={(e) => setPrecio(e.target.value)}
          className="rounded-lg border border-masa-100 p-3"
        />
        <button disabled={guardando || !nombre} onClick={crear} className="btn-touch bg-masa-700 text-white disabled:opacity-50">
          {guardando ? "Creando…" : "Crear producto"}
        </button>
      </div>

      {productos.map((p) => (
        <div key={p.id} className="bg-white rounded-xl p-3 border border-masa-100 flex justify-between">
          <span>{p.nombre}</span>
          <span className="text-sm text-gray-500">{Number(p.precio_actual).toFixed(2)} €/{p.unidad}</span>
        </div>
      ))}
    </section>
  );
}
