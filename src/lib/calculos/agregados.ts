/**
 * Arma todas las cifras de la app a partir de las filas de la BD (sin cifras fijas).
 * Es puro: recibe las filas (de Supabase o del generador de la semilla) y devuelve los
 * resúmenes nacional, por departamento, municipio, asesor y cliente.
 */
import { calcularAsesor, type ResultadoAsesor } from "./asesor";
import { baseColor, colorCliente, cuentaComoActivo, estadoCliente, type ColorCliente, type EstadoCliente, type TipoCliente } from "./cliente";
import { alertaConcentracion, hayCaidaVolumen, motivoPrioridad, ordenarPorPrioridad, pesoCapital, rangoMotivo, rangoPotencial, type MotivoPrioridad } from "./municipios";
import { aportePorAsesor, participacion, resumenParticipacion, semaforoParticipacion, type ColorSemaforo, type ResumenParticipacion } from "./participacion";

// ---------- Filas de entrada (mismas columnas que la BD) ----------
export type FilaDepartamento = {
  id: string; codigo: string; nombre: string; capital: string | null;
  participacion_objetivo: number; participacion_por_confirmar: boolean; zona_comercial: boolean;
};
export type FilaMunicipio = {
  id: string; departamento_id: string; nombre: string; es_capital: boolean; mercado_t: number;
  potencial_constructivo: "alto" | "medio" | "bajo";
};
export type FilaAsesor = {
  id: string; codigo: string; nombre: string; departamento_id: string; participacion_objetivo: number;
  clientes_objetivo: number; recuperados_objetivo: number; nuevos_objetivo: number; cobertura_objetivo: number;
};
export type FilaAsesorMunicipio = { asesor_id: string; municipio_id: string; fraccion_mercado: number };
export type FilaCliente = {
  id: string; codigo?: string; asesor_id: string | null; municipio_id: string; nombre: string; tipo: TipoCliente;
  fecha_primera_compra: string | null; tamano_estimado_t: number | null; telefono: string | null; direccion: string | null;
};
export type FilaVenta = { cliente_id: string; periodo: string; toneladas: number; num_pedidos: number };

export type DatosBase = {
  /** Meses del período en orden, como «AAAA-MM-01» (ene … jul). */
  meses: string[];
  participacionObjetivoNacional: number;
  departamentos: FilaDepartamento[];
  municipios: FilaMunicipio[];
  asesores: FilaAsesor[];
  asesorMunicipios: FilaAsesorMunicipio[];
  clientes: FilaCliente[];
  ventas: FilaVenta[];
};

// ---------- Salidas ----------
export type ClienteCalculado = FilaCliente & {
  historial: number[];
  totalPeriodoT: number;
  ultimoMesT: number;
  base3MesesT: number;
  estado: EstadoCliente;
  color: ColorCliente | null;
};
export type AsesorCalculado = FilaAsesor &
  ResultadoAsesor & {
    departamento: string;
    mercadoT: number;
    ventasT: number;
    activos: number;
    nuevos: number;
    recuperados: number;
    porRecuperar: number;
    potenciales: number;
    municipiosAsignados: number;
    municipiosConCompra: number;
  };
export type MunicipioCalculado = FilaMunicipio &
  ResumenParticipacion & {
    departamento: string;
    historial: number[];
    conCompra: boolean;
    caida: boolean;
    motivo: MotivoPrioridad;
    asesores: string[];
  };
export type DepartamentoCalculado = FilaDepartamento &
  ResumenParticipacion & {
    activos: number;
    porRecuperar: number;
    potenciales: number;
    municipios: number;
    municipiosConCompra: number;
    municipiosSinCompra: number;
    cobertura: number | null;
    capitalNombre: string | null;
    pesoCapital: number | null;
    alertaConcentracion: boolean;
  };
export type Nacional = ResumenParticipacion & { numeroAsesores: number; aportePorAsesorT: number | null };

export type Resumen = {
  nacional: Nacional;
  departamentos: DepartamentoCalculado[];
  municipios: MunicipioCalculado[];
  asesores: AsesorCalculado[];
  clientes: ClienteCalculado[];
};

const n = (x: unknown) => (typeof x === "number" ? x : Number(x ?? 0));

