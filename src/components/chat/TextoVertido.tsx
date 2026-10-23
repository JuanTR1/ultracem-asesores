"use client";

import { useEffect, useMemo, useState } from "react";
import { partir, retardos } from "@/lib/chat/vertido";

/**
 * «Texto que se vierte» (D-51): la respuesta de Cemi, ya validada en el servidor, aparece palabra
 * por palabra con un cursor; las cifras saltan como chips amarillos. Con movimiento reducido se
 * muestra todo de una vez. `alTerminar` avisa cuando se vertió todo (para mostrar gráficos y tarjetas).
 */
export function TextoVertido({ texto, animar, alTerminar }: { texto: string; animar: boolean; alTerminar?: () => void }) {
  const trozos = useMemo(() => partir(texto), [texto]);
  const tiempos = useMemo(() => retardos(trozos.length), [trozos.length]);
  const [visibles, setVisibles] = useState(animar ? 0 : trozos.length);
  const terminado = visibles >= trozos.length;

  useEffect(() => {
    if (!animar || terminado) return;
    const relojes = trozos.map((_, i) => setTimeout(() => setVisibles(i + 1), tiempos[i]));
    return () => relojes.forEach(clearTimeout);
    // Solo al montar: el texto de un mensaje no cambia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (terminado) alTerminar?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [terminado]);

  return (
    <p className="whitespace-pre-line text-[15px] leading-snug" aria-label={texto}>
      <span aria-hidden="true">
        {trozos.slice(0, visibles).map((t, i) => {
          if (t.tipo === "salto") return "\n";
          if (t.tipo === "cifra") {
            const sinEspacio = t.texto.trimEnd();
            return (
              <span key={i}>
                <span className={`chat-chip ${animar ? "chat-chip-pop" : ""}`}>{sinEspacio}</span>
                {t.texto.slice(sinEspacio.length)}
              </span>
            );
          }
          return (
            <span key={i} className={animar ? "chat-palabra" : undefined}>
              {t.texto}
            </span>
          );
        })}
        {animar && !terminado && <span className="chat-cursor" />}
      </span>
    </p>
  );
}
