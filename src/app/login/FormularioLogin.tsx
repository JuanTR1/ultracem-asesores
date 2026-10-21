"use client";

import { useActionState, useState } from "react";
import { validarLogin, type ErroresLogin } from "@/lib/validacion/login";
import { iniciarSesion, type EstadoLogin } from "./acciones";

const inicial: EstadoLogin = {};

export function FormularioLogin({ deshabilitado }: { deshabilitado: boolean }) {
  const [estado, accion, enviando] = useActionState(iniciarSesion, inicial);
  const [erroresCliente, setErroresCliente] = useState<ErroresLogin | null>(null);
  const errores = erroresCliente ?? estado.errores ?? {};

  // Validación en el navegador; el servidor vuelve a validar en iniciarSesion.
  function alEnviar(e: React.FormEvent<HTMLFormElement>) {
    const datos = new FormData(e.currentTarget);
    const v = validarLogin(datos.get("email"), datos.get("password"));
    if (!v.ok) {
      e.preventDefault();
      setErroresCliente(v.errores);
      return;
    }
    setErroresCliente(null);
  }

  const campo =
    "min-h-12 w-full rounded-control border border-borde-fuerte bg-superficie px-3 text-base font-normal text-tinta placeholder:text-texto-2 disabled:bg-pista aria-[invalid=true]:border-critico-texto";

  return (
    <form action={accion} onSubmit={alEnviar} noValidate className="mt-5 flex flex-col gap-4" aria-busy={enviando}>
      <fieldset disabled={deshabilitado || enviando} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-[15px] font-semibold">
          Correo
          <input
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="nombre@empresa.com"
            defaultValue={estado.email ?? ""}
            aria-invalid={Boolean(errores.email)}
            aria-describedby={errores.email ? "error-email" : undefined}
            className={campo}
          />
          {errores.email && (
            <span id="error-email" className="text-sm font-medium text-critico-texto">
              {errores.email}
            </span>
          )}
        </label>
        <label className="flex flex-col gap-1 text-[15px] font-semibold">
          Contraseña
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            aria-invalid={Boolean(errores.password)}
            aria-describedby={errores.password ? "error-password" : undefined}
            className={campo}
          />
          {errores.password && (
            <span id="error-password" className="text-sm font-medium text-critico-texto">
              {errores.password}
            </span>
          )}
        </label>
      </fieldset>

      {estado.mensaje && !erroresCliente && (
        <p role="alert" className="rounded-control bg-critico-fondo px-3 py-2 text-[15px] font-medium text-critico-texto">
          {estado.mensaje}
        </p>
      )}

      <button
        type="submit"
        disabled={deshabilitado || enviando}
        className="flex min-h-[52px] items-center justify-center gap-2 rounded-control bg-azul px-4 text-[17px] font-bold text-white hover:bg-azul-hover disabled:cursor-not-allowed disabled:bg-pista disabled:text-texto-2"
      >
        {enviando && (
          <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
        )}
        {enviando ? "Entrando…" : "Entrar"}
      </button>
      {deshabilitado && (
        <p className="text-sm text-texto-2">El inicio de sesión se activa cuando el equipo conecte la base de datos.</p>
      )}
    </form>
  );
}
