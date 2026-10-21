/** Convierte los clientes calculados (agregados.ts) en el contexto que usan las reglas y la IA. */
import type { ClienteCalculado, MunicipioCalculado } from "@/lib/calculos/agregados";
import type { ClienteContexto } from "./reglas";

export function contextoClientes(clientes: readonly ClienteCalculado[], municipios: readonly MunicipioCalculado[]): ClienteContexto[] {
  const muni = new Map(municipios.map((m) => [m.id, m]));
  return clientes.map((c) => ({
    id: c.id,
    nombre: c.nombre,
    municipio: muni.get(c.municipio_id)?.nombre ?? "su municipio",
    municipioConCompra: muni.get(c.municipio_id)?.conCompra ?? true,
    tipo: c.tipo,
    estado: c.estado,
    color: c.color,
    historial: c.historial,
    ultimoMesT: c.ultimoMesT,
    base3MesesT: c.base3MesesT,
    tamanoEstimadoT: c.tamano_estimado_t,
  }));
}
