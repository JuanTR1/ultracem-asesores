/**
 * Consultas predefinidas del supervisor para el chat (D-50). Son puras: reciben el mismo `Resumen`
 * que usan las pantallas y devuelven filas con cifras ya formateadas (es-CO) y, cuando aplica,
 * la serie del gráfico. La IA elige la consulta y los filtros; nunca calcula ni escribe las cifras.
 */
import type { AsesorCalculado, ClienteCalculado, Resumen } from "@/lib/calculos/agregados";
import type { EstadoAsesor } from "@/lib/calculos/asesor";
import { formatoPorcentaje, formatoToneladas } from "@/lib/formato";
import { buscar } from "./buscar";
import type { Grafico } from "./tipos";

const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
/** «2026-07-01» → «jul» (igual que en las pantallas). */
export const nombreMesCorto = (mes: string) => MESES_CORTOS[Number(mes.slice(5, 7)) - 1] ?? mes;

export const NOMBRE_ESTADO_ASESOR: Record<EstadoAsesor, string> = { cumple: "cumple", en_riesgo: "en riesgo", critico: "crítico", sin_dato: "sin dato" };

export type Filtros = { departamento?: unknown; asesor?: unknown; mes?: unknown };
export type ErrorConsulta = { error: string };

/** Departamento por código o nombre; error claro si no existe o es ambiguo. */
export function resolverDepartamento(r: Resumen, texto: unknown) {
  const encontrados = buscar(r.departamentos, texto, { codigo: (d) => d.codigo, nombre: (d) => d.nombre });
  if (encontrados.length === 1) return encontrados[0];
  return { error: encontrados.length ? `Hay varios departamentos con «${texto}»: ${encontrados.map((d) => d.nombre).join(", ")}.` : `No encontré el departamento «${texto}».` };
}

/** Asesor por código o nombre. */
export function resolverAsesor(r: Resumen, texto: unknown) {
  const encontrados = buscar(r.asesores, texto, { codigo: (a) => a.codigo, nombre: (a) => a.nombre });
  if (encontrados.length === 1) return encontrados[0];
  return { error: encontrados.length ? `Hay varios asesores con «${texto}»: ${encontrados.map((a) => `${a.nombre} (${a.codigo})`).join(", ")}.` : `No encontré al asesor «${texto}».` };
}

/** Índice del mes por «jul», «julio», «2026-07» o número 1–12; null si no se pide mes. */
export function resolverMes(meses: readonly string[], texto: unknown): number | null | ErrorConsulta {
  if (texto === undefined || texto === null || texto === "") return null;
  const t = String(texto).toLowerCase().trim();
  let num = MESES_CORTOS.findIndex((n) => t.startsWith(n)) + 1;
  if (!num && /^\d{4}-\d{2}/.test(t)) num = Number(t.slice(5, 7));
  if (!num && /^\d{1,2}$/.test(t)) num = Number(t);
  const idx = meses.findIndex((m) => Number(m.slice(5, 7)) === num);
  if (idx < 0) return { error: `El mes «${texto}» no está en el período cargado (${meses.map(nombreMesCorto).join(", ")}).` };
  return idx;
}

const esError = (x: unknown): x is ErrorConsulta => Boolean(x && typeof x === "object" && "error" in x);

/** Clientes atendidos que pasan los filtros de departamento y asesor. */
function clientesFiltrados(r: Resumen, f: Filtros): ClienteCalculado[] | ErrorConsulta {
  let lista = r.clientes.filter((c) => c.tipo === "atendido");
  if (f.departamento) {
    const d = resolverDepartamento(r, f.departamento);
    if (esError(d)) return d;
    const munis = new Set(r.municipios.filter((m) => m.departamento_id === d.id).map((m) => m.id));
    lista = lista.filter((c) => munis.has(c.municipio_id));
  }
  if (f.asesor) {
    const a = resolverAsesor(r, f.asesor);
    if (esError(a)) return a;
    lista = lista.filter((c) => c.asesor_id === a.id);
  }
  return lista;
}

export type Agrupacion = "mes" | "departamento" | "asesor" | "municipio" | "cliente";
export const AGRUPACIONES: readonly Agrupacion[] = ["mes", "departamento", "asesor", "municipio", "cliente"];

/**
 * Toneladas vendidas agrupadas. Por mes → línea con todo el período; por lo demás → barras con los
 * mayores (máx. `limite`). Con `mes`, suma solo ese mes; sin él, todo el período.
 */
