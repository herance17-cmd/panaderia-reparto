"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { iniciarSesionAdmin } from "@/lib/supabase/auth";

export default function LoginAdminPage() {
  const router = useRouter();
  const [modo, setModo] = useState<"entrar" | "crear">("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function entrar() {
    setCargando(true);
    setError(null);
    const { error } = await iniciarSesionAdmin(email, password);
    setCargando(false);
    if (error) {
      setError("Email o contraseña incorrectos.");
      return;
    }
    router.push("/admin");
  }

  async function crearPrimerAdmin() {
    setCargando(true);
    setError(null);
    const supabase = createClient();

    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({ email, password });
    if (signUpError || !signUpData.user) {
      setCargando(false);
      setError(signUpError?.message ?? "No se pudo crear la cuenta.");
      return;
    }

    // Esta fila solo se puede crear si todavía no existe NINGÚN admin
    // (política de "bootstrap" en la base de datos). Si ya hay uno,
    // esto falla a propósito.
    const { error: insertError } = await supabase.from("admins").insert({
      nombre: nombre.trim() || email,
      auth_user_id: signUpData.user.id,
    });

    setCargando(false);

    if (insertError) {
      // Mostramos el motivo real (código + mensaje de Postgres/Supabase) en
      // vez de un mensaje genérico, para poder diagnosticar sin DevTools.
      const yaExisteAdmin = insertError.code === "42501" || insertError.code === "PGRST301";
      setError(
        yaExisteAdmin
          ? "Ya existe un administrador para este proyecto. Pide a esa persona que te dé acceso, o inicia sesión si ya la creaste."
          : `No se pudo crear el admin (código ${insertError.code ?? "?"}): ${insertError.message}${
              insertError.details ? " — " + insertError.details : ""
            }${insertError.hint ? " — pista: " + insertError.hint : ""}`
      );
      return;
    }

    router.push("/admin");
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-6 p-6">
      <h1 className="text-lg font-bold text-masa-700">
        {modo === "entrar" ? "Acceso admin" : "Crear el primer acceso de admin"}
      </h1>

      <div className="flex flex-col gap-3 w-full max-w-xs">
        {modo === "crear" && (
          <input
            type="text"
            placeholder="Tu nombre"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="rounded-lg border border-masa-100 p-3"
          />
        )}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="rounded-lg border border-masa-100 p-3"
        />
        <input
          type="password"
          placeholder="Contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded-lg border border-masa-100 p-3"
        />

        {error && <p className="text-sm text-red-600">{error}</p>}

        {modo === "entrar" ? (
          <button
            disabled={cargando}
            onClick={entrar}
            className="btn-touch bg-masa-700 text-white disabled:opacity-50"
          >
            {cargando ? "Entrando…" : "Entrar"}
          </button>
        ) : (
          <button
            disabled={cargando}
            onClick={crearPrimerAdmin}
            className="btn-touch bg-masa-700 text-white disabled:opacity-50"
          >
            {cargando ? "Creando…" : "Crear acceso"}
          </button>
        )}

        <button
          onClick={() => {
            setModo(modo === "entrar" ? "crear" : "entrar");
            setError(null);
          }}
          className="text-sm text-gray-500 mt-2"
        >
          {modo === "entrar" ? "¿Primera vez? Crear el primer acceso de admin" : "← Ya tengo cuenta, entrar"}
        </button>
      </div>
    </main>
  );
}
