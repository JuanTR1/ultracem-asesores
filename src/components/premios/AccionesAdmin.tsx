"use client";

import { useActionState, useState } from "react";
import { cambiarEstadoPremio, gestionarCanje, type EstadoAccion } from "@/app/supervisor/premios/acciones";
import type { EstadoCanje } from "@/lib/calculos/catalogo";

const boton = "inline-flex min-h-10 items-center rounded-control border px-3 text-[14px] font-semibold disabled:opacity-60";
const primario = `${boton} border-azul bg-azul text-white hover:bg-azul-hover`;
const secundario = `${boton} border-borde-fuerte bg-superficie text-tinta hover:border-azul`;
const peligro = `${boton} border-critico-texto bg-superficie text-critico-texto hover:bg-critico-fondo`;

function Mensaje({ e }: { e: EstadoAccion }) {
  if (!e.mensaje) return null;
  return (
    <p role={e.ok ? "status" : "alert"} className={`w-full text-[13px] font-semibold ${e.ok ? "text-ok-texto" : "text-critico-texto"}`}>
      {e.mensaje}
    </p>
  );
}

/** Pausar / activar / eliminar un premio. Eliminar pide confirmación en la misma fila. */
export function AccionesPremio({ id, nombre, estado }: { id: string; nombre: string; estado: "activo" | "pausado" }) {
  const [res, accion, pendiente] = useActionState<EstadoAccion, FormData>(cambiarEstadoPremio, {});
  const [confirmar, setConfirmar] = useState(false);
  return (
    <form action={accion} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      {confirmar ? (
        <>
          <span className="text-[13px] font-semibold">¿Eliminar «{nombre}» del catálogo? Los canjes hechos se conservan.</span>
          <button name="accion" value="eliminar" disabled={pendiente} className={peligro}>
            {pendiente ? "Eliminando…" : "Sí, eliminar"}
          </button>
          <button type="button" onClick={() => setConfirmar(false)} className={secundario}>
            Cancelar
          </button>
        </>
      ) : (
        <>
          <button name="accion" value={estado === "activo" ? "pausar" : "activar"} disabled={pendiente} className={secundario}>
            {estado === "activo" ? "Pausar" : "Activar"}
          </button>
          <button type="button" onClick={() => setConfirmar(true)} className={peligro} aria-label={`Eliminar ${nombre}`}>
            Eliminar
          </button>
        </>
      )}
      <Mensaje e={res} />
    </form>
  );
}

/** Acciones de la bandeja de canjes según su estado. Rechazar pide el motivo en la página. */
export function AccionesCanje({ id, estado, premio }: { id: string; estado: EstadoCanje; premio: string }) {
  const [res, accion, pendiente] = useActionState<EstadoAccion, FormData>(gestionarCanje, {});
  const [rechazando, setRechazando] = useState(false);
  if (estado === "entregado" || estado === "rechazado") return res.mensaje ? <Mensaje e={res} /> : null;
  return (
    <form action={accion} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      {rechazando ? (
        <>
          <label className="w-full text-[13px] font-semibold">
            Motivo del rechazo (lo verá el asesor)
            <input name="motivo" required minLength={3} maxLength={300} className="mt-1 block min-h-10 w-full rounded-control border border-borde-fuerte px-2 text-[15px]" />
          </label>
          <button name="accion" value="rechazar" disabled={pendiente} className={peligro}>
            {pendiente ? "Guardando…" : "Rechazar y devolver puntos"}
          </button>
          <button type="button" onClick={() => setRechazando(false)} className={secundario}>
            Cancelar
          </button>
        </>
      ) : (
        <>
          {estado === "en_revision" && (
            <button name="accion" value="aprobar" disabled={pendiente} className={primario} aria-label={`Aprobar canje de ${premio}`}>
              Aprobar
            </button>
          )}
          {estado === "aprobado" && (
            <button name="accion" value="entregar" disabled={pendiente} className={primario} aria-label={`Marcar entregado ${premio}`}>
              Marcar entregado
            </button>
          )}
          <button type="button" onClick={() => setRechazando(true)} className={peligro} aria-label={`Rechazar canje de ${premio}`}>
            Rechazar
          </button>
        </>
      )}
      <Mensaje e={res} />
    </form>
  );
}
