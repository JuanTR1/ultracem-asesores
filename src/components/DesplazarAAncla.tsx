"use client";

import { useEffect } from "react";

/**
 * Lleva al elemento del #ancla de la URL cuando el contenido llega por streaming
 * (el navegador no lo encuentra en la carga inicial). Ej.: /supervisor/metas#A02.
 */
export function DesplazarAAncla() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ block: "start" });
    el.querySelector<HTMLInputElement>("input:not([type=hidden])")?.focus({ preventScroll: true });
  }, []);
  return null;
}
