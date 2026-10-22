/**
 * Ranking semanal por departamento (D-25). Funciones puras: sin BD ni reloj implícito.
 * - Semana: lunes 00:00 a sábado 23:59:59 en America/Bogota (UTC−5, sin horario de verano).
 *   El domingo no cuenta.
 * - Métrica: tareas realizadas en la semana. Hoy la única fuente son las sugerencias de la tarea
 *   del día marcadas como hechas; «actividades extra» se sumarán como otra fuente de `realizadas`.
 * - Desempate: más puntos de la semana; luego quien completó antes su última tarea; luego el nombre.
 * - Solo hay ranking en departamentos con 3 o más asesores.
 */

export const MIN_ASESORES_RANKING = 3;
/** Semanas que se pueden consultar y premiar: la actual y las 8 anteriores (D-30). */
export const SEMANAS_SELECCIONABLES = 8;
const DESFASE_BOGOTA_H = 5; // America/Bogota = UTC−5 todo el año

export type Premio = { puesto: 1 | 2 | 3; nombre: string; detalle: string };
/** Premios propuestos para el top 3 (pendientes de aprobación de Ultracem). */
export const PREMIOS: readonly Premio[] = [
  { puesto: 1, nombre: "Tarjeta de regalo Dollarcity de $60.000", detalle: "tarjeta de regalo por $60.000" },
  { puesto: 2, nombre: "Bono de 50 % de descuento en gasolina", detalle: "tope de $80.000, válido 30 días" },
  { puesto: 3, nombre: "Bono de 20 % de descuento en una boleta de cine", detalle: "para una boleta" },
];
export const premioDePuesto = (puesto: number) => PREMIOS.find((p) => p.puesto === puesto) ?? null;

// ---------- Fechas ----------
function aFecha(iso: string): Date {
  return new Date(`${iso}T12:00:00Z`);
}
function sumarDias(fecha: string, dias: number): string {
  const d = aFecha(fecha);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}
/** Fecha calendario en Bogotá de un instante. */
export function fechaBogota(instante: Date): string {
  return new Date(instante.getTime() - DESFASE_BOGOTA_H * 3600_000).toISOString().slice(0, 10);
}

/**
 * Lunes de la semana a la que pertenece una fecha de Bogotá. El domingo pertenece a la semana
 * que acaba de terminar (lunes–sábado anteriores), aunque no cuente para el ranking.
 */
export function lunesDeSemana(fecha: string): string {
  const dow = aFecha(fecha).getUTCDay(); // 0 domingo … 6 sábado
  return sumarDias(fecha, dow === 0 ? -6 : 1 - dow);
}

export type RangoSemana = {
  lunes: string;
  sabado: string;
  /** Instante de inicio (lunes 00:00 Bogotá) en ISO UTC, incluido. */
  desde: string;
  /** Instante de fin (domingo 00:00 Bogotá) en ISO UTC, excluido: el sábado cuenta hasta 23:59:59. */
  hasta: string;
};

export function rangoSemana(lunes: string): RangoSemana {
  const hh = String(DESFASE_BOGOTA_H).padStart(2, "0");
  return {
    lunes,
    sabado: sumarDias(lunes, 5),
    desde: `${lunes}T${hh}:00:00.000Z`,
    hasta: `${sumarDias(lunes, 6)}T${hh}:00:00.000Z`,
  };
}

export const enRango = (instante: string | Date, r: RangoSemana) => {
  const t = new Date(instante).getTime();
  return t >= Date.parse(r.desde) && t < Date.parse(r.hasta);
};
/** La fecha (día de Bogotá) cae entre lunes y sábado. */
export const fechaEnSemana = (fecha: string, r: RangoSemana) => fecha >= r.lunes && fecha <= r.sabado;

/** Una semana está cerrada cuando ya pasó el sábado 23:59:59 de Bogotá. */
export const semanaCerrada = (lunes: string, ahora: Date) => ahora.getTime() >= Date.parse(rangoSemana(lunes).hasta);

/** Lunes de la semana en curso y de las `n` anteriores (la más reciente primero). */
export function semanasRecientes(ahora: Date, n = 8): string[] {
  const actual = lunesDeSemana(fechaBogota(ahora));
  return Array.from({ length: n + 1 }, (_, i) => sumarDias(actual, -7 * i));
}

/** Valida un «AAAA-MM-DD» de lunes; devuelve null si no lo es. */
export function lunesValido(x: unknown): string | null {
  if (typeof x !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return null;
  const d = aFecha(x);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== x || d.getUTCDay() !== 1) return null;
  return x;
}

