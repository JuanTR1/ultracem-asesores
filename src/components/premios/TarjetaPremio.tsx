"use client";

import { useActionState, useRef, useState } from "react";
import { canjearPremio, type EstadoCanjeForm } from "@/app/asesor/[codigo]/canjear/acciones";
import type { MotivoBloqueo } from "@/lib/calculos/catalogo";
import { CargaCemi } from "@/components/CargaCemi";
import { formatoNumero } from "@/lib/formato";
import { IlustracionPremio } from "./Ilustraciones";

export type VistaPremio = {
  id: string;
  nombre: string;
  descripcion: string;
  tipo: string;
  puntos: number;
  limite: string;
  cupoRestante: number | null;
  ilustracion: string | null;
  imagenUrl: string | null;
  aliadoPorConfirmar: boolean;
  motivo: MotivoBloqueo | null;
  faltanPuntos: number;
  nivelRequerido: string;
};

function Candado() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3.5" y="7" width="9" height="7" rx="1.5" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
    </svg>
  );
}

/** Imagen del premio: la foto subida o la ilustración de la galería. */
export function ImagenPremio({ p, apagada = false }: { p: Pick<VistaPremio, "ilustracion" | "imagenUrl" | "nombre">; apagada?: boolean }) {
  const clase = `h-full w-full object-cover transition-transform duration-200 group-hover:scale-105 ${apagada ? "opacity-55 grayscale" : ""}`;
  // eslint-disable-next-line @next/next/no-img-element -- foto del bucket público «premios» (tamaño ya limitado a 2 MB)
  if (p.imagenUrl) return <img src={p.imagenUrl} alt="" loading="lazy" className={clase} />;
  return <IlustracionPremio clave={p.ilustracion} className={clase} />;
}

const ESTADO: Record<MotivoBloqueo, (p: VistaPremio) => string> = {
  pausado: () => "Pausado por ahora",
  nivel: (p) => `Desbloquea en ${p.nivelRequerido}`,
  limite: (p) => `Ya lo canjeaste (límite: ${p.limite})`,
  agotado: () => "Agotado este mes",
  saldo: (p) => `Te faltan ${formatoNumero(p.faltanPuntos)} puntos`,
};

/**
 * Tarjeta del catálogo (D-34, D-35): visual, con estados bloqueado por nivel (candado), agotado,
 * límite alcanzado y saldo insuficiente. «Canjear» pide confirmación en la misma tarjeta.
 */
export function TarjetaPremio({ p, saldo, puedeCanjear }: { p: VistaPremio; saldo: number; puedeCanjear: boolean }) {
  const [confirmando, setConfirmando] = useState(false);
  // Un solo envío a la vez (QA_B14 D-1): el botón deshabilitado llega un render tarde, así que un
  // triple clic rápido podía encolar varios canjes de un premio con límite 2/mes. El candado se
  // toma al enviar y se suelta cuando la acción termina.
  const enviando = useRef(false);
  const [estado, accion, pendiente] = useActionState<EstadoCanjeForm, FormData>(async (previo, datos) => {
    try {
      return await canjearPremio(previo, datos);
    } finally {
      enviando.current = false;
    }
  }, {});
  const bloqueada = p.motivo === "nivel";
  const disponible = p.motivo === null;
  const tituloId = `premio-${p.id}`;

  return (
    <li className="group flex">
      <article
        aria-labelledby={tituloId}
        className={`flex w-full flex-col overflow-hidden rounded-tarjeta border bg-superficie transition duration-200 hover:-translate-y-0.5 hover:shadow-md focus-within:shadow-md ${
          disponible ? "border-borde hover:border-azul" : "border-borde"
        }`}
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-fondo">
          <ImagenPremio p={p} apagada={bloqueada} />
          {bloqueada && (
            <span className="absolute inset-x-2 bottom-2 inline-flex items-center justify-center gap-1.5 rounded-full bg-tinta/85 px-2 py-1 text-[12px] font-bold text-white">
              <Candado />
              Nivel requerido
            </span>
          )}
          {p.aliadoPorConfirmar && (
            <span className="absolute left-2 top-2 rounded-full bg-superficie/95 px-2 py-0.5 text-[11px] font-semibold text-texto-2">Aliado por confirmar</span>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-1 p-3">
          <p className="text-[12px] font-semibold uppercase tracking-wide text-texto-2">{p.tipo}</p>
          <h3 id={tituloId} className="font-texto text-[16px] font-bold leading-snug">
            {p.nombre}
          </h3>
          <p className="inline-flex items-center gap-1 text-[17px] font-bold text-puntos-texto tabular-nums">
            <span aria-hidden="true">★</span>
            {formatoNumero(p.puntos)} <span className="text-[13px] font-semibold">pts</span>
          </p>
          <p className="text-[13px] text-texto-2">
            {p.limite}
            {p.cupoRestante !== null && ` · quedan ${p.cupoRestante} este mes`}
          </p>
          <div className="mt-auto pt-2">
            {!disponible ? (
              <p className={`flex min-h-10 items-center gap-1.5 rounded-control px-2.5 text-[13px] font-semibold ${bloqueada ? "bg-pista text-tinta" : "bg-fondo text-texto-2"}`}>
                {bloqueada && <Candado />}
                {ESTADO[p.motivo!](p)}
              </p>
            ) : !puedeCanjear ? (
              <p className="text-[13px] text-texto-2">Disponible para este asesor.</p>
            ) : estado.ok ? (
              <p role="status" className="rounded-control bg-ok-fondo px-2.5 py-2 text-[13px] font-semibold text-ok-texto">
                {estado.mensaje} Míralo en «Mis canjes».
              </p>
            ) : confirmando ? (
              <form
                action={accion}
                onSubmit={(e) => {
                  if (enviando.current) e.preventDefault();
                  else enviando.current = true;
                }}
                className="flex flex-col gap-2 rounded-control border border-azul bg-azul-100 p-2.5"
              >
                <input type="hidden" name="premio" value={p.id} />
                <p className="text-[13px]">
                  ¿Canjear por <strong>{formatoNumero(p.puntos)} puntos</strong>? Te quedarían <strong className="tabular-nums">{formatoNumero(saldo - p.puntos)}</strong>. Tu nivel no cambia.
                </p>
                <button
                  type="submit"
                  disabled={pendiente}
                  className="min-h-12 rounded-control bg-azul px-3 font-semibold text-white hover:bg-azul-hover disabled:cursor-wait"
                >
                  {pendiente ? <CargaCemi variante={3} tamano="boton" sobre="azul" mensajes={["Canjeando…", "Apartando tu premio…"]} /> : "Sí, canjear"}
                </button>
                <button type="button" disabled={pendiente} onClick={() => setConfirmando(false)} className="min-h-11 rounded-control border border-borde-fuerte bg-superficie px-3 font-semibold">
                  Cancelar
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmando(true)}
                className="min-h-11 w-full rounded-control bg-azul px-3 font-semibold text-white hover:bg-azul-hover"
              >
                Canjear
              </button>
            )}
            {estado.ok === false && estado.mensaje && (
              <p role="alert" className="mt-2 rounded-control bg-critico-fondo px-2.5 py-2 text-[13px] font-semibold text-critico-texto">
                {estado.mensaje}
              </p>
            )}
          </div>
        </div>
      </article>
    </li>
  );
}