export function calcularResumen(d: DatosBase): Resumen {
  const idxMes = new Map(d.meses.map((m, i) => [m.slice(0, 7), i]));
  const inicio = d.meses[0];

  // Historial por cliente
  const historial = new Map<string, number[]>();
  for (const v of d.ventas) {
    const i = idxMes.get(String(v.periodo).slice(0, 7));
    if (i === undefined) continue; // fuera del período
    const h = historial.get(v.cliente_id) ?? d.meses.map(() => 0);
    h[i] += n(v.toneladas);
    historial.set(v.cliente_id, h);
  }

  const clientes: ClienteCalculado[] = d.clientes.map((c) => {
    const h = historial.get(c.id) ?? d.meses.map(() => 0);
    return {
      ...c,
      tamano_estimado_t: c.tamano_estimado_t === null ? null : n(c.tamano_estimado_t),
      historial: h,
      totalPeriodoT: h.reduce((s, t) => s + t, 0),
      ultimoMesT: h[h.length - 1] ?? 0,
      base3MesesT: baseColor(h),
      estado: estadoCliente(c.tipo, h, c.fecha_primera_compra, inicio),
      color: colorCliente(c.tipo, h),
    };
  });

  // Municipios
  const deptoPorId = new Map(d.departamentos.map((x) => [x.id, x]));
  const asignaciones = new Map<string, FilaAsesorMunicipio[]>();
  for (const am of d.asesorMunicipios) {
    const l = asignaciones.get(am.municipio_id) ?? [];
    l.push(am);
    asignaciones.set(am.municipio_id, l);
  }
  const asesorPorId = new Map(d.asesores.map((a) => [a.id, a]));
  const histMuni = new Map<string, number[]>();
  for (const c of clientes) {
    const h = histMuni.get(c.municipio_id) ?? d.meses.map(() => 0);
    c.historial.forEach((t, i) => (h[i] += t));
    histMuni.set(c.municipio_id, h);
  }
  const municipios: MunicipioCalculado[] = d.municipios.map((m) => {
    const depto = deptoPorId.get(m.departamento_id);
    const h = histMuni.get(m.id) ?? d.meses.map(() => 0);
    const ventasT = h.reduce((s, t) => s + t, 0);
    const objetivo = n(depto?.participacion_objetivo ?? d.participacionObjetivoNacional);
    const resumen = resumenParticipacion(ventasT, n(m.mercado_t), objetivo);
    const conCompra = ventasT > 0;
    const caida = hayCaidaVolumen(h);
    return {
      ...m,
      mercado_t: n(m.mercado_t),
      ...resumen,
      departamento: depto?.nombre ?? "",
      historial: h,
      conCompra,
      caida,
      motivo: motivoPrioridad({ conCompra, caida, semaforo: resumen.semaforo, potencial: m.potencial_constructivo, oportunidadT: resumen.oportunidadT }),
      asesores: (asignaciones.get(m.id) ?? []).map((a) => asesorPorId.get(a.asesor_id)?.nombre ?? "").filter(Boolean),
    };
  });
  const muniPorId = new Map(municipios.map((m) => [m.id, m]));

  // Departamentos
  const departamentos: DepartamentoCalculado[] = d.departamentos.map((dep) => {
    const ms = municipios.filter((m) => m.departamento_id === dep.id);
    const mercadoT = ms.reduce((s, m) => s + m.mercadoT, 0);
    const ventasT = ms.reduce((s, m) => s + m.ventasT, 0);
    const ids = new Set(ms.map((m) => m.id));
    const cl = clientes.filter((c) => ids.has(c.municipio_id));
    const capital = ms.find((m) => m.es_capital) ?? null;
    const conCompra = ms.filter((m) => m.conCompra).length;
    return {
      ...dep,
      participacion_objetivo: n(dep.participacion_objetivo),
      ...resumenParticipacion(ventasT, mercadoT, n(dep.participacion_objetivo)),
      activos: cl.filter((c) => cuentaComoActivo(c.estado)).length,
      porRecuperar: cl.filter((c) => c.estado === "por_recuperar").length,
      potenciales: cl.filter((c) => c.estado === "potencial").length,
      municipios: ms.length,
      municipiosConCompra: conCompra,
      municipiosSinCompra: ms.length - conCompra,
      cobertura: ms.length ? conCompra / ms.length : null,
      capitalNombre: capital?.nombre ?? dep.capital,
      pesoCapital: capital ? pesoCapital(capital.mercadoT, mercadoT) : null,
      alertaConcentracion: capital ? alertaConcentracion(capital.mercadoT, mercadoT) : false,
    };
  });

  // Asesores
  const asesores: AsesorCalculado[] = d.asesores.map((a) => {
    const asign = d.asesorMunicipios.filter((x) => x.asesor_id === a.id);
    const mercadoT = asign.reduce((s, x) => s + n(muniPorId.get(x.municipio_id)?.mercadoT) * n(x.fraccion_mercado), 0);
    const cl = clientes.filter((c) => c.asesor_id === a.id);
    const ventasT = cl.reduce((s, c) => s + c.totalPeriodoT, 0);
    const activos = cl.filter((c) => cuentaComoActivo(c.estado)).length;
    const muniConCompra = new Set(cl.filter((c) => c.totalPeriodoT > 0).map((c) => c.municipio_id));
    const municipiosConCompra = asign.filter((x) => muniConCompra.has(x.municipio_id)).length;
    const partObj = n(a.participacion_objetivo);
    return {
      ...a,
      participacion_objetivo: partObj,
      departamento: deptoPorId.get(a.departamento_id)?.nombre ?? "",
      mercadoT,
      ventasT,
      activos,
      nuevos: cl.filter((c) => c.estado === "nuevo").length,
      recuperados: cl.filter((c) => c.estado === "recuperado").length,
      porRecuperar: cl.filter((c) => c.estado === "por_recuperar").length,
      potenciales: cl.filter((c) => c.estado === "potencial").length,
      municipiosAsignados: asign.length,
      municipiosConCompra,
      ...calcularAsesor({
        mercadoT,
        participacionObjetivo: partObj,
        ventasT,
        clientesActivos: activos,
        clientesObjetivo: n(a.clientes_objetivo),
        municipiosAsignados: asign.length,
        municipiosConCompra,
      }),
    };
  });

  // Nacional: todo el mercado y todas las ventas del período
  const mercadoNacional = municipios.reduce((s, m) => s + m.mercadoT, 0);
  const ventasNacional = clientes.reduce((s, c) => s + c.totalPeriodoT, 0);
  const res = resumenParticipacion(ventasNacional, mercadoNacional, d.participacionObjetivoNacional);
  return {
    nacional: { ...res, numeroAsesores: asesores.length, aportePorAsesorT: aportePorAsesor(res.oportunidadT, asesores.length) },
    departamentos,
    municipios,
    asesores,
    clientes,
  };
}

