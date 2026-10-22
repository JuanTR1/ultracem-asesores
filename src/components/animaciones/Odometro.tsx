"use client";

import { useLayoutEffect, useRef } from "react";
import { digitosOdometro } from "@/lib/animaciones";
import { formatoNumero } from "@/lib/formato";

const leer = (k: string) => {
  try {
    const v = window.sessionStorage.getItem(k);
    return v === null ? null : Number(v);
  } catch {
    return null;
  }
};
const guardar = (k: string, v: number) => {
  try {
    window.sessionStorage.setItem(k, String(v));
  } catch {
    /* sin almacenamiento */
  }
};

/**
 * #13 Odómetro del saldo en el encabezado (D-39). Compara con el último valor mostrado en esta
 * sesión (sessionStorage, por asesor): si subió, los dígitos ruedan y sube un chip «+N»; si bajó
 * (canje), ruedan hacia abajo con un chip «−N». Con movimiento reducido el cambio es directo.
 * El número se pinta siempre con su valor final; solo la animación arranca desde el anterior.
 */
export function Odometro({ valor, clave }: { valor: number; clave: string }) {
  const caja = useRef<HTMLSpanElement>(null);
  const chip = useRef<HTMLSpanElement>(null);
  const ultimo = useRef<number | null>(null);
  const digitos = digitosOdometro(valor);

  useLayoutEffect(() => {
    const k = `ultracem:saldo:${clave}`;
    const previo = ultimo.current ?? leer(k);
    ultimo.current = valor;
    guardar(k, valor);
    if (previo === null || previo === valor || !caja.current) return;
    const tiras = [...caja.current.querySelectorAll<HTMLElement>(".an-tira")];
    const antes = digitosOdometro(previo).filter((c) => c !== ".");
    const ahora = digitosOdometro(valor).filter((c) => c !== ".");
    // Con distinta cantidad de dígitos solo se muestra el chip (rodar desde un número más corto confunde).
    if (antes.length === ahora.length && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      tiras.forEach((t, i) => {
        t.style.transition = "none";
        t.style.transform = `translateY(-${Number(antes[i]) * 1.2}em)`;
      });
      void caja.current.offsetWidth;
      tiras.forEach((t, i) => {
        t.style.transition = "";
        t.style.transitionDelay = `${(tiras.length - 1 - i) * 0.06}s`;
        t.style.transform = `translateY(-${Number(ahora[i]) * 1.2}em)`;
      });
    }
    const c = chip.current;
    if (c) {
      const d = valor - previo;
      c.textContent = `${d > 0 ? "+" : "−"}${formatoNumero(Math.abs(d))}`;
      c.className = "an-chip-puntos";
      void c.offsetWidth;
      c.className = `an-chip-puntos ${d > 0 ? "sube" : "baja"}`;
    }
  }, [valor, clave]);

  return (
    <span ref={caja} className="relative inline-flex items-end">
      <span className="sr-only">{formatoNumero(valor)}</span>
      <span aria-hidden="true" className="inline-flex">
        {digitos.map((c, i) =>
          c === "." ? (
            <span key={i}>.</span>
          ) : (
            <span key={i} className="an-rollo">
              <span className="an-tira" style={{ transform: `translateY(-${Number(c) * 1.2}em)` }}>
                {"0123456789".split("").map((n) => (
                  <span key={n}>{n}</span>
                ))}
              </span>
            </span>
          ),
        )}
      </span>
      <span ref={chip} aria-hidden="true" className="an-chip-puntos" />
    </span>
  );
}
