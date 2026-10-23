/**
 * Conversación con Gemini usando herramientas (function calling), para el chat con Cemi (D-50).
 * - Prueba los modelos en orden, como la tarea del día (D-24): 404, 429 y 5xx pasan al siguiente.
 * - Hasta `maxRondas` rondas de herramientas; en la última se obliga a responder con texto.
 * - La respuesta se valida (cifras, frases prohibidas). Si falla, se pide reescribirla UNA vez;
 *   si sigue mal, se devuelve `texto: null` y quien llama muestra solo los datos.
 * Los registros nunca incluyen la llave ni el contenido de la conversación.
 * `fetchImpl` permite probarla sin red.
 */
import { listaDeModelos } from "@/lib/tarea/ia";

export type Esquema = { type: "OBJECT" | "STRING" | "NUMBER" | "INTEGER" | "BOOLEAN" | "ARRAY"; description?: string; enum?: string[]; properties?: Record<string, Esquema>; required?: string[]; items?: Esquema };
export type Declaracion = { name: string; description: string; parameters?: Esquema };

type Parte = { text?: string; functionCall?: { name: string; args?: Record<string, unknown> }; functionResponse?: unknown; thoughtSignature?: string };
export type Contenido = { role: "user" | "model"; parts: Parte[] };

export type LlamadaHecha = { nombre: string; args: Record<string, unknown>; resultado: unknown };

export type OpcionesConversacion = {
  apiKey?: string;
  modelo?: string;
  modelos?: string[];
  sistema: string;
  contenidos: Contenido[];
  herramientas: Declaracion[];
  ejecutar: (nombre: string, args: Record<string, unknown>) => Promise<unknown>;
  /** Problemas del texto final según los datos que devolvieron las herramientas ([] = válido). */
  validar: (texto: string, llamadas: readonly LlamadaHecha[]) => string[];
  fetchImpl?: typeof fetch;
  limiteMs?: number;
  limiteIntentoMs?: number;
  maxRondas?: number;
};

export type ResultadoConversacion = { modelo: string; texto: string | null; llamadas: LlamadaHecha[] };

const REINTENTABLES = new Set([404, 429, 500, 502, 503, 504]);
export const LIMITE_CHAT_MS = 20_000;
export const LIMITE_INTENTO_CHAT_MS = 10_000;

function avisar(motivo: string, detalle: Record<string, string | number> = {}) {
  const extra = Object.entries(detalle).map(([k, v]) => `${k}=${v}`).join(" ");
  console.warn(`[chat-ia] ${motivo}${extra ? ` ${extra}` : ""}`);
}

class ErrorModelo extends Error {
  constructor(public reintentable: boolean, motivo: string) {
    super(motivo);
  }
}

/** Devuelve null si ningún modelo respondió (sin llave, errores o tiempo agotado). */
export async function conversarConGemini(o: OpcionesConversacion): Promise<ResultadoConversacion | null> {
  const apiKey = o.apiKey?.trim();
  if (!apiKey) return null;
  const fin = Date.now() + (o.limiteMs ?? LIMITE_CHAT_MS);
  const maxRondas = o.maxRondas ?? 4;

  for (const modelo of o.modelos ?? listaDeModelos(o.modelo)) {
    if (fin - Date.now() <= 0) {
      avisar("tiempo agotado antes de probar", { modelo });
      break;
    }
    const contenidos: Contenido[] = [...o.contenidos];
    const llamadas: LlamadaHecha[] = [];
    let reescrita = false;
    try {
      for (let ronda = 0; ; ronda++) {
        const ultima = ronda >= maxRondas;
        const cont = await pedir(o, apiKey, modelo, contenidos, ultima, fin);
        const partes = cont.parts ?? [];
        const pedidas = partes.filter((p) => p.functionCall?.name);
        if (pedidas.length && !ultima) {
          contenidos.push({ role: "model", parts: partes }); // tal cual (conserva thoughtSignature)
          const respuestas: Parte[] = [];
          for (const p of pedidas) {
            const nombre = p.functionCall!.name;
            const args = p.functionCall!.args && typeof p.functionCall!.args === "object" ? p.functionCall!.args : {};
            let resultado: unknown;
            try {
              resultado = await o.ejecutar(nombre, args);
            } catch (e) {
              avisar("herramienta falló", { herramienta: nombre });
              resultado = { error: e instanceof Error && e.message.startsWith("usuario:") ? e.message.slice(8) : "No se pudo leer este dato ahora." };
            }
            llamadas.push({ nombre, args, resultado });
            respuestas.push({ functionResponse: { name: nombre, response: { resultado } } });
          }
          contenidos.push({ role: "user", parts: respuestas });
          continue;
        }
        const texto = partes.map((p) => p.text ?? "").join("").trim();
        const problemas = o.validar(texto, llamadas);
        if (!problemas.length) return { modelo, texto, llamadas };
        avisar("respuesta con problemas", { modelo, problemas: problemas.join(" | ") });
        if (reescrita || fin - Date.now() <= 0) return { modelo, texto: null, llamadas };
        reescrita = true;
        contenidos.push({ role: "model", parts: [{ text: texto }] });
        contenidos.push({
          role: "user",
          parts: [{ text: `Reescribe tu última respuesta corrigiendo esto: ${problemas.join("; ")}. Usa solo cifras que aparezcan en los datos de las herramientas y no llames más herramientas.` }],
        });
        ronda = maxRondas - 1; // la siguiente vuelta es la última: solo texto
      }
    } catch (e) {
      if (e instanceof ErrorModelo) {
        avisar(e.message, { modelo });
        if (e.reintentable) continue;
        break;
      }
      avisar("error inesperado", { modelo });
    }
  }
  avisar("ningún modelo respondió");
  return null;
}

async function pedir(o: OpcionesConversacion, apiKey: string, modelo: string, contenidos: Contenido[], soloTexto: boolean, fin: number): Promise<Contenido> {
  const restante = fin - Date.now();
  if (restante <= 0) throw new ErrorModelo(false, "tiempo agotado");
  const ctrl = new AbortController();
  const reloj = setTimeout(() => ctrl.abort(), Math.min(restante, o.limiteIntentoMs ?? LIMITE_INTENTO_CHAT_MS));
  try {
    const res = await (o.fetchImpl ?? fetch)(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`, {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: o.sistema }] },
        contents: contenidos,
        tools: o.herramientas.length ? [{ functionDeclarations: o.herramientas }] : undefined,
        toolConfig: o.herramientas.length ? { functionCallingConfig: { mode: soloTexto ? "NONE" : "AUTO" } } : undefined,
        generationConfig: { temperature: 0.3, maxOutputTokens: 1024 },
      }),
    });
    if (!res.ok) throw new ErrorModelo(REINTENTABLES.has(res.status), `respuesta HTTP ${res.status}`);
    const cuerpo = (await res.json()) as { candidates?: { content?: Contenido }[] };
    const cont = cuerpo.candidates?.[0]?.content;
    if (!cont || !Array.isArray(cont.parts)) throw new ErrorModelo(true, "respuesta sin contenido");
    return { role: "model", parts: cont.parts };
  } catch (e) {
    if (e instanceof ErrorModelo) throw e;
    const abortado = ctrl.signal.aborted || (e instanceof Error && e.name === "AbortError");
    throw new ErrorModelo(true, abortado ? "tiempo agotado" : "error de red");
  } finally {
    clearTimeout(reloj);
  }
}
