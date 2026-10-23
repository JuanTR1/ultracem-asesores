"use client";

import { FormularioMeta } from "@/app/supervisor/metas/FormularioMeta";
import { SemaforoAsesor } from "@/components/Semaforo";
import { BarraProgreso, Tarjeta } from "@/components/ui";
import type { AsesorCalculado } from "@/lib/calculos/agregados";
import { filtrarAsesores, type FiltrosAsesores } from "@/lib/calculos/filtros-asesores";
import { formatoPorcentaje, formatoToneladas } from "@/lib/formato";
import { CambiosRecientes, type CambioReciente } from "./CambiosRecientes";
import { chipOpcion, FiltroAsesores, useParamsEnUrl } from "./FiltroAsesores";

/**
 * Metas: chips de departamento, botón de cambios recientes, filtro por nombre y estado y las
 * tarjetas. Departamento y filtros se aplican en el navegador al instante (D-54) y solo se reflejan
 * en la URL (?dep=&q=&estado=), así un enlace compartido llega filtrado.
 */
export function ListaMetas({
  asesores,
  deps,
  depInicial,
  filtrosIniciales,
  cambios,
}: {
  asesores: AsesorCalculado[];
  deps: { codigo: string; nombre: string; id: string }[];
  depInicial: string | null;
  filtrosIniciales: FiltrosAsesores;
  cambios: CambioReciente[];
}) {
  const [p, setP] = useParamsEnUrl({ dep: depInicial, q: filtrosIniciales.q, estado: filtrosIniciales.estado });
  const depSel = deps.find((x) => x.codigo === p.dep) ?? null;
  const delDep = asesores.filter((a) => !depSel || a.departamento_id === depSel.id);
  const filtros: FiltrosAsesores = { q: p.q ?? "", estado: p.estado };
  const lista = filtrarAsesores(delDep, filtros);
  const metaTotal = delDep.reduce((s, a) => s + a.metaT, 0);
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Filtrar por departamento" className="-mx-1 flex flex-wrap gap-2 px-1">
          <button type="button" onClick={() => setP({ ...p, dep: null })} className={chipOpcion(!depSel)} aria-pressed={!depSel}>
            Todos
          </button>
          {deps.map((x) => (
            <button key={x.codigo} type="button" onClick={() => setP({ ...p, dep: x.codigo })} className={chipOpcion(depSel?.codigo === x.codigo)} aria-pressed={depSel?.codigo === x.codigo}>
              {x.nombre}
            </button>
          ))}
        </div>
        {/* D-54: botón azul cuadrado con los cambios recientes, a la derecha de las zonas */}
        <CambiosRecientes cambios={cambios} />
      </div>
      <p className="text-sm text-texto-2" aria-live="polite">
        Suma de metas{depSel ? ` en ${depSel.nombre}` : ""}: <strong className="text-tinta tabular-nums">{formatoToneladas(metaTotal)}</strong> (referencia del PRD: 55.000 t al mes × 7 meses = 385.000 t).
      </p>
      <FiltroAsesores filtros={filtros} onChange={(f) => setP({ ...p, q: f.q, estado: f.estado })} total={delDep.length} visibles={lista.length} />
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
