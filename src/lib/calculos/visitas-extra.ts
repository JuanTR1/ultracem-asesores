/**
 * Visitas extra desde «Mis clientes» (B29, D-55). Reglas puras; la base las vuelve a comprobar en
 * `registrar_visita_extra()` (0008) para que no dependan del navegador.
 * - Hasta MAX_VISITAS_EXTRA_DIA al día, fuera de la tarea diaria.
 * - Valen PUNTOS_VISITA_EXTRA (menos que una misión: 10 + bono).
 * - Solo clientes en riesgo (rojo), en seguimiento (amarillo) o potenciales, que NO estén en la
 *   tarea de hoy, y cada cliente a lo sumo una vez cada DIAS_ENTRE_VISITAS_EXTRA días.
 */
export const MAX_VISITAS_EXTRA_DIA = 3;
export const PUNTOS_VISITA_EXTRA = 5;
export const DIAS_ENTRE_VISITAS_EXTRA = 7;

export type EstadoVisitaExtra = "rojo" | "amarillo" | "potencial";
export type VisitaExtra = { cliente_id: string; fecha: string; estado_cliente: string };

export type MotivoNoElegible = "al_dia" | "en_tarea" | "repetida" | "reciente" | "tope";
export const TEXTO_MOTIVO: Record<MotivoNoElegible, string> = {
  al_dia: "Este cliente está al día: las visitas extra son para clientes en riesgo, en seguimiento o potenciales.",
  en_tarea: "Ya está en tu tarea de hoy; complétala allá.",
  repetida: "Ya registraste tu visita extra a este cliente hoy.",
  reciente: `Ya lo visitaste esta semana. Una visita extra por cliente cada ${DIAS_ENTRE_VISITAS_EXTRA} días.`,
  tope: `Hoy ya hiciste tus ${MAX_VISITAS_EXTRA_DIA} visitas extra. Mañana tienes ${MAX_VISITAS_EXTRA_DIA} más.`,
};

/** Estado que se guarda con la visita, o null si el cliente no aplica (verde). */
export function estadoVisitaExtra(c: { color: "verde" | "amarillo" | "rojo" | null }): EstadoVisitaExtra | null {
  if (c.color === null) return "potencial";
  return c.color === "verde" ? null : c.color;
}

/** Días entre dos fechas «AAAA-MM-DD» (b − a). */
export function diasEntre(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);
}

/** Visitas extra hechas hoy. */
export const visitasHoy = (visitas: readonly VisitaExtra[], hoy: string) => visitas.filter((v) => v.fecha === hoy).length;

/**
 * ¿Puede el asesor registrar hoy una visita extra a este cliente? Devuelve el estado a guardar o
 * el motivo por el que no. `enTareaHoy` son los ids de cliente de la tarea del día.
 */
export function elegibilidadVisitaExtra(
  c: { id: string; color: "verde" | "amarillo" | "rojo" | null },
  ctx: { enTareaHoy: ReadonlySet<string>; visitas: readonly VisitaExtra[]; hoy: string },
): { ok: true; estado: EstadoVisitaExtra } | { ok: false; motivo: MotivoNoElegible } {
  const estado = estadoVisitaExtra(c);
  if (!estado) return { ok: false, motivo: "al_dia" };
  if (ctx.enTareaHoy.has(c.id)) return { ok: false, motivo: "en_tarea" };
  const mias = ctx.visitas.filter((v) => v.cliente_id === c.id);
  if (mias.some((v) => v.fecha === ctx.hoy)) return { ok: false, motivo: "repetida" };
  if (mias.some((v) => v.fecha < ctx.hoy && diasEntre(v.fecha, ctx.hoy) < DIAS_ENTRE_VISITAS_EXTRA)) return { ok: false, motivo: "reciente" };
  if (visitasHoy(ctx.visitas, ctx.hoy) >= MAX_VISITAS_EXTRA_DIA) return { ok: false, motivo: "tope" };
  return { ok: true, estado };
}
