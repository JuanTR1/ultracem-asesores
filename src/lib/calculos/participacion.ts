/**
 * Participación, oportunidad, Atacar/Defender y semáforo de participación (REQUISITOS §4.1 y §4.2).
 * Funciones puras: sin cifras fijas, todo entra por parámetro (los datos salen de la BD).
 */

/** Tolerancia para comparar fracciones (0,08 / 0,1 da 0,7999999… en coma flotante). */
export const EPS = 1e-9;

export type ColorSemaforo = "verde" | "amarillo" | "rojo" | "sin_dato";
export type EstadoZona = "Atacar" | "Defender";

/** ventas / mercado. null si no hay mercado (no se puede calcular). */
export function participacion(ventasT: number, mercadoT: number): number | null {
  if (!(mercadoT > 0)) return null;
  return ventasT / mercadoT;
}

export function objetivoT(participacionObjetivo: number, mercadoT: number): number {
  return participacionObjetivo * mercadoT;
}

/** max(0, objetivo_t − ventas). */
export function oportunidadT(ventasT: number, mercadoT: number, participacionObjetivo: number): number {
  return Math.max(0, objetivoT(participacionObjetivo, mercadoT) - ventasT);
}

/** Defender si la participación ya alcanza el objetivo (oportunidad 0); si no, Atacar. */
export function estadoZona(ventasT: number, mercadoT: number, participacionObjetivo: number): EstadoZona {
  const p = participacion(ventasT, mercadoT);
  if (p === null) return "Atacar";
  return p >= participacionObjetivo - EPS ? "Defender" : "Atacar";
}

/** ventas / objetivo_t (puede pasar de 1). */
export function avanceHaciaMeta(ventasT: number, objetivo: number): number | null {
  if (!(objetivo > 0)) return null;
  return ventasT / objetivo;
}

/** Oportunidad nacional repartida entre los asesores (≈ 5.611 t con 18 asesores). */
export function aportePorAsesor(oportunidadNacionalT: number, numeroAsesores: number): number | null {
  if (!(numeroAsesores > 0)) return null;
  return oportunidadNacionalT / numeroAsesores;
}

/**
 * Semáforo de participación relativo al objetivo (D-14):
 * verde ≥ objetivo · amarillo ≥ 0,8 × objetivo · rojo por debajo. Con objetivo 10 % reproduce
 * los cortes del PRD (≥ 10 % verde, 8 %–9,99 % amarillo, < 8 % rojo).
 */
export function semaforoParticipacion(part: number | null | undefined, participacionObjetivo: number): ColorSemaforo {
  if (part === null || part === undefined || !Number.isFinite(part) || !(participacionObjetivo > 0)) return "sin_dato";
  const r = part / participacionObjetivo;
  if (r >= 1 - EPS) return "verde";
  if (r >= 0.8 - EPS) return "amarillo";
  return "rojo";
}

export type ResumenParticipacion = {
  mercadoT: number;
  ventasT: number;
  participacion: number | null;
  participacionObjetivo: number;
  objetivoT: number;
  oportunidadT: number;
  avance: number | null;
  estado: EstadoZona;
  semaforo: ColorSemaforo;
};

/** Todo lo de §4.1–§4.2 para una zona (nación, departamento o municipio). */
export function resumenParticipacion(ventasT: number, mercadoT: number, participacionObjetivo: number): ResumenParticipacion {
  const p = participacion(ventasT, mercadoT);
  const obj = objetivoT(participacionObjetivo, mercadoT);
  return {
    mercadoT,
    ventasT,
    participacion: p,
    participacionObjetivo,
    objetivoT: obj,
    oportunidadT: oportunidadT(ventasT, mercadoT, participacionObjetivo),
    avance: avanceHaciaMeta(ventasT, obj),
    estado: estadoZona(ventasT, mercadoT, participacionObjetivo),
    semaforo: semaforoParticipacion(p, participacionObjetivo),
  };
}
