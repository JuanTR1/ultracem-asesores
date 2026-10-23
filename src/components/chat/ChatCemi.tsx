"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { conversar, usarAtajo } from "@/app/acciones/chat";
import { Cemi } from "@/components/Cemi";
import { MAX_HISTORIAL, MAX_LARGO_MENSAJE, type Atajo, type Grafico, type Propuesta, type RespuestaChat, type TipoAtajo } from "@/lib/chat/tipos";
import { GraficoChat } from "./GraficoChat";
import { TarjetaAccion } from "./TarjetaAccion";
import { TextoVertido } from "./TextoVertido";

type Mensaje = {
  id: number;
  rol: "usuario" | "cemi";
  texto: string;
  propuestas?: Propuesta[];
  graficos?: Grafico[];
  atajos?: Atajo[];
  error?: boolean;
};

const BIENVENIDA: Record<"asesor" | "admin", string> = {
  asesor:
    "¡Hola! Soy Cemi. Pregúntame cómo vas en tu meta, en qué nivel estás o qué puedes canjear. También puedo marcar una misión de hoy o darte ideas para un cliente.",
  admin:
    "¡Hola! Soy Cemi. Pregúntame por el avance del equipo, las ventas (por mes, departamento, asesor o cliente) o los clientes en riesgo. También puedo preparar cambios de meta, entregas de canjes y premios del ranking.",
};

/** El «pensando» se ve al menos 300 ms aunque la respuesta sea instantánea (no se siente robótico). */
const MINIMO_PENSANDO_MS = 300;
async function conMinimo<T>(p: Promise<T>): Promise<T> {
  const [r] = await Promise.all([p, new Promise((ok) => setTimeout(ok, MINIMO_PENSANDO_MS))]);
  return r;
}

/**
 * Burbuja de Cemi (D-51): entra con resorte, el texto se vierte palabra por palabra y, al terminar,
 * aparecen el gráfico y las tarjetas. Con movimiento reducido todo sale de una vez.
 */
function MensajeCemi({ m, animar, alCrecer }: { m: Mensaje; animar: boolean; alCrecer: () => void }) {
  const reducido = useSyncExternalStore(sinSuscripcion, () => matchMedia("(prefers-reduced-motion: reduce)").matches, () => true);
  const vertir = animar && !reducido;
  const [vertido, setVertido] = useState(!vertir);
  const listo = vertido || !vertir;
  useEffect(() => {
    if (listo) alCrecer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listo]);
  return (
    <div className={`${animar ? "chat-entra-c" : ""} max-w-[92%] self-start rounded-[16px_16px_16px_4px] border px-3 py-2 ${m.error ? "border-critico-texto/30 bg-critico-fondo" : "border-borde bg-superficie"}`}>
      <TextoVertido texto={m.texto} animar={vertir} alTerminar={() => setVertido(true)} />
      {listo && m.graficos?.map((g) => <GraficoChat key={g.titulo} g={g} animar={!reducido} />)}
      {listo && m.propuestas?.map((p) => <TarjetaAccion key={`${p.tipo}-${JSON.stringify(p.campos)}`} p={p} />)}
    </div>
  );
}

// ---------- Dictado por voz (Web Speech API) ----------
type Reconocimiento = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type ConstructorReconocimiento = new () => Reconocimiento;
function constructorVoz(): ConstructorReconocimiento | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: ConstructorReconocimiento; webkitSpeechRecognition?: ConstructorReconocimiento };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}
const sinSuscripcion = () => () => {};
/** true solo en el navegador y si soporta dictado (en el servidor, false: el botón no se pinta). */
function useVozDisponible() {
  return useSyncExternalStore(sinSuscripcion, () => constructorVoz() !== null, () => false);
}

/**
 * Chat con Cemi (B21, D-50): botón flotante y panel. La conversación vive solo en este componente
 * (al recargar empieza de cero). Al servidor van los últimos mensajes en texto y el nuevo.
 */
