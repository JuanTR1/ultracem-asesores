/**
 * Textos de respaldo del chat (D-50): el aviso del modo atajos y, cuando la respuesta de la IA no
 * pasa la validación de cifras, un resumen de los datos tal como salieron de las herramientas.
 */
import type { MotivoSinIA } from "./tipos";

export const AVISO_SIN_IA: Record<MotivoSinIA, string> = {
  sin_llave: "Hoy no puedo conversar libremente, pero con estos atajos te ayudo:",
  sin_configurar: "Hoy no puedo conversar libremente, pero con estos atajos te ayudo:",
  error_ia: "Se me enredó la conexión para conversar. Mientras tanto, usa estos atajos:",
  limite: "Llegaste a los 50 mensajes de hoy. Mañana seguimos conversando; mientras tanto, usa estos atajos:",
};

const ETIQUETA = (k: string) => k.replace(/_/g, " ");
const OCULTAS = /(^|_)id$|^nota$|^grafico$|^tarjeta$/;

/**
 * Líneas «clave: valor» con los datos simples de los resultados (sin ids ni notas internas).
 * Si solo hubo errores (p. ej. una meta fuera de rango), muestra esos mensajes, que ya son para el usuario.
 */
export function resumenDatos(resultados: readonly unknown[], max = 10): string {
  const lineas: string[] = [];
  const errores = resultados
    .filter((r): r is { error: unknown } => Boolean(r && typeof r === "object" && "error" in r))
    .map((r) => String(r.error));
  for (const r of resultados) {
    if (!r || typeof r !== "object" || "error" in r) continue;
    for (const [k, v] of Object.entries(r as Record<string, unknown>)) {
      if (OCULTAS.test(k)) continue;
      if (typeof v === "string" || typeof v === "number") lineas.push(`• ${ETIQUETA(k)}: ${v}`);
      else if (v && typeof v === "object" && !Array.isArray(v)) {
        const simples = Object.entries(v as Record<string, unknown>).filter(([, x]) => typeof x === "string" || typeof x === "number");
        if (simples.length) lineas.push(`• ${ETIQUETA(k)}: ${simples.map(([a, x]) => `${ETIQUETA(a)} ${x}`).join(", ")}`);
      }
      if (lineas.length >= max) break;
    }
    if (lineas.length >= max) break;
  }
  if (lineas.length) return `Te dejo los datos tal como salen del sistema:\n${lineas.join("\n")}`;
  if (errores.length) return [...new Set(errores)].join("\n");
  return "No pude armar una buena respuesta esta vez. ¿Me lo preguntas de otra forma?";
}
