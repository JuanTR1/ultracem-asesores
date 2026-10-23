/**
 * Validación de las respuestas del chat (D-50, como D-24 para la tarea del día): toda cifra que
 * escriba la IA debe estar en los datos que le dieron las herramientas o en lo que escribió el
 * usuario. Para el asesor, además, nada de rankings, comparaciones ni regaños.
 */
import { numerosEn, PROHIBIDAS } from "@/lib/tarea/ia";
import { MAX_HISTORIAL, MAX_LARGO_MENSAJE, type MensajeHistorial } from "./tipos";

/** Todas las cifras que aparecen en un valor (números sueltos y cifras dentro de textos), recursivo. */
export function cifrasDe(valor: unknown, out = new Set<number>()): Set<number> {
  if (typeof valor === "number" && Number.isFinite(valor)) {
    out.add(valor);
    out.add(Math.round(valor));
    out.add(Math.round(valor * 10) / 10);
    out.add(Math.round(valor * 100) / 100);
  } else if (typeof valor === "string") {
    for (const n of numerosEn(valor)) cifrasDe(n, out);
  } else if (Array.isArray(valor)) {
    for (const v of valor) cifrasDe(v, out);
  } else if (valor && typeof valor === "object") {
    for (const v of Object.values(valor)) cifrasDe(v, out);
  }
  return out;
}

/** Cifras del texto que no salen de los datos. Del 1 al 10 se permiten (conteos y ordinales del habla). */
export function cifrasInventadas(texto: string, permitidas: Set<number>): number[] {
  return numerosEn(texto).filter((n) => !(Number.isInteger(n) && n >= 0 && n <= 10) && !permitidas.has(n));
}

/** Frases prohibidas para el asesor (rankings, comparaciones con compañeros, regaños). */
export const prohibidaParaAsesor = (texto: string) => PROHIBIDAS.test(texto);

/**
 * El chat muestra texto plano: se quitan negritas, cursivas y títulos de markdown, y las viñetas
 * «-» o «*» al inicio de línea pasan a «•».
 */
export function textoPlano(texto: string): string {
  return texto
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/(^|\s)\*(\S[^*\n]*?)\*(?=\s|[.,;:!?]|$)/g, "$1$2")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .trim();
}

/** Problemas de una respuesta de la IA, o lista vacía si se puede mostrar. */
export function problemasRespuesta(texto: string, permitidas: Set<number>, rol: "asesor" | "admin"): string[] {
  const p: string[] = [];
  const t = texto.trim();
  if (!t) p.push("respuesta vacía");
  if (t.length > 1500) p.push("respuesta de más de 1.500 caracteres");
  const malas = cifrasInventadas(t, permitidas);
  if (malas.length) p.push(`cifras que no están en los datos: ${malas.slice(0, 5).join(", ")}`);
  if (rol === "asesor" && prohibidaParaAsesor(t)) p.push("frase prohibida para el asesor (ranking, comparación o regaño)");
  return p;
}

/**
 * Historial que llega del navegador: solo los últimos mensajes, solo texto, con largo máximo.
 * Nunca se confía en él para autorizar nada; solo da contexto a la conversación.
 */
export function limpiarHistorial(crudo: unknown): MensajeHistorial[] {
  if (!Array.isArray(crudo)) return [];
  const out: MensajeHistorial[] = [];
  for (const m of crudo.slice(-MAX_HISTORIAL)) {
    if (!m || typeof m !== "object") continue;
    const { rol, texto } = m as Record<string, unknown>;
    if ((rol !== "usuario" && rol !== "cemi") || typeof texto !== "string") continue;
    const t = texto.trim().slice(0, rol === "usuario" ? MAX_LARGO_MENSAJE : 1500);
    if (t) out.push({ rol, texto: t });
  }
  return out;
}
