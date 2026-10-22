/**
 * Mapa de calor de zonas (D-29). El color es el mismo semáforo de la tabla (D-14: participación
 * frente al objetivo de cada zona); la intensidad dice qué tan lejos está del objetivo, para que
 * se note dónde va mejor (verde más intenso) y dónde peor (rojo más intenso).
 */
import type { ColorSemaforo } from "./participacion";

/** Opacidad del relleno entre 0,45 y 1 según la distancia al objetivo. */
export function intensidadMapa(participacion: number | null, objetivo: number | null, semaforo: ColorSemaforo): number {
  if (semaforo === "sin_dato" || participacion === null || !objetivo || objetivo <= 0) return 0.45;
  const r = participacion / objetivo;
  const lim = (x: number) => Math.min(1, Math.max(0, x));
  let t: number;
  if (semaforo === "verde") t = lim((r - 1) / 0.3); // 100 % → 130 % o más del objetivo
  else if (semaforo === "amarillo") t = lim((1 - r) / 0.2); // 100 % → 80 % del objetivo
  else t = lim((0.8 - r) / 0.4); // 80 % → 40 % o menos del objetivo
  return Math.round((0.45 + 0.55 * t) * 100) / 100;
}
