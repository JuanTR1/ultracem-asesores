"use client";

import { useActionState, useState } from "react";
import { registrarVisitaExtra, type EstadoVisitaExtra } from "@/app/asesor/[codigo]/clientes/acciones";
import { Celebracion, type PasoCelebracion } from "@/components/animaciones/Celebracion";
import { Confeti } from "@/components/animaciones/Confeti";
import { CargaCemi } from "@/components/CargaCemi";
import { MAX_VISITAS_EXTRA_DIA, PUNTOS_VISITA_EXTRA, TEXTO_MOTIVO, type MotivoNoElegible } from "@/lib/calculos/visitas-extra";

/**
 * Resumen de las visitas extra de hoy en el encabezado de «Mis clientes» (B29, D-55):
 * tres casillas que se llenan y la explicación corta.
 */
export function ResumenVisitasExtra({ hechas }: { hechas: number }) {
  const completas = hechas >= MAX_VISITAS_EXTRA_DIA;
  return (
    <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-control bg-fondo px-3 py-2 text-[14px]" aria-live="polite">
      <span className="flex items-center gap-1" aria-label={`Visitas extra de hoy: ${hechas} de ${MAX_VISITAS_EXTRA_DIA}`}>
        {Array.from({ length: MAX_VISITAS_EXTRA_DIA }, (_, k) => (
          <span key={k} aria-hidden="true" className={`grid size-6 place-items-center rounded-full text-[12px] font-bold ${k < hechas ? "bg-amarillo text-[#14213d]" : "border border-borde-fuerte text-texto-2"}`}>
            {k < hechas ? "✓" : k + 1}
          </span>
        ))}
      </span>
      <span>
        <strong>Visitas extra:</strong> {completas ? `las ${MAX_VISITAS_EXTRA_DIA} de hoy listas.` : `${hechas} de ${MAX_VISITAS_EXTRA_DIA} hoy · +${PUNTOS_VISITA_EXTRA} pts cada una.`}
        <span className="block text-texto-2">Clientes en riesgo, en seguimiento o potenciales que no estén en tu tarea de hoy.</span>
      </span>
    </div>
  );
}

/**
 * Botón «Visita extra · +5 pts» dentro del detalle de un cliente. Si no aplica, dice por qué. Los
 * puntos y las reglas las decide el servidor (el formulario solo manda el id del cliente).
 */
export function BotonVisitaExtra({ clienteId, elegible, motivo }: { clienteId: string; elegible: boolean; motivo: MotivoNoElegible | null }) {
  const [estado, accion, guardando] = useActionState<EstadoVisitaExtra, FormData>(registrarVisitaExtra, {});
  const [cerrada, setCerrada] = useState<EstadoVisitaExtra | null>(null);
  const hecha = estado.ok === true && (estado.puntos ?? 0) > 0;
  const pasos: PasoCelebracion[] = [];
  if (hecha && cerrada !== estado && estado.nivelOrden && estado.nivelNuevo) {
    pasos.push({ tipo: "nivel", orden: estado.nivelOrden, nombre: estado.nivelNuevo, premio: estado.premio ?? null });
  }

  if (hecha) {
    return (
      <div className="relative mt-3 overflow-hidden rounded-control bg-azul-100 px-3 py-2.5 an-hecha">
        <Confeti />
        <p className="flex flex-wrap items-center gap-2 text-[15px] font-semibold">
          <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" className="text-ok-texto">
            <path d="M3 8.5l3 3 7-7" />
          </svg>
          Visita extra registrada
          <span className="an-pts !my-0 text-[15px]">+{estado.puntos} pts</span>
        </p>
        <p className="text-sm text-texto-2">
          {estado.hechas != null && `Llevas ${estado.hechas} de ${MAX_VISITAS_EXTRA_DIA} visitas extra hoy.`}
          {estado.nivelNuevo && ` ¡Subiste a ${estado.nivelNuevo}!`}
        </p>
        {pasos.length > 0 && <Celebracion pasos={pasos} onCerrar={() => setCerrada(estado)} />}
      </div>
    );
  }
  if (!elegible) {
    return <p className="mt-3 rounded-control bg-fondo px-3 py-2 text-sm text-texto-2">{motivo ? TEXTO_MOTIVO[motivo] : ""}</p>;
  }
  return (
    <form action={accion} className="mt-3 flex flex-col gap-2">
      <input type="hidden" name="cliente" value={clienteId} />
      <button
        type="submit"
        disabled={guardando}
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-control bg-azul px-4 text-[15px] font-bold text-white hover:bg-azul-hover disabled:cursor-not-allowed disabled:bg-pista ${guardando ? "an-vaciado" : "disabled:text-texto-2"}`}
      >
        {guardando ? <CargaCemi variante={3} tamano="boton" mensajes={["Registrando tu visita…", "Sumando tus puntos…"]} /> : `Visita extra · +${PUNTOS_VISITA_EXTRA} pts`}
      </button>
      <p className="text-sm text-texto-2">Cuenta como visita extra de hoy, fuera de tu tarea diaria. Una por cliente a la semana.</p>
      {estado.ok === false && estado.mensaje && !guardando && (
        <div role="alert" className="rounded-control bg-critico-fondo px-3 py-2 text-[15px] font-semibold text-critico-texto">
          {estado.mensaje}
        </div>
      )}
    </form>
  );
}
