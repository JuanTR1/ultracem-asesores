/** Metas, cumplimiento y brechas del asesor (REQUISITOS §4.3). */
import { EPS } from "./participacion";

export type EstadoAsesor = "cumple" | "en_riesgo" | "critico" | "sin_dato";

/** ≥ 100 % Cumple · 80 %–99 % En riesgo · < 80 % Crítico. */
export function estadoAsesor(cumplimiento: number | null | undefined): EstadoAsesor {
  if (cumplimiento === null || cumplimiento === undefined || !Number.isFinite(cumplimiento)) return "sin_dato";
  if (cumplimiento >= 1 - EPS) return "cumple";
  if (cumplimiento >= 0.8 - EPS) return "en_riesgo";
  return "critico";
}

/** meta_t = participación objetivo × mercado del asesor (Σ mercado del municipio × fracción asignada). */
export function metaAsesorT(participacionObjetivo: number, mercadoAsesorT: number): number {
  return participacionObjetivo * mercadoAsesorT;
}

/** pedido promedio necesario = meta / clientes objetivo (ej. PRD: 4.000 t / 50 = 80 t). */
export function pedidoPromedioNecesario(metaT: number, clientesObjetivo: number): number | null {
  if (!(clientesObjetivo > 0)) return null;
  return metaT / clientesObjetivo;
}

export type EntradaAsesor = {
  mercadoT: number;
  participacionObjetivo: number;
  ventasT: number;
  clientesActivos: number;
  clientesObjetivo: number;
  municipiosAsignados: number;
  municipiosConCompra: number;
};

export type ResultadoAsesor = {
  metaT: number;
  cumplimiento: number | null;
  estado: EstadoAsesor;
  brechaT: number;
  brechaClientes: number;
  pedidoPromedio: number;
  pedidoPromedioNecesario: number | null;
  /** Clientes que faltan con el pedido promedio actual (null si no hay pedido promedio). */
  clientesFaltantes: number | null;
  /** Toneladas más por cliente con los clientes actuales (null si no hay clientes activos). */
  pedidoPromedioFaltante: number | null;
  cobertura: number | null;
};

export function calcularAsesor(e: EntradaAsesor): ResultadoAsesor {
  const metaT = metaAsesorT(e.participacionObjetivo, e.mercadoT);
  const cumplimiento = metaT > 0 ? e.ventasT / metaT : null;
  const pedidoPromedio = e.clientesActivos > 0 ? e.ventasT / e.clientesActivos : 0;
  const clientesFaltantes = pedidoPromedio > 0 ? Math.max(0, Math.ceil(metaT / pedidoPromedio - EPS) - e.clientesActivos) : null;
  const pedidoPromedioFaltante = e.clientesActivos > 0 ? Math.max(0, metaT / e.clientesActivos - pedidoPromedio) : null;
  return {
    metaT,
    cumplimiento,
    estado: estadoAsesor(cumplimiento),
    brechaT: Math.max(0, metaT - e.ventasT),
    brechaClientes: Math.max(0, e.clientesObjetivo - e.clientesActivos),
    pedidoPromedio,
    pedidoPromedioNecesario: pedidoPromedioNecesario(metaT, e.clientesObjetivo),
    clientesFaltantes,
    pedidoPromedioFaltante,
    cobertura: e.municipiosAsignados > 0 ? e.municipiosConCompra / e.municipiosAsignados : null,
  };
}
