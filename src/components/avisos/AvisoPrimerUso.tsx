"use client";

import { useState, useSyncExternalStore } from "react";
import { Cemi } from "@/components/Cemi";
import { activarPush, pushSoportado } from "./push";

const CLAVE = "ultracem:aviso-push-respondido";
const sinSuscripcion = () => () => {};
/** Mostrar solo si el navegador admite push, hay llave pública, el permiso no se ha pedido y no se respondió antes. */
function debeMostrar(): boolean {
  try {
    return pushSoportado() && Notification.permission === "default" && window.localStorage.getItem(CLAVE) === null;
  } catch {
    return false;
  }
}

/**
 * Primer uso (D-45): Cemi pregunta con amabilidad antes de pedir el permiso del navegador. Nunca se
 * pide el permiso al cargar la página; solo al tocar «Sí, avísame».
 */
export function AvisoPrimerUso({ pregunta }: { pregunta: string }) {
  const mostrar = useSyncExternalStore(sinSuscripcion, debeMostrar, () => false);
  const [respuesta, setRespuesta] = useState<string | null>(null);
  const [cerrado, setCerrado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  if (!mostrar || cerrado) return null;
  const responder = () => {
    try {
      window.localStorage.setItem(CLAVE, "1");
    } catch {
      /* sin almacenamiento */
    }
  };
  return (
    <section aria-label="Avisos de Cemi" className="flex items-center gap-3 rounded-tarjeta border border-azul bg-azul-100 p-3">
      <Cemi estado="atento" tamano={56} decorativo />
      <div className="min-w-0 flex-1">
        {respuesta ? (
          <p role="status" className="text-[15px] font-semibold">
            {respuesta}
          </p>
        ) : (
          <>
            <p className="text-[15px] font-semibold">{pregunta}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={ocupado}
                onClick={async () => {
                  setOcupado(true);
                  responder();
                  const r = await activarPush().catch(() => ({ ok: false, mensaje: "No pudimos activar los avisos en este navegador." }));
                  setRespuesta(r.mensaje);
                  setOcupado(false);
                }}
                className="min-h-11 rounded-control bg-azul px-4 font-semibold text-white hover:bg-azul-hover disabled:opacity-60"
              >
                {ocupado ? "Activando…" : "Sí, avísame"}
              </button>
              <button
                type="button"
                onClick={() => {
                  responder();
                  setCerrado(true);
                }}
                className="min-h-11 rounded-control border border-borde-fuerte bg-superficie px-4 font-semibold"
              >
                Ahora no
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
