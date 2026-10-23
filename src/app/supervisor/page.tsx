import type { Metadata } from "next";
import Link from "next/link";
import { ColumnasZonas } from "@/components/animaciones/Supervisor";
import { AvisoPrimerUso } from "@/components/avisos/AvisoPrimerUso";
import { AvisoMuestra, TarjetaError, TarjetaVacia } from "@/components/Avisos";
import { SemaforoAsesor, SemaforoParticipacion } from "@/components/Semaforo";
import { FiltroAsesores } from "@/components/supervisor/FiltroAsesores";
import { BarraProgreso, Cifra, EncabezadoSeccion, Tarjeta } from "@/components/ui";
import { filtrarAsesores, leerFiltros, urlConFiltros, type FiltrosAsesores } from "@/lib/calculos/filtros-asesores";
import { ordenarPorAvance, ordenarPorBrecha, ordenarPorOportunidad, type AsesorCalculado } from "@/lib/calculos/agregados";
import { cargarDatosSupervisor, etiquetaPeriodo, type DatosSupervisor } from "@/lib/datos/cargar";
import { formatoNumero, formatoPorcentaje, formatoToneladas } from "@/lib/formato";

export const metadata: Metadata = { title: "Panel del equipo" };

export default async function PanelEquipo({ searchParams }: PageProps<"/supervisor">) {
  const sp = await searchParams;
  const { orden } = sp;
  const porBrecha = orden === "brecha";
  const filtros = leerFiltros(sp);
  const carga = await cargarDatosSupervisor();

  return (
    <>
      <div>
        <h1 className="text-[34px] font-bold leading-[1.05] lg:text-[44px]">Equipo comercial</h1>
        <p className="mt-1 text-texto-2">
          Canal distribución{carga.estado === "ok" ? ` · ${etiquetaPeriodo(carga.datos.meses)}` : ""}. Cifras calculadas desde los datos cargados.
        </p>
      </div>
      {carga.estado === "error" || carga.estado === "sin-configurar" ? (
        <TarjetaError titulo="No pudimos cargar el panel" mensaje="Revisa tu conexión e intenta de nuevo." reintentarHref="/supervisor" />
      ) : carga.estado === "vacio" ? (
        <TarjetaVacia titulo="Aún no hay asesores ni ventas" mensaje="Carga los datos de muestra con «npm run seed» para ver el panel." />
      ) : (
        <>
          <AvisoMuestra />
          <AvisoPrimerUso pregunta="¿Te aviso cuando haya canjes por aprobar y premios por asignar?" />
          <OportunidadNacional d={carga.datos} />
          <CumplimientoPorZona d={carga.datos} />
          <AvanceAsesores filtros={filtros} d={carga.datos} porBrecha={porBrecha} />
        </>
      )}
    </>
  );
}

