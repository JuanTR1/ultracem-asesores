"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { desacelera, posicionCamion, siguienteVarianteMision } from "@/lib/animaciones";
import { Cemi } from "@/components/Cemi";
import { Confeti } from "./Confeti";
import { CamionMixer, EscenaMision, EscenaNivel, MENSAJE_NIVEL, VARIANTE_MISION } from "./Escenas";

export type PasoCelebracion =
  | { tipo: "mision"; desde: number; hasta: number; puntos: number; bono: string }
  | { tipo: "nivel"; orden: number; nombre: string; premio: string | null }
  /** Última misión del día (D-53): Cemi celebra que la tarea quedó completa. */
  | { tipo: "dia" };

const reducido = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const CLAVE_VARIANTE = "ultracem:variante-mision";

/**
 * #2 Barra con camión mixer: vierte concreto desde el % anterior hasta el nuevo y se detiene
 * exactamente ahí (role=progressbar con el valor final). La posición la mueve requestAnimationFrame
 * directamente en el DOM; con movimiento reducido se escribe el valor final.
 */
export function BarraMixer({
  desde,
  hasta,
  etiqueta = "Avance de tu tarea de hoy",
  sobreAzul = false,
}: {
  /** % desde el que arranca. Sin él, arranca del último valor mostrado (quieto al cargar, D-43). */
  desde?: number;
  hasta: number;
  etiqueta?: string;
  sobreAzul?: boolean;
}) {
  const ultimo = useRef(desde ?? hasta);
  const pista = useRef<HTMLDivElement>(null);
  const relleno = useRef<HTMLDivElement>(null);
  const camion = useRef<HTMLDivElement>(null);
  const texto = useRef<HTMLElement>(null);
  useEffect(() => {
    // El último valor se actualiza al terminar (no al empezar): en desarrollo React monta dos
    // veces y el segundo montaje debe volver a arrancar desde el valor anterior.
    const desde = ultimo.current;
    const ancho = pista.current?.clientWidth ?? 0;
    const pon = (v: number) => {
      if (relleno.current) relleno.current.style.width = `${v}%`;
      if (camion.current) camion.current.style.transform = `translateX(${posicionCamion(v, ancho).toFixed(1)}px)`;
      if (texto.current) texto.current.textContent = `${Math.round(v)} %`;
    };
    if (reducido() || desde === hasta) {
      pon(hasta);
      ultimo.current = hasta;
      return;
    }
    pon(desde);
    camion.current?.classList.add("moviendo");
    const ms = Math.min(1500, 500 + Math.abs(hasta - desde) * 22);
    let id = 0;
    let inicio: number | null = null;
    const paso = (ts: number) => {
      inicio ??= ts;
      const t = Math.min(1, (ts - inicio) / ms);
      pon(desde + (hasta - desde) * desacelera(t));
      if (t < 1) id = requestAnimationFrame(paso);
      else {
        camion.current?.classList.remove("moviendo");
        ultimo.current = hasta;
      }
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [hasta]);
  return (
    <div role="progressbar" aria-label={etiqueta} aria-valuemin={0} aria-valuemax={100} aria-valuenow={hasta} className="w-full text-left">
      <div className={`flex items-baseline justify-between text-[15px] font-semibold ${sobreAzul ? "text-azul-suave" : ""}`}>
        <span>{etiqueta}</span>
        <strong ref={texto} className={`font-titulo text-[22px] tabular-nums ${sobreAzul ? "text-white" : "text-azul"}`}>
          {hasta} %
        </strong>
      </div>
      <div className="relative h-[66px]">
        <div ref={pista} className="an-mixer-pista">
          <div ref={relleno} className="an-concreto absolute inset-y-0 left-0" style={{ width: `${hasta}%` }} />
        </div>
        <div ref={camion} className="an-camion absolute bottom-[18px] left-0 h-[50px] w-[84px]">
          {/* Sobre la tarjeta azul la cabina va clara para que se distinga. */}
          <CamionMixer cabina={sobreAzul ? "#E8F0FA" : undefined} />
        </div>
      </div>
    </div>
  );
}

/**
 * Recuadro de celebración (#2 misión completada y #1 subida de nivel). Los pasos se muestran en
 * orden (primero la misión, luego el nivel). Se cierra con ×, Esc, clic fuera o el botón; el foco
 * va al botón principal, queda atrapado en el recuadro y vuelve a donde estaba al cerrar.
 */
export function Celebracion({ pasos, onCerrar, encima = false }: { pasos: PasoCelebracion[]; onCerrar: () => void; /** Por encima del panel del chat (z 80). */ encima?: boolean }) {
  const [i, setI] = useState(0);
  const [variante] = useState(() => {
    let previa: number | null = null;
    try {
      const v = window.localStorage.getItem(CLAVE_VARIANTE);
      previa = v === null ? null : Number(v);
    } catch {
      /* sin almacenamiento: al azar */
    }
    const nueva = siguienteVarianteMision(previa, Math.random());
    try {
      window.localStorage.setItem(CLAVE_VARIANTE, String(nueva));
    } catch {
      /* sin almacenamiento */
    }
    return nueva;
  });
  const caja = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const previo = useRef<Element | null>(null);
  const paso = pasos[i];

  const avanzar = () => {
    if (i + 1 < pasos.length) setI(i + 1);
    else {
      onCerrar();
      if (previo.current instanceof HTMLElement) previo.current.focus();
    }
  };

  useEffect(() => {
    previo.current ??= document.activeElement;
    // Bloquea el scroll del fondo sin saltar de posición y avisa al encabezado que se muestre (D-40).
    const html = document.documentElement;
    // Solo en <html>: si también se bloquea <body>, este pasa a ser contenedor de scroll y el
    // encabezado sticky deja de verse.
    const antes = html.style.overflow;
    html.style.overflow = "hidden";
    document.body.dataset.celebracion = "1";
    return () => {
      html.style.overflow = antes;
      delete document.body.dataset.celebracion;
    };
  }, []);
  useEffect(() => {
    boton.current?.focus();
  }, [i]);

  if (!paso || typeof document === "undefined") return null;
  const titulo = paso.tipo === "mision" ? VARIANTE_MISION[variante].titulo : paso.tipo === "dia" ? "¡Tareas del día completadas!" : paso.nombre;
  // Portal a <body>: fuera de tarjetas con overflow o transform que romperían el position: fixed.
  return createPortal(
    <div
      className={`an-modal ${encima ? "an-modal-encima" : ""}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) avanzar();
      }}
    >
      {/* D-53: confeti desde arriba al completar una misión y al cerrar el día (se repite por paso). */}
      {(paso.tipo === "mision" || paso.tipo === "dia") && <Confeti key={`confeti-${i}`} />}
      <div
        key={i}
        ref={caja}
        role="dialog"
        aria-modal="true"
        aria-labelledby="celebracion-titulo"
        className="an-modal-caja"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            avanzar();
          }
          if (e.key === "Tab") {
            const f = caja.current?.querySelectorAll<HTMLElement>("button");
            if (!f?.length) return;
            const primero = f[0];
            const ultimo = f[f.length - 1];
            if (e.shiftKey && document.activeElement === primero) {
              e.preventDefault();
              ultimo.focus();
            } else if (!e.shiftKey && document.activeElement === ultimo) {
              e.preventDefault();
              primero.focus();
            }
          }
        }}
      >
        <button type="button" onClick={avanzar} aria-label="Cerrar" className="absolute right-2 top-2 grid size-11 place-items-center rounded-control text-2xl text-texto-2 hover:bg-azul-100">
          ×
        </button>
        {paso.tipo === "mision" ? (
          <>
            <div className="an-escena !bg-superficie">
              <EscenaMision variante={variante} />
            </div>
            <h2 id="celebracion-titulo" className="mt-1 text-[28px] font-bold">
              {titulo}
            </h2>
            <p className="my-1.5">{VARIANTE_MISION[variante].mensaje}</p>
            <span className="an-pts">
              +{paso.puntos} pts · {paso.bono}
            </span>
            <BarraMixer desde={paso.desde} hasta={paso.hasta} />
          </>
        ) : paso.tipo === "dia" ? (
          <>
            <div className="an-dia" aria-hidden="true">
              <Cemi estado="cumplida" tamano={150} decorativo />
              {[
                [8, 12],
                [84, 4],
                [16, 72],
                [86, 64],
              ].map(([x, y], k) => (
                <span key={k} className="estrella" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${0.2 + k * 0.15}s, ${0.5 + k * 0.2}s` }}>
                  ✦
                </span>
              ))}
            </div>
            <h2 id="celebracion-titulo" className="mt-1 text-[28px] font-bold">
              {titulo}
            </h2>
            <p className="my-1.5 text-[17px] font-semibold">Has completado tus tareas del día.</p>
            <p className="text-[15px] text-texto-2">Cemi está feliz: la obra de hoy quedó terminada. Mañana seguimos.</p>
          </>
        ) : (
          <>
            <p className="text-[14px] font-bold tracking-[0.06em] text-azul uppercase">¡Subiste de nivel!</p>
            <h2 id="celebracion-titulo" className="text-[28px] font-bold">
              {titulo}
            </h2>
            <div className="my-1 flex justify-center gap-1.5" aria-label={`Nivel ${paso.orden} de 5`} role="img">
              {[1, 2, 3, 4, 5].map((n) => (
                <i key={n} className={`h-2 w-7 rounded ${n <= paso.orden ? "bg-amarillo" : "bg-pista"}`} />
              ))}
            </div>
            <div className="an-escena">
              <EscenaNivel orden={paso.orden} />
            </div>
            <p className="my-1.5">{MENSAJE_NIVEL[Math.min(5, Math.max(1, paso.orden))].mensaje}</p>
            {paso.premio && <p className="text-[15px] text-texto-2">Ganaste: {paso.premio}</p>}
          </>
        )}
        <button ref={boton} type="button" onClick={avanzar} className="mt-3 min-h-12 w-full rounded-control bg-azul px-4 font-bold text-white hover:bg-azul-hover">
          {i + 1 < pasos.length ? "¡Hay más! Seguir" : paso.tipo === "nivel" ? "¡Vamos!" : "Seguir"}
        </button>
      </div>
    </div>,
    document.body,
  );
}
