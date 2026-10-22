/**
 * Puntos, niveles, racha y estado de Cemi (REQUISITOS §4.6 y §4.7, D-08, D-09).
 * Funciones puras: las fechas entran como «AAAA-MM-DD» (día de Bogotá).
 */
import type { EstadoCemi } from "@/components/Cemi";
import type { TipoAccion } from "@/lib/tarea/reglas";

/** Puntos por acción (D-08, actualizado en D-37: cliente recuperado vale 50, igual que nuevo). */
export const PUNTOS = {
  sugerencia_hecha: 10,
  recuperado: 50,
  nuevo: 50,
  subir_pedido: 20,
  municipio_nuevo: 40,
} as const;
export type AccionPuntos = keyof typeof PUNTOS;
export type ResultadoSugerencia = Exclude<AccionPuntos, "sugerencia_hecha">;
export const RESULTADOS: readonly ResultadoSugerencia[] = ["recuperado", "nuevo", "subir_pedido", "municipio_nuevo"];

/** Nombre corto del bono (para «+60 pts · cliente recuperado» y el historial de Logros). */
export const ETIQUETA_RESULTADO: Record<ResultadoSugerencia, string> = {
  recuperado: "cliente recuperado",
  nuevo: "cliente nuevo",
  subir_pedido: "pedido más grande",
  municipio_nuevo: "municipio nuevo",
};

/**
 * Antitrampa (D-37): el asesor ya no declara el resultado. El bono lo decide el SISTEMA según el
 * tipo de misión que asignó (tarea_items.tipo_accion): recuperar → recuperado (+50), nuevo → nuevo
 * (+50), municipio_sin_compra → municipio_nuevo (+40), subir_pedido → subir_pedido (+20).
 */
export const BONO_POR_MISION: Record<TipoAccion, ResultadoSugerencia> = {
  recuperar: "recuperado",
  nuevo: "nuevo",
  municipio_sin_compra: "municipio_nuevo",
  subir_pedido: "subir_pedido",
};

export function esTipoMision(x: unknown): x is TipoAccion {
  return typeof x === "string" && Object.prototype.hasOwnProperty.call(BONO_POR_MISION, x);
}

/** Eventos de puntos al completar una misión: 10 por misión completada + el bono de su tipo. */
export function eventosMision(tipo: TipoAccion): { accion: AccionPuntos; puntos: number }[] {
  const bono = BONO_POR_MISION[tipo];
  return [
    { accion: "sugerencia_hecha", puntos: PUNTOS.sugerencia_hecha },
    { accion: bono, puntos: PUNTOS[bono] },
  ];
}

/** Puntos totales de una misión (lo que muestra el botón «Misión completada · +N pts»). */
export const puntosMision = (tipo: TipoAccion) => totalPuntos(eventosMision(tipo));

export const totalPuntos = (eventos: readonly { puntos: number }[]) => eventos.reduce((s, e) => s + Number(e.puntos || 0), 0);

export type Nivel = { orden: number; nombre: string; puntos_min: number; premio_simbolico: string };
export type PosicionNivel = { actual: Nivel; indice: number; siguiente: Nivel | null; faltan: number | null; avance: number };

/**
 * Nivel según los puntos ACUMULADOS (nunca bajan: canjear premios no los resta, D-32) y cuánto
 * falta para el siguiente. Umbrales en la tabla niveles: 0 · 1.000 · 3.000 · 6.000 · 10.000.
 */
export function nivelDe(puntos: number, niveles: readonly Nivel[]): PosicionNivel | null {
  const orden = [...niveles].sort((a, b) => a.puntos_min - b.puntos_min);
  if (!orden.length) return null;
  let i = 0;
  orden.forEach((n, k) => {
    if (puntos >= n.puntos_min) i = k;
  });
  const actual = orden[i];
  const siguiente = orden[i + 1] ?? null;
  const tramo = siguiente ? siguiente.puntos_min - actual.puntos_min : 0;
  return {
    actual,
    indice: i,
    siguiente,
    faltan: siguiente ? Math.max(0, siguiente.puntos_min - puntos) : null,
    avance: siguiente && tramo > 0 ? Math.min(1, (puntos - actual.puntos_min) / tramo) : 1,
  };
}

// ---------- Racha (D-09) ----------
function diaSemana(fecha: string): number {
  return new Date(`${fecha}T12:00:00Z`).getUTCDay(); // 0 domingo … 6 sábado
}
function diaAnterior(fecha: string): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Días hábiles seguidos con al menos una sugerencia hecha.
 * - Lunes a viernes: el día sin actividad rompe la racha.
 * - Sábado con actividad suma; sábado sin actividad no rompe. Domingo no cuenta.
 * - Hoy sin actividad todavía no rompe (el día no ha terminado).
 */
export function racha(fechasConActividad: Iterable<string>, hoy: string): number {
  const dias = new Set(fechasConActividad);
  let d = dias.has(hoy) ? hoy : diaAnterior(hoy);
  let cuenta = 0;
  for (let i = 0; i < 800; i++) {
    const dow = diaSemana(d);
    if (dow === 0) {
      d = diaAnterior(d);
      continue;
    }
    if (dow === 6) {
      if (dias.has(d)) cuenta++;
      d = diaAnterior(d);
      continue;
    }
    if (!dias.has(d)) break;
    cuenta++;
    d = diaAnterior(d);
  }
  return cuenta;
}

// ---------- Cemi (§4.7) ----------
/** Descansando sin actividad · Atento < 40 % · Contento 40–79 % · Feliz 80–99 % · ¡Meta cumplida! ≥ 100 %. */
export function estadoCemi(hechas: number, total: number): EstadoCemi {
  if (!(total > 0) || !(hechas > 0)) return "descansando";
  const avance = hechas / total;
  if (avance >= 1) return "cumplida";
  if (avance >= 0.8 - 1e-9) return "feliz";
  if (avance >= 0.4 - 1e-9) return "contento";
  return "atento";
}