// ---------- Cálculo ----------
export type AsesorRanking = { id: string; nombre: string; departamento_id: string };
export type DepartamentoRanking = { id: string; nombre: string };
/** Una tarea realizada (de cualquier fuente: sugerencias hechas hoy; actividades extra a futuro). */
export type Realizada = { asesor_id: string; cuando: string };
export type PuntosSemana = { asesor_id: string; puntos: number; fecha: string };

export type FilaRanking = { asesor_id: string; nombre: string; tareas: number; puntos: number; ultima: string | null; puesto: number };
export type RankingDepartamento = {
  departamento: DepartamentoRanking;
  valido: boolean;
  asesores: number;
  filas: FilaRanking[];
};

export function calcularRanking(entrada: {
  rango: RangoSemana;
  departamentos: readonly DepartamentoRanking[];
  asesores: readonly AsesorRanking[];
  realizadas: readonly Realizada[];
  puntos: readonly PuntosSemana[];
}): RankingDepartamento[] {
  const { rango } = entrada;
  const tareas = new Map<string, number>();
  const ultima = new Map<string, number>();
  for (const r of entrada.realizadas) {
    if (!enRango(r.cuando, rango)) continue; // defensivo: solo lunes–sábado de Bogotá
    tareas.set(r.asesor_id, (tareas.get(r.asesor_id) ?? 0) + 1);
    const t = Date.parse(r.cuando);
    ultima.set(r.asesor_id, Math.max(ultima.get(r.asesor_id) ?? 0, t));
  }
  const puntos = new Map<string, number>();
  for (const p of entrada.puntos) {
    if (!fechaEnSemana(p.fecha, rango)) continue;
    puntos.set(p.asesor_id, (puntos.get(p.asesor_id) ?? 0) + Number(p.puntos || 0));
  }

  return entrada.departamentos.map((dep) => {
    const del = entrada.asesores.filter((a) => a.departamento_id === dep.id);
    const filas = del
      .map((a) => ({
        asesor_id: a.id,
        nombre: a.nombre,
        tareas: tareas.get(a.id) ?? 0,
        puntos: puntos.get(a.id) ?? 0,
        ultimaMs: ultima.get(a.id) ?? Number.POSITIVE_INFINITY,
      }))
      .sort(
        (x, y) =>
          y.tareas - x.tareas ||
          y.puntos - x.puntos ||
          x.ultimaMs - y.ultimaMs || // quien terminó antes su última tarea
          x.nombre.localeCompare(y.nombre, "es"),
      )
      .map((f, i) => ({
        asesor_id: f.asesor_id,
        nombre: f.nombre,
        tareas: f.tareas,
        puntos: f.puntos,
        ultima: Number.isFinite(f.ultimaMs) ? new Date(f.ultimaMs).toISOString() : null,
        puesto: i + 1,
      }));
    return { departamento: dep, valido: del.length >= MIN_ASESORES_RANKING, asesores: del.length, filas };
  });
}

/**
 * Lo único que puede ver un asesor (RNF-5: sin compararlo con compañeros): su departamento,
 * si hay ranking, su puesto y sus tareas. Ningún nombre ni cifra de otros asesores.
 */
export type PosicionAsesor = { departamento: string; valido: boolean; puesto: number | null; tareas: number };

export function posicionDeAsesor(ranking: readonly RankingDepartamento[], asesorId: string): PosicionAsesor | null {
  const dep = ranking.find((r) => r.filas.some((f) => f.asesor_id === asesorId));
  if (!dep) return null;
  const fila = dep.filas.find((f) => f.asesor_id === asesorId)!;
  return { departamento: dep.departamento.nombre, valido: dep.valido, puesto: dep.valido ? fila.puesto : null, tareas: fila.tareas };
}

/** Reglas para asignar o entregar un premio: solo el supervisor, solo semanas cerradas y top 3 de un ranking válido. */
export function validarAsignacion(p: {
  rol: string | null;
  lunes: string | null;
  ahora: Date;
  puesto: number;
  valido: boolean;
  /** Tareas realizadas por el asesor de ese puesto (D-30: sin tareas no hay premio). */
  tareas?: number;
}): string | null {
  if (p.rol !== "admin") return "Solo el supervisor puede asignar premios.";
  if (!p.lunes || !semanasRecientes(p.ahora, SEMANAS_SELECCIONABLES).includes(p.lunes)) return "Semana no válida.";
  if (!semanaCerrada(p.lunes, p.ahora)) return "La semana aún no termina: el ranking es provisional.";
  if (!p.valido) return "Este departamento no tiene ranking (menos de 3 asesores).";
  if (![1, 2, 3].includes(p.puesto)) return "Solo se premia el top 3.";
  if (p.tareas !== undefined && p.tareas <= 0) return "No se premia a quien no tuvo tareas realizadas en la semana.";
  return null;
}
