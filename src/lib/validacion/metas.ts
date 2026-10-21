/**
 * Validación de metas (RF-A5). La misma función se usa en el navegador y en el servidor.
 * - Participación objetivo: entre 0,1 % y 100 %, hasta 2 decimales (acepta coma o punto).
 * - Clientes objetivo: entero entre 1 y 500.
 */
export type ErroresMeta = { participacion?: string; clientes?: string };
export type MetaValida = { participacionObjetivo: number; clientesObjetivo: number };

/** Número con signo opcional y decimales con coma o punto (sin notación científica). */
const NUMERO = /^-?\d+([.,]\d+)?$/;
/** Entero con signo opcional. */
const ENTERO = /^-?\d+$/;
/** Entero con puntos de miles es-CO (1.000, 12.500). */
const MILES = /^\d{1,3}(\.\d{3})+$/;

export function validarMeta(
  participacionTexto: unknown,
  clientesTexto: unknown,
): { ok: true; valor: MetaValida } | { ok: false; errores: ErroresMeta } {
  const errores: ErroresMeta = {};
  const p = typeof participacionTexto === "string" ? participacionTexto.trim().replace(/\s|%/g, "") : "";
  const c = typeof clientesTexto === "string" ? clientesTexto.trim() : "";

  let porcentaje = Number.NaN;
  if (!p) errores.participacion = "Escribe la participación objetivo.";
  else if (!NUMERO.test(p)) errores.participacion = "Escribe un número, por ejemplo 23,5.";
  else {
    const [, dec = ""] = p.replace("-", "").split(/[.,]/);
    porcentaje = Number(p.replace(",", "."));
    if (porcentaje < 0.1 || porcentaje > 100) errores.participacion = "Debe estar entre 0,1 % y 100 %.";
    else if (dec.length > 2) errores.participacion = "Usa máximo 2 decimales.";
  }

  let clientes = Number.NaN;
  if (!c) errores.clientes = "Escribe los clientes objetivo.";
  else if (ENTERO.test(c) || MILES.test(c)) {
    // En es-CO el punto separa miles: «1.000» es mil (fuera de rango), no uno (N1 del QA).
    clientes = Number(c.replace(/\./g, ""));
    if (clientes < 1 || clientes > 500) errores.clientes = "Debe estar entre 1 y 500.";
  } else if (NUMERO.test(c)) {
    // Con decimales («2,5», «1.0»): fuera de rango → mensaje de rango; dentro → pedir entero.
    const valor = Number(c.replace(",", "."));
    errores.clientes = valor < 1 || valor > 500 ? "Debe estar entre 1 y 500." : "Escribe un número entero, sin decimales.";
  } else errores.clientes = "Escribe un número entero, por ejemplo 50.";

  if (errores.participacion || errores.clientes) return { ok: false, errores };
  // Se guarda como fracción con 4 decimales (23,57 % → 0,2357), igual que la columna numeric(7,4).
  return { ok: true, valor: { participacionObjetivo: Math.round(porcentaje * 100) / 10000, clientesObjetivo: clientes } };
}