/** RF-A4: KPI nacional y las tres preguntas. */
function OportunidadNacional({ d }: { d: DatosSupervisor }) {
  const n = d.resumen.nacional;
  const zonas = ordenarPorOportunidad(d.resumen.departamentos.filter((x) => x.zona_comercial));
  const top = zonas[0];
  const masAtras = ordenarPorBrecha(d.resumen.asesores)[0];
  const potencialesSinCompra = d.resumen.clientes.filter(
    (c) => c.estado === "potencial" && d.resumen.municipios.find((m) => m.id === c.municipio_id)?.conCompra === false,
  ).length;
  const t = d.tareasHoy;
  return (
    <Tarjeta aria-labelledby="titulo-kpi">
      <EncabezadoSeccion
        id="titulo-kpi"
        titulo="Oportunidad nacional"
        ayuda={`Participación de Ultracem en el mercado del canal distribución frente a la meta del ${formatoPorcentaje(n.participacionObjetivo, 0)}.`}
        accion={<SemaforoParticipacion color={n.semaforo} titulo="Verde ≥ 10 %, amarillo 8 %–9,99 %, rojo < 8 %" />}
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="flex flex-col justify-center gap-2 rounded-tarjeta bg-azul p-5 text-white">
          <span className="text-xs font-semibold tracking-[0.14em] text-azul-suave">PARTICIPACIÓN ACTUAL</span>
          <span className="cifra text-[56px] font-bold leading-none">{formatoPorcentaje(n.participacion)}</span>
          <span className="text-[15px] text-azul-suave">Meta: {formatoPorcentaje(n.participacionObjetivo)}</span>
          <div className="mt-1 flex items-center justify-between text-sm">
            <span className="text-azul-suave">Avance hacia la meta</span>
            <span className="font-semibold">{formatoPorcentaje(n.avance, 1)}</span>
          </div>
          <div role="progressbar" aria-label="Avance hacia la meta nacional" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((n.avance ?? 0) * 100)} className="h-3 overflow-hidden rounded-full bg-azul-hover">
            <div className="h-full rounded-full bg-amarillo" style={{ width: `${Math.min(100, (n.avance ?? 0) * 100)}%` }} />
          </div>
        </div>
        <div className="an-ladrillos grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Cifra etiqueta="Mercado total" valor={formatoToneladas(n.mercadoT)} detalle="DANE, canal distribución" />
          <Cifra etiqueta="Ventas Ultracem" valor={formatoToneladas(n.ventasT)} />
          <Cifra etiqueta={`Meta (${formatoPorcentaje(n.participacionObjetivo, 0)})`} valor={formatoToneladas(n.objetivoT)} />
          <Cifra
            etiqueta="Oportunidad (faltante)"
            valor={formatoToneladas(n.oportunidadT)}
            detalle={`≈ ${formatoToneladas(n.aportePorAsesorT)} por asesor (${n.numeroAsesores})`}
          />
        </div>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <Pregunta titulo="¿Dónde está la oportunidad?">
          {top ? (
            <>
              <Link href={`/supervisor/zonas/${top.codigo}`} className="font-semibold">
                {top.nombre}
              </Link>
              : {formatoToneladas(top.oportunidadT)} por ganar y {top.municipiosSinCompra} municipios sin compra. {potencialesSinCompra} clientes potenciales esperan en municipios sin compra.
            </>
          ) : (
            "Sin zonas cargadas."
          )}
        </Pregunta>
        <Pregunta titulo="¿Quién la tiene?">
          {masAtras ? (
            <>
              La mayor brecha es la de {masAtras.nombre} ({masAtras.departamento}): va al {formatoPorcentaje(masAtras.cumplimiento, 0)} de su meta y le faltan{" "}
              {formatoToneladas(masAtras.brechaT)}.
            </>
          ) : (
            "Sin asesores."
          )}
        </Pregunta>
        <Pregunta titulo="¿Qué hace hoy el equipo?">
          {t.generadas === 0 ? (
            "Aún no hay tareas del día generadas para hoy. Cuando se generen verás aquí cuántas sugerencias van hechas y cuántas siguen pendientes."
          ) : (
            <>
              {t.asesoresConTarea} asesores con tarea · {t.sugerencias} sugerencias: {t.hechas} hechas y {t.pendientes} pendientes.
            </>
          )}
        </Pregunta>
      </div>
    </Tarjeta>
  );
}

/**
 * #16 Cumplimiento de la meta de los asesores por departamento (ventas / metas de sus asesores).
 * Va en el Panel y no en Zonas para no repetir el mapa, que mide la participación de mercado (D-39).
 */
