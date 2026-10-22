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
 * #12 Racha como muro de ladrillos (regla del diseñador): 7 ladrillos por muro; el número de la
 * racha nunca se reinicia; los muros terminados se cuentan aparte. Si la racha se corta no se
 * derrumba nada (simplemente vuelve a empezar desde 0).
 */
export type EstadoRacha = { dias: number; enMuro: number; muros: number; nuevo: boolean; completo: boolean; texto: string };
export function estadoRacha(dias: number): EstadoRacha {
  const n = Math.max(0, Math.floor(Number.isFinite(dias) ? dias : 0));
  if (n === 0) return { dias: 0, enMuro: 0, muros: 0, nuevo: false, completo: false, texto: "Empieza un muro nuevo hoy: marca tu primera misión." };
  const enMuro = ((n - 1) % 7) + 1;
  const muros = Math.floor((n - 1) / 7);
  const nuevo = n > 7 && enMuro === 1;
  const completo = enMuro === 7;
  const plural = (k: number) => `${k} ${k === 1 ? "muro terminado" : "muros terminados"}`;
  const texto = completo
    ? `¡Semana completa! Muro ${muros + 1} terminado.`
    : nuevo
      ? `¡Muro nuevo! Ya tienes ${plural(muros)}.`
      : `Muro ${muros + 1}: ${enMuro} de 7 ladrillos. Uno más cada día que trabajas.`;
  return { dias: n, enMuro, muros, nuevo, completo, texto };
}

/** #13 Dígitos para el odómetro: «10.500» → ["1","0",".","5","0","0"]. */
export const digitosOdometro = (valor: number) => Math.max(0, Math.round(valor)).toLocaleString("es-CO").replace(/,/g, ".").split("");
