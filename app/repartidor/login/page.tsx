"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { iniciarSesionRepartidor } from "@/lib/supabase/auth";

interface RepartidorLogin {
  id: string;
  nombre: string;
}

export default function LoginRepartidorPage() {
  const router = useRouter();
  const [repartidores, setRepartidores] = useState<RepartidorLogin[]>([]);
  const [cargando, setCargando] = useState(true);
  const [seleccionado, setSeleccionado] = useState<RepartidorLogin | null>(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [entrando, setEntrando] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("repartidores_login")
      .select("id, nombre")
      .order("nombre")
      .then(({ data, error }) => {
        if (error) setError("No se pudo cargar la lista de repartidores.");
        setRepartidores(data ?? []);
        setCargando(false);
      });
  }, []);

  async function intentarEntrar(pinCompleto: string) {
    if (!seleccionado) return;
    setEntrando(true);
    setError(null);
    const { error } = await iniciarSesionRepartidor(seleccionado.id, pinCompleto);
    if (error) {
      setError("PIN incorrecto. Inténtalo de nuevo.");
      setPin("");
      setEntrando(false);
      return;
    }
    router.push("/repartidor");
  }

  function tocarDigito(d: string) {
    if (entrando) return;
    const nuevo = (pin + d).slice(0, 6);
    setPin(nuevo);
    if (nuevo.length === 6) intentarEntrar(nuevo);
  }

  function borrar() {
    setPin((p) => p.slice(0, -1));
  }

  if (cargando) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Cargando…</p>
      </main>
    );
  }

  if (!seleccionado) {
    return (
      <main className="min-h-screen p-6 max-w-md mx-auto flex flex-col gap-4">
        <h1 className="text-lg font-bold text-masa-700 text-center mb-2">¿Quién eres?</h1>
        {error && <p className="text-sm text-red-600 text-center">{error}</p>}
        {repartidores.length === 0 && (
          <p className="text-sm text-gray-500 text-center">
            Todavía no hay repartidores dados de alta. Pide al admin que te cree el acceso.
          </p>
        )}
        {repartidores.map((r) => (
          <button
            key={r.id}
            onClick={() => setSeleccionado(r)}
            className="btn-touch bg-white border border-masa-100 text-masa-700"
          >
            {r.nombre}
          </button>
        ))}
      </main>
    );
  }

  return (
    <main className="min-h-screen p-6 max-w-sm mx-auto flex flex-col items-center gap-6">
      <div className="text-center">
        <p className="text-sm text-gray-500">Hola,</p>
        <h1 className="text-xl font-bold text-masa-700">{seleccionado.nombre}</h1>
      </div>

      <div className="flex gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className={`w-9 h-9 rounded-full border-2 ${
              i < pin.length ? "bg-masa-700 border-masa-700" : "border-masa-100"
            }`}
          />
        ))}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {entrando && <p className="text-sm text-gray-500">Entrando…</p>}

      <div className="grid grid-cols-3 gap-3 w-full">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => (
          <button
            key={n}
            onClick={() => tocarDigito(n)}
            className="btn-touch bg-white border border-masa-100 text-2xl"
          >
            {n}
          </button>
        ))}
        <button
          onClick={() => {
            setSeleccionado(null);
            setPin("");
            setError(null);
          }}
          className="btn-touch bg-white border border-masa-100 text-sm text-gray-500"
        >
          Cambiar
        </button>
        <button onClick={() => tocarDigito("0")} className="btn-touch bg-white border border-masa-100 text-2xl">
          0
        </button>
        <button onClick={borrar} className="btn-touch bg-white border border-masa-100 text-xl">
          ⌫
        </button>
      </div>
    </main>
  );
}
