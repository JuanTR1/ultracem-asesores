"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { SemaforoAsesor } from "@/components/Semaforo";
import { acotar, dashAnillo, desacelera } from "@/lib/animaciones";
import type { EstadoAsesor } from "@/lib/calculos/asesor";
import { formatoPorcentaje, formatoToneladas } from "@/lib/formato";
import { EscenaCinta } from "./Escenas";

const sinSuscripcion = () => () => {};
const reducido = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function leer(almacen: "local" | "session", clave: string): string | null {
  try {
    return (almacen === "local" ? window.localStorage : window.sessionStorage).getItem(clave);
  } catch {
    return "1"; // sin almacenamiento: se trata como ya visto (no se repite en cada visita)
  }
}
function marcar(almacen: "local" | "session", clave: string) {
  try {
    (almacen === "local" ? window.localStorage : window.sessionStorage).setItem(clave, "1");
  } catch {
    /* sin almacenamiento */
  }
}
/** true solo la primera vez (por sesión o para siempre). En el servidor siempre «ya visto». */
function usePrimeraVez(almacen: "local" | "session", clave: string): boolean {
  const visto = useSyncExternalStore(sinSuscripcion, () => leer(almacen, clave), () => "1");
  const primera = visto === null;
  // Se marca como visto al salir de la página (o al desmontar), no al montar: si se marcara al
  // montar, el render posterior a la hidratación ya leería «visto» y la animación no se vería.
  useEffect(() => {
    if (!primera) return;
    const fin = () => marcar(almacen, clave);
    window.addEventListener("pagehide", fin);
    return () => {
      window.removeEventListener("pagehide", fin);
      fin();
    };
  }, [primera, almacen, clave]);
  return primera;
}

/** #4 Cemi aterriza en la tarjeta azul de Inicio (una vez por sesión). */
export function CemiAterriza({ children }: { children: ReactNode }) {
  const animar = usePrimeraVez("session", "ultracem:cemi-aterrizo");
  return (
    <div className="relative">
      <div className={animar ? "an-aterriza" : undefined}>{children}</div>
      {animar && (
        <>
          <span aria-hidden="true" className="an-polvo-i" />
          <span aria-hidden="true" className="an-polvo-d" />
        </>
      )}
    </div>
  );
}

/** #3 Cinta de inauguración el día que se cumple la meta (una sola vez por asesor y periodo). */
export function CintaMeta({ clave }: { clave: string }) {
  const mostrar = usePrimeraVez("local", `ultracem:cinta-meta:${clave}`);
  if (!mostrar) return null;
  return (
    <section aria-label="Meta cumplida" className="rounded-tarjeta border-2 border-amarillo bg-superficie p-3 text-center">
      <EscenaCinta />
      <p className="an-aparece font-titulo text-[24px] font-bold text-azul">¡Meta cumplida!</p>
      <p className="an-aparece text-[15px] text-texto-2">Inauguraste tu obra del periodo. Cada tonelada extra suma a la meta de Ultracem.</p>
    </section>
  );
}

const CIRC = 2 * Math.PI * 56;

/**
 * #5 Meta como trompo de mixer: el anillo se llena (hasta 100 %) mientras el tambor gira y se
 * detiene en el cumplimiento real; texto en toneladas e insignia con ícono (no solo color).
 */
