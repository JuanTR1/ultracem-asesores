import type { Metadata } from "next";
import { CemiAsoma } from "@/components/animaciones/CemiAsoma";
import Link from "next/link";
import { ESTADO_CLIENTE, IconoTono, SemaforoCliente, type Tono } from "@/components/Semaforo";
import { EscenaVacio } from "@/components/animaciones/Escenas";
import { IndicadorFiltro } from "@/components/animaciones/Widgets";
import { EncabezadoSeccion, Tarjeta } from "@/components/ui";
import type { ClienteCalculado } from "@/lib/calculos/agregados";
import { BotonVisitaExtra, ResumenVisitasExtra } from "@/components/asesor/VisitaExtra";
import { elegibilidadVisitaExtra, visitasHoy, type MotivoNoElegible } from "@/lib/calculos/visitas-extra";
import { cargarDatosAsesor, nombreMesCorto } from "@/lib/datos/cargar";
import { obtenerSesion } from "@/lib/supabase/sesion";
import { formatoNumero, formatoPorcentaje, formatoToneladas, SIN_DATO } from "@/lib/formato";

export const metadata: Metadata = { title: "Mis clientes" };

type Filtro = "todos" | "rojo" | "amarillo" | "verde" | "potencial";
/** Filtros con los mismos nombres e íconos que las insignias (D-27). La URL conserva ?color=rojo… */
const FILTROS: { clave: Filtro; etiqueta: string; tono: Tono | null }[] = [
  { clave: "todos", etiqueta: "Todos", tono: null },
  { clave: "rojo", etiqueta: ESTADO_CLIENTE.rojo.plural, tono: ESTADO_CLIENTE.rojo.tono },
  { clave: "amarillo", etiqueta: ESTADO_CLIENTE.amarillo.plural, tono: ESTADO_CLIENTE.amarillo.tono },
  { clave: "verde", etiqueta: ESTADO_CLIENTE.verde.plural, tono: ESTADO_CLIENTE.verde.tono },
  { clave: "potencial", etiqueta: ESTADO_CLIENTE.potencial.plural, tono: ESTADO_CLIENTE.potencial.tono },
];
/**
 * Filtro activo «iluminado» en su color (contraste AA). El fondo y el borde los pone el indicador
 * que se desliza (#9, D-39); el filtro activo solo cambia el color del texto.
 */
const INDICADOR: Record<Tono | "todos", string> = {
  todos: "border-azul bg-azul",
  critico: "border-critico-texto bg-critico-fondo",
  riesgo: "border-riesgo-texto bg-riesgo-fondo",
  ok: "border-ok-texto bg-ok-fondo",
  potencial: "border-azul bg-azul-100",
  neutro: "border-borde-fuerte bg-pista",
};
const TEXTO_ACTIVO: Record<Tono | "todos", string> = {
  todos: "text-white hover:text-white",
  critico: "text-critico-texto hover:text-critico-texto",
  riesgo: "text-riesgo-texto hover:text-riesgo-texto",
  ok: "text-ok-texto hover:text-ok-texto",
  potencial: "text-azul hover:text-azul",
  neutro: "text-tinta hover:text-tinta",
};
const COLOR_ICONO: Record<Tono, string> = {
  critico: "text-critico-texto",
  riesgo: "text-riesgo-texto",
  ok: "text-ok-texto",
  potencial: "text-azul",
  neutro: "text-texto-2",
};
const ESTADO: Record<ClienteCalculado["estado"], string> = {
  activo: "Activo",
  nuevo: "Nuevo",
  recuperado: "Recuperado",
  por_recuperar: "Por recuperar",
  potencial: "Potencial (no atendido)",
};
const EXPLICA: Record<"verde" | "amarillo" | "rojo", string> = {
  verde: "compró igual o más que su promedio de los 3 meses anteriores",
  amarillo: "compró entre el 80 % y el 99 % de su promedio",
  rojo: "compró menos del 80 % de su promedio o no compró este mes",
};
const RANGO = { rojo: 0, amarillo: 1, verde: 2 } as const;
const FONDO_ESTADO = { rojo: "var(--critico-fondo)", amarillo: "var(--riesgo-fondo)", verde: "var(--ok-fondo)", potencial: "var(--azul-100)" } as const;
const coincide = (c: ClienteCalculado, f: Filtro) => f === "todos" || (f === "potencial" ? c.color === null : c.color === f);

