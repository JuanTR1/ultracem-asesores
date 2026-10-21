/** Fechas en la zona horaria del negocio (America/Bogota). */
export const ZONA_HORARIA = "America/Bogota";

export function horaBogota(fecha = new Date()): number {
  return Number(new Intl.DateTimeFormat("es-CO", { hour: "numeric", hourCycle: "h23", timeZone: ZONA_HORARIA }).format(fecha));
}

export function saludo(fecha = new Date()): string {
  const h = horaBogota(fecha);
  return h < 12 ? "Buen día" : h < 19 ? "Buenas tardes" : "Buenas noches";
}

/** Fecha de hoy en Bogotá como «AAAA-MM-DD». */
export function hoyBogota(fecha = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_HORARIA }).format(fecha);
}
