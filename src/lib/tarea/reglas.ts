/**
 * Motor de reglas de la tarea del día (respaldo de la IA, D-05, RF-V3).
 * Orden: recuperar → clientes nuevos / potenciales → municipios sin compra → subir pedido.
 * Las razones salen de plantillas con datos reales; si falta un dato, lo dice (§06).
 */
import { formatoNumero } from "@/lib/formato";

export type TipoAccion = "recuperar" | "nuevo" | "municipio_sin_compra" | "subir_pedido";
export const TIPOS_ACCION: readonly TipoAccion[] = ["recuperar", "nuevo", "municipio_sin_compra", "subir_pedido"];

export const ETIQUETA_ACCION: Record<TipoAccion, string> = {
  recuperar: "Recuperar",
  nuevo: "Cliente nuevo",
  municipio_sin_compra: "Municipio sin compra",
  subir_pedido: "Subir pedido",
};

/** Lo mínimo que se sabe de cada cliente; todo sale de la BD. */
export type ClienteContexto = {
  id: string;
  nombre: string;
  municipio: string;
  municipioConCompra: boolean;
  tipo: "atendido" | "potencial";
  estado: "activo" | "nuevo" | "recuperado" | "por_recuperar" | "potencial";
  color: "verde" | "amarillo" | "rojo" | null;
  historial: number[];
  ultimoMesT: number;
  base3MesesT: number;
  tamanoEstimadoT: number | null;
};

export type ItemSugerido = { cliente_id: string; tipo_accion: TipoAccion; razon: string };
export type TareaGenerada = { items: ItemSugerido[]; mensajeAnimo: string; mensajeRecordatorio: string };

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** Promedio de los meses en que sí compró (0 si nunca compró). */
export function promedioCuandoCompra(h: readonly number[]): number {
  const con = h.filter((t) => t > 0);
  return con.length ? con.reduce((s, t) => s + t, 0) / con.length : 0;
}

/** Nombre del último mes con compra, o null. `meses` son «AAAA-MM-01» alineados con el historial. */
function ultimoMesConCompra(h: readonly number[], meses: readonly string[]): string | null {
  for (let i = h.length - 1; i >= 0; i--) if (h[i] > 0) return MESES[Number(meses[i]?.slice(5, 7)) - 1] ?? null;
  return null;
}

const t = (x: number) => `${formatoNumero(x)} t`;

export function razonRecuperar(c: ClienteContexto, meses: readonly string[]): string {
  const prom = promedioCuandoCompra(c.historial);
  const mes = ultimoMesConCompra(c.historial, meses);
  return `Compraba unas ${t(prom)} al mes y no compra desde ${mes ?? "hace varios meses"}; recuperarlo suma a tus clientes recuperados.`;
}
export function razonNuevo(c: ClienteContexto): string {
  return c.tamanoEstimadoT === null
    ? `Cliente potencial en ${c.municipio}; no tenemos dato de su tamaño, confírmalo en la visita.`
    : `Cliente potencial de unas ${t(c.tamanoEstimadoT)} al mes en ${c.municipio}; abrirlo te acerca a tus clientes nuevos.`;
}
export function razonMunicipioSinCompra(c: ClienteContexto): string {
  return c.tamanoEstimadoT === null
    ? `${c.municipio} todavía no tiene compras de Ultracem; no tenemos dato del tamaño de este cliente, confírmalo en la visita.`
    : `${c.municipio} todavía no tiene compras de Ultracem y este cliente podría comprar unas ${t(c.tamanoEstimadoT)} al mes.`;
}
export function razonSubirPedido(c: ClienteContexto, meses: readonly string[]): string {
  const mes = MESES[Number(meses[meses.length - 1]?.slice(5, 7)) - 1] ?? "el último mes";
  return `En ${mes} compró ${t(c.ultimoMesT)}, por debajo de su promedio de ${t(c.base3MesesT)}; una visita puede subir su pedido.`;
}

const porTamano = (a: ClienteContexto, b: ClienteContexto) => (b.tamanoEstimadoT ?? -1) - (a.tamanoEstimadoT ?? -1) || a.nombre.localeCompare(b.nombre, "es");

/** Listas candidatas por tipo de acción, en orden de prioridad dentro de cada una. */
export function candidatosPorTipo(clientes: readonly ClienteContexto[]): Record<TipoAccion, ClienteContexto[]> {
  return {
    recuperar: clientes
      .filter((c) => c.estado === "por_recuperar")
      .sort((a, b) => promedioCuandoCompra(b.historial) - promedioCuandoCompra(a.historial)),
    nuevo: clientes.filter((c) => c.tipo === "potencial" && c.municipioConCompra).sort(porTamano),
    municipio_sin_compra: clientes.filter((c) => c.tipo === "potencial" && !c.municipioConCompra).sort(porTamano),
    subir_pedido: clientes
      .filter((c) => c.tipo === "atendido" && c.ultimoMesT > 0 && (c.color === "amarillo" || c.color === "rojo"))
      .sort((a, b) => b.base3MesesT - a.base3MesesT),
  };
}

/** Cupos por tipo para una tarea de 5 (se rellenan con el siguiente tipo si alguno está vacío). */
const CUPOS: [TipoAccion, number][] = [
  ["recuperar", 2],
  ["nuevo", 1],
  ["municipio_sin_compra", 1],
  ["subir_pedido", 1],
];

export function razonPorTipo(tipo: TipoAccion, c: ClienteContexto, meses: readonly string[]): string {
  if (tipo === "recuperar") return razonRecuperar(c, meses);
  if (tipo === "nuevo") return razonNuevo(c);
  if (tipo === "municipio_sin_compra") return razonMunicipioSinCompra(c);
  return razonSubirPedido(c, meses);
}

export function mensajesPorDefecto(items: readonly ItemSugerido[], clientes: readonly ClienteContexto[]): { mensajeAnimo: string; mensajeRecordatorio: string } {
  const primero = clientes.find((c) => c.id === items[0]?.cliente_id);
  if (!items.length || !primero) {
    return { mensajeAnimo: "Hoy no hay sugerencias. Revisa tus clientes por color.", mensajeRecordatorio: "Revisa tus clientes en rojo: una llamada puede cambiar su mes." };
  }
  return {
    mensajeAnimo: `Hoy tienes ${items.length} ${items.length === 1 ? "cliente sugerido" : "clientes sugeridos"}. Empieza por ${primero.nombre}.`,
    mensajeRecordatorio: `${primero.nombre} te espera hoy. ¿Le damos una vuelta?`,
  };
}

/** Tarea del día por reglas: hasta `max` clientes distintos, con su razón. */
export function sugerirPorReglas(clientes: readonly ClienteContexto[], meses: readonly string[], max = 5): TareaGenerada {
  const cand = candidatosPorTipo(clientes);
  const usados = new Set<string>();
  const items: ItemSugerido[] = [];
  const tomar = (tipo: TipoAccion, n: number) => {
    for (const c of cand[tipo]) {
      if (items.length >= max || n <= 0) return;
      if (usados.has(c.id)) continue;
      usados.add(c.id);
      items.push({ cliente_id: c.id, tipo_accion: tipo, razon: razonPorTipo(tipo, c, meses) });
      n--;
    }
  };
  for (const [tipo, n] of CUPOS) tomar(tipo, n);
  // Si faltan cupos, se rellena en el mismo orden de prioridad.
  for (const [tipo] of CUPOS) tomar(tipo, max);
  return { items, ...mensajesPorDefecto(items, clientes) };
}