/** RF-V2: mis clientes por color, con filtro y detalle (datos básicos + historial ene–jul). */
export default async function ClientesAsesor({ params, searchParams }: PageProps<"/asesor/[codigo]/clientes">) {
  const { codigo } = await params;
  const { color } = await searchParams;
  const filtro: Filtro = FILTROS.some((f) => f.clave === color) ? (color as Filtro) : "todos";
  const carga = await cargarDatosAsesor(decodeURIComponent(codigo).toUpperCase());
  if (carga.estado !== "ok") return null;
  const d = carga.datos;
  const base = `/asesor/${d.asesor.codigo}/clientes`;
  // B29 (D-55): visitas extra solo las registra el propio asesor (el supervisor mira) y solo si
  // ya se aplicó la migración 0008.
  const sesion = await obtenerSesion();
  const puedeVisitar = d.visitasExtraDisponibles && sesion.estado === "con-sesion" && sesion.perfil.rol === "asesor" && sesion.perfil.asesor_id === d.asesor.id;
  const ctxVisita = { enTareaHoy: new Set((d.tareaHoy?.items ?? []).map((i) => i.cliente_id)), visitas: d.visitasExtra, hoy: d.hoy };
  const hechasHoy = visitasHoy(d.visitasExtra, d.hoy);
  const muni = new Map(d.municipios.map((m) => [m.id, m.nombre]));
  const lista = d.clientes
    .filter((c) => coincide(c, filtro))
    .sort((a, b) => (a.color === null ? 3 : RANGO[a.color]) - (b.color === null ? 3 : RANGO[b.color]) || b.base3MesesT - a.base3MesesT || a.nombre.localeCompare(b.nombre, "es"));

  return (
    <>
      <h1 className="text-[34px] font-bold leading-[1.05]">Mis clientes</h1>
      <Tarjeta aria-labelledby="titulo-clientes" className="relative">
        <CemiAsoma estado="atento" />
        <EncabezadoSeccion
          id="titulo-clientes"
          titulo="Clientes por estado"
          ayuda={`Al día, en seguimiento o en riesgo crítico según lo que compró en ${nombreMesCorto(d.meses[d.meses.length - 1])} frente a su promedio de los 3 meses anteriores. Toca un cliente para ver su historial.`}
        />
        {puedeVisitar && <ResumenVisitasExtra hechas={hechasHoy} />}
        {/* Filtros compactos (D-47): los inactivos muestran solo su ícono y su número; el activo se
            despliega con su nombre. Caben en 375 px, sin barra de desplazamiento. */}
        <nav aria-label="Filtrar por estado" className="sin-scrollbar mb-3 overflow-hidden rounded-full bg-fondo p-1">
          <IndicadorFiltro activo={filtro} claseActiva={INDICADOR[FILTROS.find((f) => f.clave === filtro)?.tono ?? "todos"]}>
          {FILTROS.map((f) => {
            const n = d.clientes.filter((c) => coincide(c, f.clave)).length;
            const activo = f.clave === filtro;
            const nombre = `${f.etiqueta}: ${n} ${n === 1 ? "cliente" : "clientes"}`;
            return (
              <Link
                key={f.clave}
                href={f.clave === "todos" ? base : `${base}?color=${f.clave}`}
                scroll={false}
                aria-current={activo ? "true" : undefined}
                aria-label={nombre}
                title={nombre}
                className={`relative z-[1] inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-full border-[1.5px] border-transparent px-2 text-[13px] font-semibold no-underline ${
                  activo ? `${TEXTO_ACTIVO[f.tono ?? "todos"]} px-3` : "text-tinta hover:text-tinta"
                }`}
              >
                <span aria-hidden="true" className={activo ? "" : f.tono ? COLOR_ICONO[f.tono] : "text-azul"}>
                  {f.tono ? (
                    <IconoTono tono={f.tono} />
                  ) : (
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                      <path d="M3 4h10M3 8h10M3 12h10" />
                    </svg>
                  )}
                </span>
                <span
                  aria-hidden="true"
                  className={`overflow-hidden transition-[max-width,opacity] duration-300 ease-out ${activo ? "max-w-[130px] opacity-100" : "max-w-0 opacity-0"}`}
                >
                  {f.etiqueta}
                </span>
                <span aria-hidden="true" className={`text-[12px] ${activo ? (f.tono ? "font-normal" : "text-azul-suave") : "hidden text-texto-2 min-[400px]:inline"}`}>
                  {n}
                </span>
              </Link>
            );
          })}
          </IndicadorFiltro>
        </nav>
        {d.clientes.length === 0 ? (
          <div className="flex flex-col items-center rounded-control border border-dashed border-borde-fuerte p-4 text-center">
            <EscenaVacio />
            <p className="an-aparece text-texto-2">Aún no tienes clientes asignados. Tu supervisor te los asigna.</p>
          </div>
        ) : lista.length === 0 ? (
          <div className="flex flex-col items-center rounded-control border border-dashed border-borde-fuerte p-4 text-center">
            <EscenaVacio />
            <p className="an-aparece font-semibold">{filtro === "rojo" ? "No tienes clientes en riesgo crítico. ¡Muy bien!" : "No hay clientes en este estado."}</p>
            <Link href={base} className="an-aparece mt-2 inline-flex min-h-11 items-center rounded-control bg-azul px-4 font-semibold text-white no-underline hover:bg-azul-hover hover:text-white">
              Ver todos
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {lista.map((c, i) => (
              // Entran escalonados al cambiar de filtro (#9, D-39).
              <li key={`${filtro}-${c.id}`} className="an-entra" style={{ animationDelay: `${Math.min(i, 10) * 40}ms` }}>
                <details
                  className="group rounded-control border border-borde open:border-azul"
                  // Fondo suave del color del estado en vez de la línea (D-57): el tono de la insignia
                  // mezclado con la superficie para que no sea fuerte; funciona en claro y oscuro.
                  style={{ background: `color-mix(in srgb, ${FONDO_ESTADO[c.color ?? "potencial"]} 55%, var(--superficie))` }}
                >
                  <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 px-3 py-2.5 [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold">{c.nombre}</span>
                      {c.codigo && <span className="block text-sm font-bold tabular-nums">N.º {c.codigo}</span>}
                      <span className="block text-sm text-texto-2">
                        {muni.get(c.municipio_id) ?? SIN_DATO} · {ESTADO[c.estado]}
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <SemaforoCliente color={c.color} />
                      {c.color !== null && <span className="text-sm tabular-nums text-texto-2">{formatoToneladas(c.ultimoMesT)}</span>}
                    </span>
                  </summary>
                  <DetalleCliente c={c} meses={d.meses} visita={puedeVisitar ? elegibilidadVisitaExtra(c, ctxVisita) : null} />
                </details>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </>
  );
}

function DetalleCliente({ c, meses, visita }: { c: ClienteCalculado; meses: string[]; visita: { ok: true } | { ok: false; motivo: MotivoNoElegible } | null }) {
  const max = Math.max(...c.historial, 1);
  const ratio = c.base3MesesT > 0 ? c.ultimoMesT / c.base3MesesT : null;
  return (
    <div className="border-t border-pista px-3 pb-3 pt-2 text-[15px]">
      <p className="mb-1.5">
        <strong>{c.nombre}</strong>
        {c.codigo && (
          <>
            {" "}· <strong className="tabular-nums">N.º {c.codigo}</strong>
          </>
        )}
      </p>
      {c.color ? (
        <p>
          <strong>{ESTADO_CLIENTE[c.color].texto}</strong>: {EXPLICA[c.color]}. Este mes: {formatoToneladas(c.ultimoMesT)} ·
          promedio de los 3 meses anteriores: {formatoToneladas(c.base3MesesT)}
          {ratio !== null ? ` (${formatoPorcentaje(ratio, 0)})` : ""}.
        </p>
      ) : (
        <p>Cliente potencial: aún no compra a Ultracem. Tamaño estimado: {c.tamano_estimado_t === null ? SIN_DATO : `${formatoToneladas(c.tamano_estimado_t)} al mes`}.</p>
      )}
      {visita && <BotonVisitaExtra clienteId={c.id} elegible={visita.ok} motivo={visita.ok ? null : visita.motivo} />}
      <dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
        <div><dt className="inline text-texto-2">Teléfono: </dt><dd className="inline">{c.telefono ? <strong className="tabular-nums">{c.telefono}</strong> : SIN_DATO}</dd></div>
        <div><dt className="inline text-texto-2">Dirección: </dt><dd className="inline">{c.direccion ?? SIN_DATO}</dd></div>
        <div><dt className="inline text-texto-2">Compras en el período: </dt><dd className="inline tabular-nums">{formatoToneladas(c.totalPeriodoT)}</dd></div>
        <div><dt className="inline text-texto-2">Cliente desde: </dt><dd className="inline">{c.fecha_primera_compra ? c.fecha_primera_compra.slice(0, 7) : SIN_DATO}</dd></div>
      </dl>
      {c.tipo === "atendido" && (
        <figure className="mt-3">
          <figcaption className="mb-1 text-sm text-texto-2">Historial de compra (t por mes)</figcaption>
          <div className="flex h-24 items-end gap-1.5" role="img" aria-label={`Historial: ${c.historial.map((t, i) => `${nombreMesCorto(meses[i])} ${formatoNumero(t)} t`).join(", ")}`}>
            {c.historial.map((t, i) => (
              <div key={meses[i]} className="flex flex-1 flex-col items-center gap-0.5">
                <span className="text-[11px] tabular-nums text-texto-2">{formatoNumero(t)}</span>
                <span className="block w-full rounded-t bg-azul" style={{ height: `${Math.max(2, (t / max) * 56)}px` }} />
                <span className="text-[12px] text-texto-2">{nombreMesCorto(meses[i])}</span>
              </div>
            ))}
          </div>
        </figure>
      )}
    </div>
  );
}
