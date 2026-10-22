"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Encabezado que se oculta al bajar y reaparece apenas se sube (D-40). Siempre visible cerca del
 * tope y mientras hay un recuadro de celebración abierto (body[data-celebracion]), para que se vea
 * el odómetro del saldo. La transición es CSS (200 ms); con movimiento reducido el cambio es directo.
 */
export function EncabezadoOcultable({ className = "", children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    let ultimo = window.scrollY;
    const alScroll = () => {
      const el = ref.current;
      if (!el) return;
      const y = window.scrollY;
      const d = y - ultimo;
      if (y < 64) el.dataset.oculto = "no";
      else if (d > 6) el.dataset.oculto = "si";
      else if (d < -4) el.dataset.oculto = "no";
      if (Math.abs(d) > 4 || y < 64) ultimo = y; // umbral pequeño: sin temblores con scroll lento
    };
    window.addEventListener("scroll", alScroll, { passive: true });
    return () => window.removeEventListener("scroll", alScroll);
  }, []);
  return (
    <header ref={ref} data-oculto="no" className={`encabezado-ocultable sticky top-0 z-[70] pt-[env(safe-area-inset-top)] ${className}`}>
      {children}
    </header>
  );
}
