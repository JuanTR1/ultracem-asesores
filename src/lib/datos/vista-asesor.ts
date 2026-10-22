/** Cifras derivadas de la vista del asesor (puntos, nivel, racha, Cemi, avance de la tarea). */
import { saldoCanjeable } from "@/lib/calculos/catalogo";
import { estadoCemi, nivelDe, racha, totalPuntos, type PosicionNivel } from "@/lib/calculos/gamificacion";
import type { EstadoCemi } from "@/components/Cemi";
import type { DatosAsesor, TareaHoy } from "./cargar";

export type Gamificacion = {
  /** Puntos acumulados (definen el nivel; nunca bajan). */
  puntos: number;
  /** Saldo canjeable = acumulados − canjes no rechazados (D-33). */
  saldo: number;
  puntosHoy: number;
  nivel: PosicionNivel | null;
  racha: number;
  hechas: number;
  total: number;
  pendientes: number;
  cemi: EstadoCemi;
};

export function gamificacion(d: DatosAsesor, tarea: TareaHoy | null): Gamificacion {
  const puntos = totalPuntos(d.puntos);
  const items = tarea?.items ?? [];
  const hechas = items.filter((i) => i.estado === "hecha").length;
  const fechasActividad = d.puntos.filter((p) => p.accion === "sugerencia_hecha").map((p) => p.fecha);
  return {
    puntos,
    saldo: saldoCanjeable(puntos, d.canjes),
    puntosHoy: totalPuntos(d.puntos.filter((p) => p.fecha === d.hoy)),
    nivel: nivelDe(puntos, d.niveles),
    racha: racha(fechasActividad, d.hoy),
    hechas,
    total: items.length,
    pendientes: items.length - hechas,
    cemi: estadoCemi(hechas, items.length),
  };
}
