"use client";

import { FormularioMeta } from "@/app/supervisor/metas/FormularioMeta";
import { SemaforoAsesor } from "@/components/Semaforo";
import { BarraProgreso, Tarjeta } from "@/components/ui";
import type { AsesorCalculado } from "@/lib/calculos/agregados";
import { filtrarAsesores, type FiltrosAsesores } from "@/lib/calculos/filtros-asesores";
import { formatoPorcentaje, formatoToneladas } from "@/lib/formato";
import { FiltroAsesores, useFiltrosAsesores } from "./FiltroAsesores";

/** Tarjetas de Metas con el filtro por nombre y estado (D-54) aplicado en el navegador, sin recargar. */
export function ListaMetas({ asesores, filtrosIniciales }: { asesores: AsesorCalculado[]; filtrosIniciales: FiltrosAsesores }) {
  const [filtros, setFiltros] = useFiltrosAsesores(filtrosIniciales);
  const lista = filtrarAsesores(asesores, filtros);
  return (
    <>
      <FiltroAsesores filtros={filtros} onChange={setFiltros} total={asesores.length} visibles={lista.length} />
      {lista.length === 0 && (
        <Tarjeta>
          <p className="text-texto-2">Ningún asesor coincide con la búsqueda.</p>
        </Tarjeta>
      )}
      <div className="grid gap-4 xl:grid-cols-2">
        {lista.map((a) => (
          <Tarjeta key={a.id} id={a.codigo} aria-labelledby={`titulo-${a.codigo}`} className="relative scroll-mt-24 overflow-hidden target:ring-[3px] target:ring-amarillo">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 id={`titulo-${a.codigo}`} className="font-texto text-lg font-bold">
                  {a.nombre}
                </h2>
                <p className="text-sm text-texto-2">
                  {a.departamento} · mercado de su zona {formatoToneladas(a.mercadoT)}
                </p>
              </div>
              <SemaforoAsesor estado={a.estado} />
            </div>
            <div className="mt-2 flex items-center justify-between text-[15px]">
              <span className="tabular-nums">
                Meta <strong>{formatoToneladas(a.metaT)}</strong> · venta {formatoToneladas(a.ventasT)}
              </span>
              <strong className="tabular-nums">{formatoPorcentaje(a.cumplimiento, 0)}</strong>
            </div>
            <div className="mt-1.5">
              <BarraProgreso valor={a.cumplimiento} etiqueta={`Cumplimiento de ${a.nombre}`} />
            </div>
            <FormularioMeta
              codigo={a.codigo}
              nombre={a.nombre}
              mercadoT={a.mercadoT}
              ventasT={a.ventasT}
              participacionObjetivo={a.participacion_objetivo}
              clientesObjetivo={a.clientes_objetivo}
            />
          </Tarjeta>
        ))}
      </div>
    </>
  );
}