/** Meses «AAAA-MM-01» entre inicio y fin, ambos incluidos. */
export function mesesDelPeriodo(inicio: string, fin: string): string[] {
  const out: string[] = [];
  let [y, m] = inicio.slice(0, 7).split("-").map(Number);
  const [yf, mf] = fin.slice(0, 7).split("-").map(Number);
  while (y < yf || (y === yf && m <= mf)) {
    out.push(`${y}-${String(m).padStart(2, "0")}-01`);
    m++;
    if (m > 12) { m = 1; y++; }
    if (out.length > 120) break;
  }
  return out;
}

/** Orden por defecto de A1: del que va más atrás al que va más adelante. */
export const ordenarPorAvance = (l: readonly AsesorCalculado[]) =>
  [...l].sort((a, b) => (a.cumplimiento ?? 0) - (b.cumplimiento ?? 0));
/** Ranking por brecha en t (mayor primero). */
export const ordenarPorBrecha = (l: readonly AsesorCalculado[]) => [...l].sort((a, b) => b.brechaT - a.brechaT);
/** A2: departamentos de mayor a menor oportunidad. */
export const ordenarPorOportunidad = <T extends { oportunidadT: number }>(l: readonly T[]) =>
  [...l].sort((a, b) => b.oportunidadT - a.oportunidadT);
/** A3: municipios por prioridad §4.8 (motivo ya calculado); en empate, potencial constructivo y luego oportunidad. */
export const ordenarMunicipios = (l: readonly MunicipioCalculado[]) =>
  [...l].sort(
    (a, b) =>
      rangoMotivo(a.motivo) - rangoMotivo(b.motivo) ||
      rangoPotencial(a.potencial_constructivo) - rangoPotencial(b.potencial_constructivo) ||
      b.oportunidadT - a.oportunidadT,
  );
export { ordenarPorPrioridad, semaforoParticipacion, participacion };
export type { ColorSemaforo };
