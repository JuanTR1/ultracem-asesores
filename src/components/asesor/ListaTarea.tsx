"use client";

import { useActionState, useState } from "react";
import { Celebracion, type PasoCelebracion } from "@/components/animaciones/Celebracion";
import { avanceMision } from "@/lib/animaciones";
import { marcarSugerencia, type EstadoMarcar } from "@/app/asesor/[codigo]/acciones";
import { CargaCemi } from "@/components/CargaCemi";
import { BONO_POR_MISION, ETIQUETA_RESULTADO, puntosMision } from "@/lib/calculos/gamificacion";
import { ETIQUETA_ACCION, type TipoAccion } from "@/lib/tarea/reglas";

export type ItemVista = {
  id: string;
  orden: number;
  tipo_accion: TipoAccion;
  razon: string;
  estado: "pendiente" | "hecha";
  resultado: string | null;
  cliente: string;
  codigoCliente: string | null;
  municipio: string;
  telefono: string | null;
};

function Item({ it, puedeMarcar, hechas, total }: { it: ItemVista; puedeMarcar: boolean; hechas: number; total: number }) {
  const [estado, accion, guardando] = useActionState<EstadoMarcar, FormData>(marcarSugerencia, {});
  // Avance de la tarea al pulsar (para la barra del mixer) y la celebración ya cerrada (D-39).
  const [hechasAlEnviar, setHechasAlEnviar] = useState(hechas);
  const [cerrada, setCerrada] = useState<EstadoMarcar | null>(null);
  const hecha = it.estado === "hecha";
  const recienHecha = estado.ok === true && (estado.puntos ?? 0) > 0;
  const pasos: PasoCelebracion[] = [];
  if (recienHecha && cerrada !== estado) {
    const { desde, hasta } = avanceMision(hechasAlEnviar, total);
    pasos.push({ tipo: "mision", desde, hasta, puntos: estado.puntos ?? 0, bono: estado.bono ?? "" });
    if (estado.nivelOrden && estado.nivelNuevo) pasos.push({ tipo: "nivel", orden: estado.nivelOrden, nombre: estado.nivelNuevo, premio: estado.premio ?? null });
    // D-53: con la última misión del día, Cemi celebra la tarea completa al final. Manda lo que
    // contó el servidor (pendientes = 0); el % de la barra es solo respaldo.
    if (estado.pendientes === 0 || (estado.pendientes == null && hasta >= 100)) pasos.push({ tipo: "dia" });
  }
  // Los puntos dependen del tipo de misión que asignó el sistema, no de lo que declare el asesor (D-37).
  const puntos = puntosMision(it.tipo_accion);
  const bono = ETIQUETA_RESULTADO[BONO_POR_MISION[it.tipo_accion]];

  return (
    <li className={`overflow-hidden rounded-tarjeta border p-3.5 ${hecha ? "border-transparent bg-azul-100" : "border-borde bg-superficie"}`}>
      {/* #8 Cinta «EN OBRA» mientras la misión está pendiente; se rompe y sale al completarla. */}
      {(!hecha || recienHecha) && (
        <div className={`an-precaucion ${hecha || recienHecha ? "retirada" : ""}`} aria-hidden="true">
          <span>
            <b>EN OBRA</b>
          </span>
          <span>
            <b>EN OBRA</b>
          </span>
        </div>
      )}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="text-[17px] font-bold">{it.cliente}</span>
          {it.codigoCliente && <span className="block text-sm font-bold tabular-nums">N.º {it.codigoCliente}</span>}
          <span className="block text-sm text-texto-2">
            {it.municipio} · {it.telefono ? <>Tel. <strong className="whitespace-nowrap tabular-nums text-tinta">{it.telefono}</strong></> : "Teléfono: Sin dato"}
          </span>
        </div>
        <span className="shrink-0 rounded-full bg-pista px-2.5 py-0.5 text-[13px] font-semibold">{ETIQUETA_ACCION[it.tipo_accion]}</span>
      </div>
      <p className="mt-1.5 text-[15px]">{it.razon}</p>
      {hecha ? (
        <p className={`mt-2 flex items-center gap-1.5 text-[15px] font-semibold text-ok-texto ${recienHecha ? "an-hecha" : ""}`}>
          <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M3 8.5l3 3 7-7" /></svg>
          Misión completada
        </p>
      ) : puedeMarcar ? (
        <form action={accion} onSubmit={() => setHechasAlEnviar(hechas)} className="mt-2.5 flex flex-col gap-2.5">
          <input type="hidden" name="item" value={it.id} />
          <p className="text-sm text-texto-2">
            Al completarla sumas <strong className="text-tinta">+{puntos} pts</strong> · {bono}.
          </p>
          <button
            type="submit"
            disabled={guardando}
            // #7 Mientras guarda, el botón se llena de concreto y encima va la carga de bultos (B15).
            className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-control bg-azul px-5 text-[16px] font-bold text-white hover:bg-azul-hover disabled:cursor-not-allowed disabled:bg-pista ${guardando ? "an-vaciado" : "disabled:text-texto-2"}`}
          >
            {guardando ? <CargaCemi variante={3} tamano="boton" mensajes={["Sumando tus puntos…", "Guardando tu misión…"]} /> : `Misión completada · +${puntos} pts`}
          </button>
          {estado.ok === false && estado.mensaje && !guardando && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-control bg-critico-fondo px-3 py-2">
              <span className="text-[15px] font-semibold text-critico-texto">{estado.mensaje}</span>
              {/* Reintenta el mismo envío (mismo ítem); la misión sigue pendiente. */}
              <button type="submit" className="inline-flex min-h-11 items-center rounded-control bg-azul px-4 font-semibold text-white hover:bg-azul-hover">
                Reintentar
              </button>
            </div>
          )}
        </form>
      ) : (
        <p className="mt-2 text-sm text-texto-2">Pendiente. Solo el asesor puede marcarla como hecha.</p>
      )}
      {pasos.length > 0 && <Celebracion pasos={pasos} onCerrar={() => setCerrada(estado)} />}
      {estado.mensaje && !guardando && (estado.ok || hecha || !puedeMarcar) && (
        <p role={estado.ok ? "status" : "alert"} className={`mt-2 rounded-control px-3 py-2 text-[15px] font-semibold ${estado.ok ? "bg-amarillo-100 text-tinta" : "bg-critico-fondo text-critico-texto"}`}>
          {estado.mensaje}
        </p>
      )}
    </li>
  );
}

export function ListaTarea({ items, puedeMarcar }: { items: ItemVista[]; puedeMarcar: boolean }) {
  const hechas = items.filter((i) => i.estado === "hecha").length;
  return (
    <ul className="flex flex-col gap-2.5">
      {items.map((it) => (
        <Item key={it.id} it={it} puedeMarcar={puedeMarcar} hechas={hechas} total={items.length} />
      ))}
    </ul>
  );
}
