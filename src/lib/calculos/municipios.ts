/** Prioridad de municipios y alerta de concentración (REQUISITOS §4.8). */
import type { ColorSemaforo } from "./participacion";

export const UMBRAL_CONCENTRACION = 0.65;

/** Caída de volumen: último mes por debajo del 80 % del promedio de los 3 anteriores. */
export function hayCaidaVolumen(historialMensual: readonly number[]): boolean {
  const n = historialMensual.length;
  if (n < 4) return false;
  const base = (historialMensual[n - 4] + historialMensual[n - 3] + historialMensual[n - 2]) / 3;
  if (!(base > 0)) return false;
  return historialMensual[n - 1] < 0.8 * base;
}

export type MotivoPrioridad = "sin_compra" | "caida" | "baja_participacion" | "potencial_alto" | "resto";

export type EntradaPrioridad = {
  conCompra: boolean;
  caida: boolean;
  semaforo: ColorSemaforo;
  potencial: "alto" | "medio" | "bajo";
  oportunidadT: number;
};

/** (1) sin compra · (2) caída de volumen · (3) participación baja (semáforo rojo) · (4) potencial alto. */
export function motivoPrioridad(m: EntradaPrioridad): MotivoPrioridad {
  if (!m.conCompra) return "sin_compra";
  if (m.caida) return "caida";
  if (m.semaforo === "rojo") return "baja_participacion";
  if (m.potencial === "alto") return "potencial_alto";
  return "resto";
}

const RANGO: Record<MotivoPrioridad, number> = { sin_compra: 0, caida: 1, baja_participacion: 2, potencial_alto: 3, resto: 4 };

/** Rango de prioridad (0 = más urgente). */
export const rangoMotivo = (m: MotivoPrioridad) => RANGO[m];

const RANGO_POTENCIAL = { alto: 0, medio: 1, bajo: 2 } as const;
/** Rango del potencial constructivo (0 = alto). */
export const rangoPotencial = (p: "alto" | "medio" | "bajo") => RANGO_POTENCIAL[p] ?? 3;

/**
 * Ordena por prioridad §4.8; dentro del mismo motivo, primero el potencial constructivo más alto
 * y luego la mayor oportunidad en t. No modifica la lista.
 */
export function ordenarPorPrioridad<T extends EntradaPrioridad>(lista: readonly T[]): T[] {
  return [...lista].sort(
    (a, b) =>
      RANGO[motivoPrioridad(a)] - RANGO[motivoPrioridad(b)] ||
      rangoPotencial(a.potencial) - rangoPotencial(b.potencial) ||
      b.oportunidadT - a.oportunidadT,
  );
}

/** Peso de la capital en el mercado del departamento. */
export function pesoCapital(mercadoCapitalT: number, mercadoDepartamentoT: number): number | null {
  if (!(mercadoDepartamentoT > 0)) return null;
  return mercadoCapitalT / mercadoDepartamentoT;
}

/** Alerta si la capital pesa más del 65 % del mercado del departamento. */
export function alertaConcentracion(mercadoCapitalT: number, mercadoDepartamentoT: number): boolean {
  const p = pesoCapital(mercadoCapitalT, mercadoDepartamentoT);
  return p !== null && p > UMBRAL_CONCENTRACION;
}
