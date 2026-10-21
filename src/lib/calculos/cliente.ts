/**
 * Estado y color de cada cliente (REQUISITOS §4.4 y §4.5).
 * `historial` son las toneladas por mes del período, en orden (ene … jul); el último es M.
 * Un mes sin compra cuenta como 0.
 */
import { EPS } from "./participacion";

export type TipoCliente = "atendido" | "potencial";
export type EstadoCliente = "activo" | "nuevo" | "recuperado" | "por_recuperar" | "potencial";
export type ColorCliente = "verde" | "amarillo" | "rojo";

/** Compró en alguno de los últimos 3 meses (M−2…M). */
export function compraReciente(historial: readonly number[]): boolean {
  return historial.slice(-3).some((t) => t > 0);
}

/** Hubo 3 meses o más seguidos sin compra y luego volvió a comprar, dentro del período. */
export function volvioDespuesDePausa(historial: readonly number[], mesesPausa = 3): boolean {
  let ceros = 0;
  for (const t of historial) {
    if (t > 0) {
      if (ceros >= mesesPausa) return true;
      ceros = 0;
    } else ceros++;
  }
  return false;
}

/**
 * Estado del cliente (§4.4):
 * - potencial: no atendido (tipo potencial).
 * - nuevo: su primera compra está dentro del período (cuenta como activo).
 * - recuperado: volvió a comprar tras 3+ meses sin compra (cuenta como activo).
 * - activo: compró en los últimos 3 meses.
 * - por recuperar: compraba antes y no ha comprado en los últimos 3 meses.
 */
export function estadoCliente(
  tipo: TipoCliente,
  historial: readonly number[],
  fechaPrimeraCompra: string | null,
  inicioPeriodo: string,
): EstadoCliente {
  if (tipo === "potencial") return "potencial";
  if (!compraReciente(historial)) return "por_recuperar";
  if (fechaPrimeraCompra && fechaPrimeraCompra >= inicioPeriodo) return "nuevo";
  if (volvioDespuesDePausa(historial)) return "recuperado";
  return "activo";
}

export const cuentaComoActivo = (e: EstadoCliente) => e === "activo" || e === "nuevo" || e === "recuperado";

/**
 * Color (§4.5, D-10): base = promedio de M−3, M−2, M−1; ratio = M / base.
 * Verde ≥ 100 % · Amarillo 80 %–99 % · Rojo < 80 % o sin compra en M. Base 0 con compra en M → verde.
 * Potenciales: sin color (null).
 */
export function colorCliente(tipo: TipoCliente, historial: readonly number[]): ColorCliente | null {
  if (tipo === "potencial") return null;
  const n = historial.length;
  const m = n > 0 ? historial[n - 1] : 0;
  if (!(m > 0)) return "rojo";
  const previos = historial.slice(Math.max(0, n - 4), n - 1);
  const base = previos.length ? previos.reduce((s, t) => s + t, 0) / 3 : 0;
  if (!(base > 0)) return "verde";
  const ratio = m / base;
  if (ratio >= 1 - EPS) return "verde";
  if (ratio >= 0.8 - EPS) return "amarillo";
  return "rojo";
}

/** Base de comparación del color: promedio de los 3 meses anteriores a M. */
export function baseColor(historial: readonly number[]): number {
  const n = historial.length;
  return historial.slice(Math.max(0, n - 4), n - 1).reduce((s, t) => s + t, 0) / 3;
}
