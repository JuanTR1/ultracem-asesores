"use client";

import Link from "next/link";
import { SemaforoAsesor } from "@/components/Semaforo";
import { BarraProgreso } from "@/components/ui";
import { ordenarPorAvance, ordenarPorBrecha, type AsesorCalculado } from "@/lib/calculos/agregados";
import { filtrarAsesores, type FiltrosAsesores } from "@/lib/calculos/filtros-asesores";
import { formatoNumero, formatoPorcentaje, formatoToneladas } from "@/lib/formato";
import { FiltroAsesores, useParamsEnUrl } from "./FiltroAsesores";

/**
 * Tabla (escritorio) y tarjetas (móvil) de «Avance por asesor». El orden («más atrás primero» o
 * «ranking por brecha») y el filtro por nombre y estado (D-54) se aplican en el navegador al
 * instante; solo se reflejan en la URL (?orden=&q=&estado=). La numeración conserva la posición
 * del orden completo aunque se filtre.
 */
export function TablaAvance({ asesores, ordenInicial, filtrosIniciales }: { asesores: AsesorCalculado[]; ordenInicial: "avance" | "brecha"; filtrosIniciales: FiltrosAsesores }) {
  const [p, setP] = useParamsEnUrl({ orden: ordenInicial === "brecha" ? "brecha" : null, q: filtrosIniciales.q, estado: filtrosIniciales.estado });
  const porBrecha = p.orden === "brecha";
  const ordenada = porBrecha ? ordenarPorBrecha(asesores) : ordenarPorAvance(asesores);
  const posicion = new Map(ordenada.map((a, i) => [a.id, i + 1]));
  const filtros: FiltrosAsesores = { q: p.q ?? "", estado: p.estado };
  const lista = filtrarAsesores(ordenada, filtros);
  const botonOrden = (activo: boolean) =>
    `inline-flex min-h-11 items-center rounded-[11px] px-3.5 text-[15px] ${activo ? "bg-superficie font-bold text-azul shadow-sm" : "font-semibold text-texto-2 hover:text-tinta"}`;
  return (
    <>
      <div className="mb-3 flex flex-col gap-3 px-4 lg:px-5">
        <div className="flex self-start rounded-[14px] bg-pista p-1" role="group" aria-label="Orden de la lista">
          <button type="button" onClick={() => setP({ ...p, orden: null })} className={botonOrden(!porBrecha)} aria-pressed={!porBrecha}>
            Más atrás primero
          </button>
          <button type="button" onClick={() => setP({ ...p, orden: "brecha" })} className={botonOrden(porBrecha)} aria-pressed={porBrecha}>
            Ranking por brecha
          </button>
        </div>
        <FiltroAsesores filtros={filtros} onChange={(f) => setP({ ...p, q: f.q, estado: f.estado })} total={ordenada.length} visibles={lista.length} />
        {lista.length === 0 && <p className="text-texto-2">Ningún asesor coincide con la búsqueda.</p>}
      </div>

      {/* Escritorio: tabla */}
      <div className="relative hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-[15px]">
          <thead>
            <tr className="bg-fondo text-left text-[13px] text-texto-2">
              <th scope="col" className="px-4 py-2.5 font-semibold">Asesor</th>
              <th scope="col" className="px-3 py-2.5 text-right font-semibold">Meta t</th>
              <th scope="col" className="px-3 py-2.5 text-right font-semibold">Venta t</th>
              <th scope="col" className="min-w-[130px] px-3 py-2.5 font-semibold">Cumplimiento</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">Estado</th>
              <th scope="col" className="whitespace-nowrap px-3 py-2.5 text-right font-semibold">Brecha t</th>
              <th scope="col" className="px-3 py-2.5 text-right font-semibold" title="Clientes activos / objetivo">Activos</th>
              <th scope="col" className="px-3 py-2.5 text-right font-semibold" title="Clientes que faltan para el objetivo">Faltan</th>
              <th scope="col" className="px-3 py-2.5 text-right font-semibold">Nuevos</th>
              <th scope="col" className="px-3 py-2.5 text-right font-semibold">Recup.</th>
            </tr>
          </thead>
          <tbody>
            {lista.map((a) => (
              <tr key={a.id} className="border-t border-pista">
                <td className="px-4 py-2.5">
                  <span className="mr-2 text-sm text-texto-2 tabular-nums">{posicion.get(a.id)}</span>
                  <span className="font-semibold">{a.nombre}</span>
                  <span className="block pl-5 text-sm text-texto-2">{a.departamento}</span>
                  {/* Acciones compactas en la misma celda: así la tabla cabe completa a 1280 px (B17). */}
                  <span className="mt-0.5 flex gap-3 pl-5 text-sm font-semibold">
                    <Link href={`/supervisor/metas#${a.codigo}`} className="inline-flex min-h-8 items-center whitespace-nowrap" aria-label={`Editar la meta de ${a.nombre}`}>
                      Editar meta
                    </Link>
                    <Link href={`/asesor/${a.codigo}`} className="inline-flex min-h-8 items-center whitespace-nowrap" aria-label={`Ver la vista de ${a.nombre}`}>
                      Ver su vista
                    </Link>
                  </span>
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatoNumero(a.metaT)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatoNumero(a.ventasT)}</td>
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <BarraProgreso valor={a.cumplimiento} etiqueta={`Cumplimiento de ${a.nombre}`} />
                    <span className="w-14 shrink-0 whitespace-nowrap text-right font-semibold tabular-nums">{formatoPorcentaje(a.cumplimiento, 0)}</span>
                  </div>
                </td>
                <td className="px-3 py-2.5"><SemaforoAsesor estado={a.estado} /></td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatoNumero(a.brechaT)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{a.activos}/{a.clientes_objetivo}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{a.brechaClientes}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{a.nuevos}/{a.nuevos_objetivo}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{a.recuperados}/{a.recuperados_objetivo}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Móvil: tarjetas (sin desplazamiento horizontal) */}
      <ul className="flex flex-col gap-2.5 px-4 pb-4 md:hidden">
        {lista.map((a) => (
          <li key={a.id} className="rounded-tarjeta border border-borde p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="font-semibold">
                  {posicion.get(a.id)}. {a.nombre}
                </span>
                <span className="block text-sm text-texto-2">{a.departamento}</span>
              </div>
              <SemaforoAsesor estado={a.estado} />
            </div>
            <div className="mt-2 flex items-center justify-between text-[15px]">
              <span className="tabular-nums">
                <strong>{formatoToneladas(a.ventasT)}</strong> de {formatoToneladas(a.metaT)}
              </span>
              <strong className="tabular-nums">{formatoPorcentaje(a.cumplimiento, 0)}</strong>
            </div>
            <div className="mt-1.5">
              <BarraProgreso valor={a.cumplimiento} etiqueta={`Cumplimiento de ${a.nombre}`} />
            </div>
            <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
              <div><dt className="inline text-texto-2">Brecha: </dt><dd className="inline tabular-nums">{formatoToneladas(a.brechaT)}</dd></div>
              <div><dt className="inline text-texto-2">Activos: </dt><dd className="inline tabular-nums">{a.activos}/{a.clientes_objetivo}</dd></div>
              <div><dt className="inline text-texto-2">Nuevos: </dt><dd className="inline tabular-nums">{a.nuevos}/{a.nuevos_objetivo}</dd></div>
              <div><dt className="inline text-texto-2">Recuperados: </dt><dd className="inline tabular-nums">{a.recuperados}/{a.recuperados_objetivo}</dd></div>
            </dl>
            <div className="mt-2.5 flex flex-wrap gap-2 md:flex-nowrap">
              <Link href={`/supervisor/metas#${a.codigo}`} className="inline-flex min-h-11 items-center whitespace-nowrap rounded-control border-[1.5px] border-azul px-3 text-sm font-semibold no-underline">
                Editar meta
              </Link>
              <Link href={`/asesor/${a.codigo}`} className="inline-flex min-h-11 items-center whitespace-nowrap rounded-control bg-fondo px-3 text-sm font-semibold text-tinta no-underline hover:bg-pista hover:text-tinta">
                Ver su vista
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
