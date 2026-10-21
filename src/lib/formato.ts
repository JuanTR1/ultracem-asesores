/**
 * Formato es-CO (RNF-9): miles con punto y decimales con coma. «Sin dato» cuando falta el valor.
 * Se fija el formato a mano (no depende de la configuración regional del servidor).
 */
export const SIN_DATO = "Sin dato";

function agruparMiles(entero: string): string {
  return entero.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** 4653177 → «4.653.177»; (7.8295, 2) → «7,83». */
export function formatoNumero(valor: number | null | undefined, decimales = 0): string {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) return SIN_DATO;
  const negativo = valor < 0;
  const fijo = Math.abs(valor).toFixed(decimales);
  const [entero, frac] = fijo.split(".");
  const texto = agruparMiles(entero) + (frac ? `,${frac}` : "");
  return negativo && Number(fijo) !== 0 ? `-${texto}` : texto;
}

/** Fracción a porcentaje: 0.0783 → «7,83 %». */
export function formatoPorcentaje(fraccion: number | null | undefined, decimales = 2): string {
  if (fraccion === null || fraccion === undefined || !Number.isFinite(fraccion)) return SIN_DATO;
  return `${formatoNumero(fraccion * 100, decimales)} %`;
}

/** Toneladas: 4653177 → «4.653.177 t». */
export function formatoToneladas(valor: number | null | undefined, decimales = 0): string {
  const n = formatoNumero(valor, decimales);
  return n === SIN_DATO ? n : `${n} t`;
}

/** Ajuste genérico usado en pruebas y textos: `formato(4653177)` y `formato(0.0783, "%")`. */
export function formato(valor: number | null | undefined, tipo: "numero" | "%" | "t" = "numero"): string {
  if (tipo === "%") return formatoPorcentaje(valor);
  if (tipo === "t") return formatoToneladas(valor);
  return formatoNumero(valor);
}