export function ChatCemi({ rol, conBarraInferior = false }: { rol: "asesor" | "admin"; conBarraInferior?: boolean }) {
  const [abierto, setAbierto] = useState(false);
  const [mensajes, setMensajes] = useState<Mensaje[]>([{ id: 0, rol: "cemi", texto: BIENVENIDA[rol] }]);
  const [texto, setTexto] = useState("");
  const [pensando, setPensando] = useState(false);
  const [escuchando, setEscuchando] = useState(false);
  const vozDisponible = useVozDisponible();
  const siguienteId = useRef(1);
  const lista = useRef<HTMLDivElement>(null);
  const entrada = useRef<HTMLTextAreaElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const voz = useRef<Reconocimiento | null>(null);
  const devolverFoco = useRef(false);

  const agregar = (m: Omit<Mensaje, "id">) => setMensajes((l) => [...l, { ...m, id: siguienteId.current++ }]);

  const bajar = () => {
    lista.current?.scrollTo({ top: lista.current.scrollHeight, behavior: "smooth" });
  };
  useEffect(() => {
    bajar();
  }, [mensajes, pensando]);

  useEffect(() => {
    if (!abierto) {
      // El botón vuelve a existir al cerrar: el foco regresa a él (teclado y lectores de pantalla).
      if (devolverFoco.current) boton.current?.focus();
      devolverFoco.current = false;
      return;
    }
    entrada.current?.focus();
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") cerrar();
    };
    document.addEventListener("keydown", alTeclear);

    // Móvil (D-56): el panel mide exactamente lo que se ve. Con el teclado abierto, iOS no encoge
    // la ventana sino que desplaza la página; aquí el panel sigue al área visible (visualViewport)
    // y la página de atrás queda bloqueada, así no se «deforma» ni se pierde el campo de texto.
    const html = document.documentElement;
    const overflowAntes = html.style.overflow;
    const vv = window.visualViewport;
    const ajustar = () => {
      const p = panel.current;
      if (!p || !vv) return;
      if (window.matchMedia("(min-width: 768px)").matches) {
        p.style.height = "";
        p.style.top = "";
        return;
      }
      p.style.height = `${vv.height}px`;
      p.style.top = `${vv.offsetTop}px`;
      window.scrollTo(0, 0);
      bajar();
    };
    html.style.overflow = "hidden";
    ajustar();
    vv?.addEventListener("resize", ajustar);
    vv?.addEventListener("scroll", ajustar);
    return () => {
      document.removeEventListener("keydown", alTeclear);
      vv?.removeEventListener("resize", ajustar);
      vv?.removeEventListener("scroll", ajustar);
      html.style.overflow = overflowAntes;
    };
  }, [abierto]);

  function cerrar() {
    voz.current?.stop();
    devolverFoco.current = true;
    setAbierto(false);
  }

  function mostrarRespuesta(r: RespuestaChat) {
    agregar({ rol: "cemi", texto: r.texto, propuestas: r.propuestas, graficos: r.graficos, atajos: r.sinIA?.atajos, error: r.error });
  }

  async function enviar(contenido: string) {
    const t = contenido.trim();
    if (!t || pensando) return;
    voz.current?.stop();
    const historial = mensajes
      .filter((m) => m.id !== 0 && !m.error)
      .slice(-MAX_HISTORIAL)
      .map((m) => ({ rol: m.rol, texto: m.texto }));
    agregar({ rol: "usuario", texto: t });
    setTexto("");
    setPensando(true);
    try {
      mostrarRespuesta(await conMinimo(conversar(historial, t)));
    } catch {
      agregar({ rol: "cemi", texto: "No pude conectarme. Revisa tu conexión e intenta de nuevo.", error: true });
    } finally {
      setPensando(false);
    }
  }

  async function atajo(a: Atajo) {
    if (pensando) return;
    agregar({ rol: "usuario", texto: a.texto });
    setPensando(true);
    try {
      mostrarRespuesta(await conMinimo(usarAtajo(a.id as TipoAtajo)));
    } catch {
      agregar({ rol: "cemi", texto: "No pude conectarme. Revisa tu conexión e intenta de nuevo.", error: true });
    } finally {
      setPensando(false);
    }
  }

  function alternarVoz() {
    if (escuchando) {
      voz.current?.stop();
      return;
    }
    const C = constructorVoz();
    if (!C) return;
    const r = new C();
    r.lang = "es-CO";
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => {
      const partes = Array.from(e.results, (x) => x[0]?.transcript ?? "");
      setTexto(partes.join(" ").slice(0, MAX_LARGO_MENSAJE));
    };
    r.onend = () => {
      setEscuchando(false);
      voz.current = null;
      entrada.current?.focus();
    };
    r.onerror = () => setEscuchando(false);
    voz.current = r;
    setEscuchando(true);
    r.start();
  }

  // El último mensaje de Cemi con atajos deja los atajos visibles sobre la caja de texto.
  const atajosVisibles = [...mensajes].reverse().find((m) => m.rol === "cemi")?.atajos;

  return (
    <>
      {!abierto && (
        <button
          ref={boton}
          type="button"
          onClick={() => setAbierto(true)}
          aria-label="Hablar con Cemi"
          aria-haspopup="dialog"
          className={`chat-boton fixed right-4 z-40 flex h-16 w-16 items-center justify-center rounded-full border-[3px] border-amarillo bg-azul shadow-lg transition-transform hover:scale-105 focus-visible:outline-offset-4 ${
            conBarraInferior ? "bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-6" : "bottom-[calc(1rem+env(safe-area-inset-bottom))] lg:bottom-6"
          }`}
        >
          <Cemi estado="feliz" tamano={44} decorativo className="-mb-1" />
        </button>
      )}

      {abierto && (
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="chat-cemi-titulo"
          ref={panel}
          className="fixed inset-0 z-[80] flex h-[100dvh] flex-col overflow-hidden bg-superficie pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] md:inset-auto md:bottom-6 md:right-6 md:h-[min(640px,calc(100vh-3rem))] md:w-[400px] md:overflow-hidden md:rounded-tarjeta md:border md:border-borde md:pt-0 md:pb-0 md:shadow-2xl"
        >
          <header className="flex items-center gap-2.5 border-b border-borde bg-azul px-3 py-2 text-white">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15">
              <Cemi estado={pensando ? "atento" : "contento"} tamano={34} decorativo />
            </span>
            <span className="min-w-0 flex-1">
              <h2 id="chat-cemi-titulo" className="text-[17px] font-bold leading-tight">
                Cemi
              </h2>
              <span className="block text-[12px] text-azul-suave">{pensando ? "Pensando…" : "Tu copiloto comercial"}</span>
            </span>
            <button type="button" onClick={cerrar} aria-label="Cerrar el chat" className="flex h-10 w-10 items-center justify-center rounded-full text-2xl leading-none hover:bg-white/15">
              ×
            </button>
          </header>

          <div ref={lista} aria-live="polite" className="flex flex-1 flex-col gap-2.5 overflow-y-auto overscroll-contain bg-fondo px-3 py-3">
            {mensajes.map((m) =>
              m.rol === "usuario" ? (
                <p key={m.id} className="chat-entra-u max-w-[85%] self-end whitespace-pre-line rounded-[16px_16px_4px_16px] bg-azul px-3 py-2 text-[15px] text-white">
                  {m.texto}
                </p>
              ) : (
                <MensajeCemi key={m.id} m={m} animar={m.id !== 0 && !m.error} alCrecer={bajar} />
              ),
            )}
            {pensando && (
              <p className="self-start rounded-[16px_16px_16px_4px] border border-borde bg-superficie px-3 py-2 text-[15px] text-texto-2" role="status">
                <span className="chat-puntos" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="sr-only">Cemi está pensando</span>
              </p>
            )}
          </div>

          {atajosVisibles && atajosVisibles.length > 0 && (
            <div className="flex flex-wrap gap-1.5 border-t border-borde bg-superficie px-3 pt-2.5" aria-label="Atajos">
              {atajosVisibles.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  disabled={pensando}
                  onClick={() => atajo(a)}
                  className="min-h-9 rounded-full border border-azul/40 bg-azul-100 px-3 text-[13px] font-semibold text-azul hover:bg-azul hover:text-white disabled:opacity-60"
                >
                  {a.texto}
                </button>
              ))}
            </div>
          )}

          <form
            className="flex items-end gap-2 border-t border-borde bg-superficie p-2.5"
            onSubmit={(e) => {
              e.preventDefault();
              enviar(texto);
            }}
          >
            <label htmlFor="chat-cemi-texto" className="sr-only">
              Escribe tu mensaje para Cemi
            </label>
            <textarea
              id="chat-cemi-texto"
              ref={entrada}
              rows={1}
              value={texto}
              maxLength={MAX_LARGO_MENSAJE}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  enviar(texto);
                }
              }}
              placeholder={escuchando ? "Te escucho…" : "Escribe tu pregunta…"}
              // 16 px en móvil: con menos, iOS hace zoom al tocar el campo (D-56).
              className="max-h-28 min-h-11 flex-1 resize-none rounded-control border border-borde-fuerte bg-superficie px-3 py-2.5 text-[16px] text-tinta [touch-action:manipulation] md:text-[15px]"
            />
            {vozDisponible && (
              <button
                type="button"
                onClick={alternarVoz}
                aria-pressed={escuchando}
                aria-label={escuchando ? "Dejar de dictar" : "Dictar con la voz"}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border ${escuchando ? "chat-escuchando border-critico-texto bg-critico-fondo text-critico-texto" : "border-borde-fuerte text-azul hover:bg-azul-100"}`}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <rect x="9" y="3" width="6" height="11" rx="3" />
                  <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                </svg>
              </button>
            )}
            <button
              type="submit"
              disabled={pensando || !texto.trim()}
              aria-label="Enviar"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-azul text-white hover:bg-azul-hover disabled:opacity-50"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 12l16-8-6 16-2.5-6.5L4 12z" />
              </svg>
            </button>
          </form>
        </section>
      )}
    </>
  );
}