export function TrompoMeta({ ventasT, metaT, cumplimiento, brechaT, estado, periodo }: { ventasT: number; metaT: number; cumplimiento: number | null; brechaT: number; estado: EstadoAsesor; periodo: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const anillo = useRef<SVGCircleElement>(null);
  const texto = useRef<SVGTextElement>(null);
  const final = cumplimiento ?? 0;
  useEffect(() => {
    const pon = (f: number) => {
      anillo.current?.setAttribute("stroke-dashoffset", dashAnillo(f, CIRC).toFixed(2));
      if (texto.current) texto.current.textContent = formatoPorcentaje(f, 0);
    };
    if (reducido()) return pon(final);
    caja.current?.classList.add("girando");
    let id = 0;
    let inicio: number | null = null;
    const paso = (ts: number) => {
      inicio ??= ts;
      const t = Math.min(1, (ts - inicio) / 1200);
      pon(final * desacelera(t));
      if (t < 1) id = requestAnimationFrame(paso);
      else caja.current?.classList.remove("girando");
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [final]);
  return (
    <div ref={caja} className="an-trompo flex flex-wrap items-center justify-center gap-4">
      <svg viewBox="0 0 140 140" width="140" height="140" role="progressbar" aria-label={`Avance de tu meta ${periodo}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(acotar(final) * 100)}>
        <circle cx="70" cy="70" r="56" fill="none" stroke="var(--concreto-claro)" strokeWidth="14" />
        <circle ref={anillo} cx="70" cy="70" r="56" fill="none" stroke="#FFC20E" strokeWidth="14" strokeLinecap="round" transform="rotate(-90 70 70)" strokeDasharray={CIRC.toFixed(2)} strokeDashoffset={dashAnillo(final, CIRC).toFixed(2)} />
        <g className="an-trompo-tambor">
          <circle cx="70" cy="60" r="22" fill="#0B4A94" />
          <path d="M70,60 a3,3 0 0 1 6,0 a6,6 0 0 1 -12,0 a9,9 0 0 1 18,0 a12,12 0 0 1 -24,0 a15,15 0 0 1 30,0" fill="none" stroke="#FFC20E" strokeWidth="3" strokeLinecap="round" />
        </g>
        <text ref={texto} x="70" y="104" textAnchor="middle" fontWeight="800" fontSize="20" fill="var(--tinta)">
          {formatoPorcentaje(final, 0)}
        </text>
      </svg>
      <div className="flex min-w-0 flex-col items-start gap-1.5">
        <SemaforoAsesor estado={estado} />
        <p className="tabular-nums">
          <strong className="cifra text-[26px] text-azul">{formatoToneladas(ventasT)}</strong> de {formatoToneladas(metaT)}
        </p>
        <p className="font-semibold text-texto-2">{brechaT > 0 ? `Faltan ${formatoToneladas(brechaT)}` : "¡Meta cumplida!"}</p>
      </div>
    </div>
  );
}

/**
 * #9 Filtros con un indicador que se desliza al filtro elegido (colores e íconos de D-27 en el
 * texto de cada filtro). El indicador lo coloca el cliente midiendo el filtro activo.
 */
export function IndicadorFiltro({ claseActiva, children, activo }: { claseActiva: string; children: ReactNode; activo: string }) {
  const pista = useRef<HTMLDivElement>(null);
  const ind = useRef<HTMLSpanElement>(null);
  const primera = useRef(true);
  useLayoutEffect(() => {
    const p = pista.current;
    const i = ind.current;
    if (!p || !i) return;
    // Sigue al filtro activo mientras su ancho crece (el texto se despliega con transición, D-47).
    const colocar = () => {
      const el = p.querySelector<HTMLElement>('[aria-current="true"]');
      if (!el) return;
      i.style.width = `${el.offsetWidth}px`;
      i.style.transform = `translateX(${el.offsetLeft}px)`;
      i.style.opacity = "1";
    };
    if (primera.current) {
      i.style.transition = "none";
      colocar();
      void i.offsetWidth;
      i.style.transition = "";
      primera.current = false;
    } else colocar();
    const ro = new ResizeObserver(colocar);
    p.querySelectorAll<HTMLElement>(":scope > a, :scope > button").forEach((el) => ro.observe(el));
    return () => ro.disconnect();
  }, [activo]);
  return (
    <div ref={pista} className="relative flex w-full items-center justify-between gap-1">
      <span ref={ind} aria-hidden="true" className={`an-indicador opacity-0 ${claseActiva}`} />
      {children}
    </div>
  );
}