export function ventasAgrupadas(r: Resumen, meses: readonly string[], agrupar: unknown, f: Filtros, limite = 10) {
  if (!AGRUPACIONES.includes(agrupar as Agrupacion)) return { error: `Agrupación no válida. Usa: ${AGRUPACIONES.join(", ")}.` };
  const g = agrupar as Agrupacion;
  const filtrados = clientesFiltrados(r, f);
  if (esError(filtrados)) return filtrados;
  // Por asesor, los clientes sin asesor asignado no compiten en la lista.
  const clientes = g === "asesor" ? filtrados.filter((c) => c.asesor_id) : filtrados;
  const mes = resolverMes(meses, f.mes);
  if (esError(mes)) return mes;
  const tope = Math.min(Math.max(1, Math.round(Number(limite) || 10)), 20);
  const periodo = mes === null ? `${nombreMesCorto(meses[0])}–${nombreMesCorto(meses[meses.length - 1])}` : nombreMesCorto(meses[mes]);
  const toneladas = (c: ClienteCalculado) => (mes === null ? c.historial.reduce((s, t) => s + t, 0) : c.historial[mes] ?? 0);

  let filas: { etiqueta: string; t: number }[];
  if (g === "mes") {
    filas = meses.map((m, i) => ({ etiqueta: nombreMesCorto(m), t: clientes.reduce((s, c) => s + (c.historial[i] ?? 0), 0) }));
    if (mes !== null) filas = [filas[mes]];
  } else {
    const nombre = new Map<string, string>();
    const clave = (c: ClienteCalculado): string => {
      if (g === "cliente") return c.id;
      if (g === "asesor") return c.asesor_id ?? "sin asesor";
      if (g === "municipio") return c.municipio_id;
      return r.municipios.find((m) => m.id === c.municipio_id)?.departamento_id ?? "?";
    };
    for (const c of clientes) {
      const k = clave(c);
      if (nombre.has(k)) continue;
      if (g === "cliente") nombre.set(k, c.nombre);
      else if (g === "asesor") nombre.set(k, r.asesores.find((a) => a.id === k)?.nombre ?? "Sin asesor");
      else if (g === "municipio") nombre.set(k, r.municipios.find((m) => m.id === k)?.nombre ?? "?");
      else nombre.set(k, r.departamentos.find((d) => d.id === k)?.nombre ?? "?");
    }
    const suma = new Map<string, number>();
    for (const c of clientes) suma.set(clave(c), (suma.get(clave(c)) ?? 0) + toneladas(c));
    filas = [...suma.entries()].map(([k, t]) => ({ etiqueta: nombre.get(k) ?? k, t })).sort((a, b) => b.t - a.t);
  }
  const total = filas.reduce((s, x) => s + x.t, 0);
  const mostradas = g === "mes" ? filas : filas.slice(0, tope);
  const filtro = [f.departamento && `departamento ${String(f.departamento)}`, f.asesor && `asesor ${String(f.asesor)}`].filter(Boolean).join(", ");
  const titulo = `Ventas por ${g} · ${periodo}${filtro ? ` · ${filtro}` : ""}`;
  const grafico: Grafico | null = mostradas.length > 1 ? { tipo: g === "mes" ? "linea" : "barras", titulo, unidad: "t", puntos: mostradas.map((x) => ({ etiqueta: x.etiqueta, valor: Math.round(x.t) })) } : null;
  return {
    consulta: titulo,
    periodo,
    total: formatoToneladas(total),
    filas: mostradas.map((x) => ({ [g]: x.etiqueta, toneladas: formatoToneladas(x.t), participacion_del_total: total > 0 ? formatoPorcentaje(x.t / total, 1) : "Sin dato" })),
    mas_filas: g === "mes" ? 0 : Math.max(0, filas.length - tope),
    grafico,
  };
}

export type OrdenAvance = "mas_atrasados" | "mejor_avance" | "mayor_brecha";

export function filaAsesor(a: AsesorCalculado, puntos?: number) {
  return {
    codigo: a.codigo,
    nombre: a.nombre,
    departamento: a.departamento,
    ventas: formatoToneladas(a.ventasT),
    meta: formatoToneladas(a.metaT),
    avance: formatoPorcentaje(a.cumplimiento, 1),
    faltan: formatoToneladas(a.brechaT),
    estado: NOMBRE_ESTADO_ASESOR[a.estado],
    clientes_activos: a.activos,
    clientes_objetivo: a.clientes_objetivo,
    participacion_objetivo: formatoPorcentaje(a.participacion_objetivo, 2),
    ...(puntos === undefined ? {} : { puntos }),
  };
}

/** Asesores ordenados por avance o brecha, con filtro opcional por departamento o asesor. */
export function avanceAsesores(r: Resumen, f: Filtros & { orden?: unknown }, limite = 18, puntos?: Map<string, number>) {
  let lista = [...r.asesores];
  if (f.departamento) {
    const d = resolverDepartamento(r, f.departamento);
    if (esError(d)) return d;
    lista = lista.filter((a) => a.departamento_id === d.id);
  }
  if (f.asesor) {
    const a = resolverAsesor(r, f.asesor);
    if (esError(a)) return a;
    lista = [a];
  }
  const avance = (a: AsesorCalculado) => a.cumplimiento ?? -1;
  if (f.orden === "mejor_avance") lista.sort((a, b) => avance(b) - avance(a));
  else if (f.orden === "mayor_brecha") lista.sort((a, b) => b.brechaT - a.brechaT);
  else lista.sort((a, b) => avance(a) - avance(b));
  const tope = Math.min(Math.max(1, Math.round(Number(limite) || 18)), 18);
  return { asesores: lista.slice(0, tope).map((a) => filaAsesor(a, puntos?.get(a.id))), total_asesores: lista.length };
}

/** Clientes por recuperar o en rojo, de mayor a menor compra de base (lo que más se arriesga). */
export function clientesEnRiesgo(r: Resumen, f: Filtros, limite = 10) {
  const clientes = clientesFiltrados(r, f);
  if (esError(clientes)) return clientes;
  const riesgo = clientes.filter((c) => c.estado === "por_recuperar" || c.color === "rojo").sort((a, b) => b.base3MesesT - a.base3MesesT);
  const tope = Math.min(Math.max(1, Math.round(Number(limite) || 10)), 20);
  return {
    total_en_riesgo: riesgo.length,
    clientes: riesgo.slice(0, tope).map((c) => ({
      cliente: c.nombre,
      codigo: c.codigo ?? null,
      asesor: r.asesores.find((a) => a.id === c.asesor_id)?.nombre ?? "Sin asesor",
      municipio: r.municipios.find((m) => m.id === c.municipio_id)?.nombre ?? "?",
      estado: c.estado === "por_recuperar" ? "por recuperar" : "en rojo",
      ultimo_mes: formatoToneladas(c.ultimoMesT),
      promedio_3_meses_anteriores: formatoToneladas(c.base3MesesT),
    })),
  };
}
