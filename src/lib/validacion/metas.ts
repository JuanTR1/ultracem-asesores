/**
 * Validación de metas (RF-A5). La misma función se usa en el navegador y en el servidor.
 * - Participación objetivo: entre 0,1 % y 100 %, hasta 2 decimales (acepta coma o punto).
 * - Clientes objetivo: entero entre 1 y 500.
 */
export type ErroresMeta = { participacion?: string; clientes?: string };
export type MetaValida = { participacionObjetivo: number; clientesObjetivo: number };

/** Número con signo opcional y decimales con coma o punto (sin notación científica). */
const NUMERO = /^-?\d+([.,]\d+)?$/;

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
  else if (!NUMERO.test(c)) errores.clientes = "Escribe un número entero, por ejemplo 50.";
  else {
    clientes = Number(c.replace(",", "."));
    // Primero el rango (un negativo es «fuera de rango», no «con decimales»); luego que sea entero.
    if (clientes < 1 || clientes > 500) errores.clientes = "Debe estar entre 1 y 500.";
    else if (!Number.isInteger(clientes)) errores.clientes = "Escribe un número entero, sin decimales.";
  }

  if (errores.participacion || errores.clientes) return { ok: false, errores };
  // Se guarda como fracción con 4 decimales (23,57 % → 0,2357), igual que la columna numeric(7,4).
  return { ok: true, valor: { participacionObjetivo: Math.round(porcentaje * 100) / 10000, clientesObjetivo: clientes } };
}
