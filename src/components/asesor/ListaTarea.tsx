"use client";

import { useActionState, useState } from "react";
import { marcarSugerencia, type EstadoMarcar } from "@/app/asesor/[codigo]/acciones";
import { ETIQUETA_RESULTADO, PUNTOS, RESULTADOS, type ResultadoSugerencia } from "@/lib/calculos/gamificacion";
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

/** Resultado sugerido según el tipo de acción (el asesor puede cambiarlo o no marcar ninguno). */
const SUGERIDO: Partial<Record<TipoAccion, ResultadoSugerencia>> = { recuperar: "recuperado", nuevo: "nuevo", subir_pedido: "subir_pedido", municipio_sin_compra: "municipio_nuevo" };

function Item({ it, puedeMarcar }: { it: ItemVista; puedeMarcar: boolean }) {
  const [estado, accion, guardando] = useActionState<EstadoMarcar, FormData>(marcarSugerencia, {});
  const [resultado, setResultado] = useState<string>("");
  const hecha = it.estado === "hecha";
  const extra = resultado ? PUNTOS[resultado as ResultadoSugerencia] : 0;

  return (
    <li className={`rounded-tarjeta border p-3.5 ${hecha ? "border-transparent bg-azul-100" : "border-borde bg-superficie"}`}>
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
        <p className="mt-2 flex items-center gap-1.5 text-[15px] font-semibold text-azul">
          <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M3 8.5l3 3 7-7" /></svg>
          Hecha{it.resultado && it.resultado in ETIQUETA_RESULTADO ? ` · ${ETIQUETA_RESULTADO[it.resultado as ResultadoSugerencia]}` : ""}
        </p>
      ) : puedeMarcar ? (
        <form action={accion} className="mt-2.5 flex flex-col gap-2.5">
          <input type="hidden" name="item" value={it.id} />
          <fieldset disabled={guardando}>
            <legend className="mb-1.5 text-sm text-texto-2">¿Qué lograste? (opcional, suma puntos extra)</legend>
            <div className="flex flex-wrap gap-2">
              {RESULTADOS.map((r) => (
                <label
                  key={r}
                  className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-sm font-semibold has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-azul ${
                    resultado === r ? "border-azul bg-azul-100 text-azul" : "border-borde bg-superficie"
                  }`}
                >
                  <input
                    type="radio"
                    name="resultado"
                    value={r}
                    checked={resultado === r}
                    onChange={() => setResultado(r)}
                    onClick={() => resultado === r && setResultado("")}
                    className="sr-only"
                  />
                  {ETIQUETA_RESULTADO[r]} <span className="text-texto-2">+{PUNTOS[r]}</span>
                  {SUGERIDO[it.tipo_accion] === r && resultado !== r && <span className="sr-only"> (sugerido)</span>}
                </label>
              ))}
            </div>
            {resultado === "" && <input type="hidden" name="resultado" value="" />}
          </fieldset>
          <button
            type="submit"
            disabled={guardando}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-control bg-amarillo px-5 text-[16px] font-bold text-tinta hover:bg-amarillo-borde disabled:cursor-not-allowed disabled:bg-pista disabled:text-texto-2"
          >
            {guardando && <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-tinta/30 border-t-tinta" />}
            {guardando ? "Guardando…" : `Marcar como hecha · +${PUNTOS.sugerencia_hecha + extra} pts`}
          </button>
          {estado.ok === false && estado.mensaje && !guardando && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-control bg-critico-fondo px-3 py-2">
              <span className="text-[15px] font-semibold text-critico-texto">{estado.mensaje}</span>
              {/* Reintenta el mismo envío (mismo ítem y resultado); la sugerencia sigue pendiente. */}
              <button type="submit" className="inline-flex min-h-11 items-center rounded-control bg-azul px-4 font-semibold text-white hover:bg-azul-hover">
                Reintentar
              </button>
            </div>
          )}
        </form>
      ) : (
        <p className="mt-2 text-sm text-texto-2">Pendiente. Solo el asesor puede marcarla como hecha.</p>
      )}
      {estado.mensaje && !guardando && (estado.ok || hecha || !puedeMarcar) && (
        <p role={estado.ok ? "status" : "alert"} className={`mt-2 rounded-control px-3 py-2 text-[15px] font-semibold ${estado.ok ? "bg-amarillo-100 text-tinta" : "bg-critico-fondo text-critico-texto"}`}>
          {estado.mensaje}
        </p>
      )}
    </li>
  );
}

export function ListaTarea({ items, puedeMarcar }: { items: ItemVista[]; puedeMarcar: boolean }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {items.map((it) => (
        <Item key={it.id} it={it} puedeMarcar={puedeMarcar} />
      ))}
    </ul>
  );
}
