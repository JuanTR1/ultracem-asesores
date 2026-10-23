"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { marcarSugerencia } from "@/app/asesor/[codigo]/acciones";
import { canjearPremio } from "@/app/asesor/[codigo]/canjear/acciones";
import { guardarMeta } from "@/app/supervisor/metas/acciones";
import { gestionarCanje } from "@/app/supervisor/premios/acciones";
import { asignarPremio } from "@/app/supervisor/ranking/acciones";
import { Celebracion, type PasoCelebracion } from "@/components/animaciones/Celebracion";
import { avanceMision } from "@/lib/animaciones";
import type { Propuesta } from "@/lib/chat/tipos";

/** Lo que devuelven las acciones; los campos de puntos y nivel solo llegan al completar una misión. */
type Resultado = { ok?: boolean; mensaje?: string; puntos?: number; bono?: string; nivelNuevo?: string | null; nivelOrden?: number | null; premio?: string | null; pendientes?: number | null };
type Accion = (prev: Resultado, formData: FormData) => Promise<Resultado>;

/**
 * Tarjeta de confirmación del chat (D-50). Al confirmar llama a la MISMA acción de servidor que usan
 * las pantallas, con los campos que validó el servidor del chat. Nada se ejecuta sin este clic.
 */
const ACCIONES: Record<Propuesta["tipo"], Accion> = {
  completar_mision: marcarSugerencia as Accion,
  canjear: canjearPremio as Accion,
  entregar_canje: gestionarCanje as Accion,
  editar_meta: guardarMeta as Accion,
  asignar_premio: asignarPremio as Accion,
};

export function TarjetaAccion({ p, alTerminar }: { p: Propuesta; alTerminar?: (mensaje: string, ok: boolean) => void }) {
  const router = useRouter();
  const [res, accion, pendiente] = useActionState<Resultado, FormData>(ACCIONES[p.tipo], {});
  const [cancelada, setCancelada] = useState(false);
  const [celebrada, setCelebrada] = useState(false);

  // Misión completada desde el chat: la misma celebración que en la Tarea (D-39 #2), con la barra del
  // mixer desde el avance que tenía la tarea al proponerla y, si subió de nivel, la escena del nivel.
  const pasos: PasoCelebracion[] = [];
  if (p.tipo === "completar_mision" && res.ok && (res.puntos ?? 0) > 0 && !celebrada) {
    const { desde, hasta } = avanceMision(p.avance.hechas, p.avance.total);
    pasos.push({ tipo: "mision", desde, hasta, puntos: res.puntos ?? 0, bono: res.bono ?? "" });
    if (res.nivelOrden && res.nivelNuevo) pasos.push({ tipo: "nivel", orden: res.nivelOrden, nombre: res.nivelNuevo, premio: res.premio ?? null });
    if (res.pendientes === 0 || (res.pendientes == null && hasta >= 100)) pasos.push({ tipo: "dia" }); // D-53: última misión del día
  }

  useEffect(() => {
    if (!res.mensaje) return;
    if (res.ok) router.refresh(); // encabezado, Tarea, Canjear y panel con los datos nuevos
    alTerminar?.(res.mensaje, Boolean(res.ok));
    // Solo cuando cambia el resultado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [res]);

  const hecha = Boolean(res.ok);
  return (
    <div className={`relative mt-2 rounded-control border-[1.5px] p-3 ${hecha ? "border-ok-texto/40 bg-ok-fondo" : cancelada ? "border-borde bg-fondo opacity-70" : "border-amarillo-borde bg-amarillo-100"}`}>
      {pasos.length > 0 && <Celebracion pasos={pasos} encima onCerrar={() => setCelebrada(true)} />}
      {hecha && (
        <span className="chat-sello" aria-hidden="true">
          HECHO
        </span>
      )}
      <p className="pr-14 text-[15px] font-bold leading-snug">{p.titulo}</p>
      <p className="mt-0.5 text-[13px] text-texto-2">{p.detalle}</p>
      {hecha ? (
        <p role="status" className="mt-2 text-[13px] font-semibold text-ok-texto">
          ✓ {res.mensaje}
        </p>
      ) : cancelada ? (
        <p className="mt-2 text-[13px] text-texto-2">Cancelado. No se hizo ningún cambio.</p>
      ) : (
        <form action={accion} className="mt-2.5 flex flex-wrap items-center gap-2">
          {Object.entries(p.campos).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          {/* Mientras guarda, el botón «se llena de concreto» (D-51). */}
          <button
            type="submit"
            disabled={pendiente}
            className={`min-h-10 rounded-control bg-azul px-4 text-[14px] font-bold text-white hover:bg-azul-hover disabled:opacity-90 ${pendiente ? "chat-llena" : ""}`}
          >
            <span className="relative z-[1]">{pendiente ? "Guardando…" : "Confirmar"}</span>
          </button>
          <button
            type="button"
            disabled={pendiente}
            onClick={() => setCancelada(true)}
            className="min-h-10 rounded-control border border-borde-fuerte bg-superficie px-4 text-[14px] font-semibold text-tinta hover:bg-fondo disabled:opacity-60"
          >
            Cancelar
          </button>
          {res.mensaje && !res.ok && (
            <p role="alert" className="w-full text-[13px] font-semibold text-critico-texto">
              {res.mensaje}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
