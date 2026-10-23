/**
 * Cálculos puros de las animaciones de obra (D-39). Sin DOM ni reloj: se prueban aparte.
 */

export const VARIANTES_MISION = 4;

/** Variante de la celebración de misión: al azar, sin repetir la anterior. `azar` ∈ [0, 1). */
export function siguienteVarianteMision(anterior: number | null, azar: number): number {
  const n = VARIANTES_MISION;
  if (anterior === null || anterior < 0 || anterior >= n) return Math.min(n - 1, Math.floor(azar * n));
  const k = Math.min(n - 2, Math.floor(azar * (n - 1))); // una de las otras 3
  return k >= anterior ? k + 1 : k;
}

/** Fracción de avance (0–1) acotada; null o NaN cuenta como 0. */
export const acotar = (x: number | null | undefined) => (typeof x === "number" && Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0);

/** Avance de la tarea del día antes y después de completar una misión (en %, enteros). */
export function avanceMision(hechasAntes: number, total: number): { desde: number; hasta: number } {
  if (!(total > 0)) return { desde: 0, hasta: 0 };
  const antes = Math.min(total, Math.max(0, hechasAntes));
  return { desde: Math.round((antes / total) * 100), hasta: Math.round((Math.min(total, antes + 1) / total) * 100) };
}

/** Desplazamiento del camión (px) para un % de la pista: se detiene exactamente en el % nuevo. */
export const posicionCamion = (pct: number, anchoPista: number) => (acotar(pct / 100) * Math.max(0, anchoPista));

/** stroke-dashoffset de un anillo para una fracción (el anillo llega como máximo a 100 %). */
export const dashAnillo = (fraccion: number | null, circunferencia: number) => circunferencia * (1 - acotar(fraccion));

/** Interpolación con desaceleración (ease-out cúbica), t ∈ [0, 1]. */
export const desacelera = (t: number) => 1 - Math.pow(1 - acotar(t), 3);

/** Altura de una columna de cumplimiento: 100 % = alturaMeta; se corta en `maximo` (p. ej. 120 %). */
export function alturaColumna(cumplimiento: number | null, alturaMeta: number, maximo = 1.2): number {
  const c = typeof cumplimiento === "number" && Number.isFinite(cumplimiento) ? Math.max(0, Math.min(maximo, cumplimiento)) : 0;
  return Math.round(c * alturaMeta * 10) / 10;
}

/** Nombre corto para el podio: «Natalia H.». */
export function nombreCorto(nombre: string): string {
  const p = nombre.trim().split(/\s+/);
  return p.length > 1 ? `${p[0]} ${p[1][0]}.` : p[0] ?? "";
}

/**
 * #12 Racha como muro de la SEMANA ACTUAL (D-49): 5 casillas de lunes a viernes (hora de Bogotá);
 * cada día con actividad pone su ladrillo. El sábado con actividad es un ladrillo dorado de bonus
 * (no es obligatorio y no rompe nada). Las semanas completas (5 de 5) seguidas de la racha actual
 * se cuentan aparte. El número de la racha sigue D-09 (racha() en gamificacion.ts). Si la racha se
 * corta no se derrumba nada.
 */
export type DiaMuro = { letra: "L" | "M" | "X" | "J" | "V"; fecha: string; ladrillo: boolean; futuro: boolean };
export type MuroSemana = { dias: DiaMuro[]; bonus: boolean; colocados: number; completa: boolean; muros: number; nuevo: boolean; texto: string };

const sumar = (fecha: string, n: number) => {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const diaSemana = (fecha: string) => new Date(`${fecha}T12:00:00Z`).getUTCDay();
/** Lunes de la semana de una fecha; el domingo pertenece a la semana que acaba de terminar. */
export const lunesDe = (fecha: string) => {
  const dow = diaSemana(fecha);
  return sumar(fecha, dow === 0 ? -6 : 1 - dow);
};
const LETRAS = ["L", "M", "X", "J", "V"] as const;

export function muroSemana(actividad: Iterable<string>, hoy: string): MuroSemana {
  const hechos = new Set(actividad);
  const lunes = lunesDe(hoy);
  const dias = LETRAS.map((letra, i) => {
    const fecha = sumar(lunes, i);
    return { letra, fecha, ladrillo: hechos.has(fecha), futuro: fecha > hoy };
  });
  const bonus = hechos.has(sumar(lunes, 5));
  const colocados = dias.filter((d) => d.ladrillo).length;
  const completa = colocados === 5;
  // La racha sigue viva si no falta ningún día hábil ya pasado de esta semana (hoy aún no cuenta).
  const viva = dias.every((d) => d.ladrillo || d.fecha >= hoy);
  let muros = 0;
  if (viva)
    for (let semana = sumar(lunes, -7); muros < 520; semana = sumar(semana, -7)) {
      if (![0, 1, 2, 3, 4].every((k) => hechos.has(sumar(semana, k)))) break;
      muros++;
    }
  const nuevo = muros > 0 && diaSemana(hoy) === 1;
  const texto = (completa ? "¡Semana completa!" : `Semana: ${colocados} de 5`) + (bonus ? " + bonus de sábado" : "");
  return { dias, bonus, colocados, completa, muros, nuevo, texto };
}

/** #13 Dígitos para el odómetro: «10.500» → ["1","0",".","5","0","0"]. */
export const digitosOdometro = (valor: number) => Math.max(0, Math.round(valor)).toLocaleString("es-CO").replace(/,/g, ".").split("");