function CumplimientoPorZona({ d }: { d: DatosSupervisor }) {
  const zonas = d.resumen.departamentos
    .filter((z) => z.zona_comercial)
    .map((z) => {
      const as = d.resumen.asesores.filter((a) => a.departamento_id === z.id);
      const meta = as.reduce((s, a) => s + a.metaT, 0);
      return { nombre: z.nombre, cumplimiento: meta > 0 ? as.reduce((s, a) => s + a.ventasT, 0) / meta : null };
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  if (zonas.length === 0) return null;
  return (
    <Tarjeta aria-labelledby="titulo-cumplimiento-zona">
      <EncabezadoSeccion
        id="titulo-cumplimiento-zona"
        titulo="Cumplimiento por zona"
        ayuda="Ventas de los asesores de cada departamento frente a la suma de sus metas. El mapa de Zonas muestra otra cosa: la participación de mercado."
      />
      <ColumnasZonas zonas={zonas} />
    </Tarjeta>
  );
}

function Pregunta({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="rounded-control border-l-4 border-amarillo bg-fondo px-3 py-2.5 text-[15px] leading-snug">
      <span className="mb-0.5 block text-xs font-bold tracking-[0.08em] text-texto-2 uppercase">{titulo}</span>
      {children}
    </div>
  );
}

/** RF-A1: avance de cada asesor, con semáforo y dos órdenes. */
function AvanceAsesores({ d, porBrecha, filtros }: { d: DatosSupervisor; porBrecha: boolean; filtros: FiltrosAsesores }) {
  // Orden y luego filtro por nombre y estado (D-54): la numeración sigue la del orden completo.
  const ordenada = porBrecha ? ordenarPorBrecha(d.resumen.asesores) : ordenarPorAvance(d.resumen.asesores);
  const posicion = new Map(ordenada.map((a, i) => [a.id, i + 1]));
  const lista = filtrarAsesores(ordenada, filtros);
  const cuenta = (e: string) => d.resumen.asesores.filter((a) => a.estado === e).length;
  const nivelElite = [...d.niveles].sort((a, b) => b.puntos_min - a.puntos_min)[0];
  const elite = nivelElite ? d.resumen.asesores.filter((a) => (d.puntosPorAsesor.get(a.id) ?? 0) >= nivelElite.puntos_min) : [];
  const metaTotal = d.resumen.asesores.reduce((s, a) => s + a.metaT, 0);
  const ventaTotal = d.resumen.asesores.reduce((s, a) => s + a.ventasT, 0);
  return (
    <Tarjeta aria-labelledby="titulo-asesores" className="!p-0">
      <div className="px-4 pt-4 lg:px-5">
        <EncabezadoSeccion
          id="titulo-asesores"
          titulo="Avance por asesor"
          ayuda={`Meta = participación objetivo × mercado de su zona. Metas del equipo: ${formatoToneladas(metaTotal)}; vendido: ${formatoToneladas(ventaTotal)}.`}
          accion={
            <div className="flex rounded-[14px] bg-pista p-1" role="group" aria-label="Orden de la lista">
              <OrdenLink activo={!porBrecha} href={urlConFiltros("/supervisor", { q: filtros.q, estado: filtros.estado })}>
                Más atrás primero
              </OrdenLink>
              <OrdenLink activo={porBrecha} href={urlConFiltros("/supervisor", { orden: "brecha", q: filtros.q, estado: filtros.estado })}>
                Ranking por brecha
              </OrdenLink>
            </div>
          }
        />
        <div className="mb-3 flex flex-wrap gap-2">
          <SemaforoAsesor estado="cumple" />
          <span className="self-center text-sm text-texto-2">{cuenta("cumple")}</span>
          <SemaforoAsesor estado="en_riesgo" />
          <span className="self-center text-sm text-texto-2">{cuenta("en_riesgo")}</span>
          <SemaforoAsesor estado="critico" />
          <span className="self-center text-sm text-texto-2">{cuenta("critico")}</span>
        </div>
        <div className="mb-3">
          <FiltroAsesores base="/supervisor" filtros={filtros} fijos={{ orden: porBrecha ? "brecha" : null }} total={ordenada.length} visibles={lista.length} />
        </div>
        {lista.length === 0 && <p className="mb-3 text-texto-2">Ningún asesor coincide con la búsqueda.</p>}
        {elite.length > 0 && nivelElite && (
          <p className="mb-3 rounded-control bg-amarillo-100 px-3 py-2 text-[15px]">
            <strong>Mención:</strong> {elite.map((a) => a.nombre).join(", ")} {elite.length === 1 ? "llegó" : "llegaron"} al nivel {nivelElite.nombre}. ¡Felicitaciones!
          </p>
        )}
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
            <div className="mt-2.5"><Acciones a={a} /></div>
          </li>
        ))}
      </ul>
    </Tarjeta>
  );
}

function OrdenLink({ activo, href, children }: { activo: boolean; href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={activo ? "true" : undefined}
      className={`inline-flex min-h-11 items-center rounded-[11px] px-3.5 text-[15px] no-underline ${
        activo ? "bg-superficie font-bold text-azul" : "font-semibold text-texto-2 hover:text-tinta"
      }`}
    >
      {children}
    </Link>
  );
}

function Acciones({ a }: { a: AsesorCalculado }) {
  return (
    <div className="flex flex-wrap gap-2 md:flex-nowrap">
      <Link
        href={`/supervisor/metas#${a.codigo}`}
        className="inline-flex min-h-11 items-center whitespace-nowrap rounded-control border-[1.5px] border-azul px-3 text-sm font-semibold no-underline"
      >
        Editar meta
      </Link>
      <Link
        href={`/asesor/${a.codigo}`}
        className="inline-flex min-h-11 items-center whitespace-nowrap rounded-control bg-fondo px-3 text-sm font-semibold text-tinta no-underline hover:bg-pista hover:text-tinta"
      >
        Ver su vista
      </Link>
    </div>
  );
}
