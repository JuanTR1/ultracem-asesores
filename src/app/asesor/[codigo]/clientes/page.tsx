import type { Metadata } from "next";
import Link from "next/link";
import { ESTADO_CLIENTE, IconoTono, SemaforoCliente, type Tono } from "@/components/Semaforo";
import { EncabezadoSeccion, Tarjeta } from "@/components/ui";
import type { ClienteCalculado } from "@/lib/calculos/agregados";
import { cargarDatosAsesor, nombreMesCorto } from "@/lib/datos/cargar";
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
/** Filtro activo «iluminado» en su color: fondo suave + borde + texto (contraste AA). */
const ACTIVO: Record<Tono | "todos", string> = {
  todos: "border-azul bg-azul text-white hover:text-white",
  critico: "border-critico-texto bg-critico-fondo text-critico-texto hover:text-critico-texto",
  riesgo: "border-riesgo-texto bg-riesgo-fondo text-riesgo-texto hover:text-riesgo-texto",
  ok: "border-ok-texto bg-ok-fondo text-ok-texto hover:text-ok-texto",
  potencial: "border-azul bg-azul-100 text-azul hover:text-azul",
  neutro: "border-borde-fuerte bg-pista text-tinta hover:text-tinta",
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
  const muni = new Map(d.municipios.map((m) => [m.id, m.nombre]));
  const lista = d.clientes
    .filter((c) => coincide(c, filtro))
    .sort((a, b) => (a.color === null ? 3 : RANGO[a.color]) - (b.color === null ? 3 : RANGO[b.color]) || b.base3MesesT - a.base3MesesT || a.nombre.localeCompare(b.nombre, "es"));

  return (
    <>
      <h1 className="text-[34px] font-bold leading-[1.05]">Mis clientes</h1>
      <Tarjeta aria-labelledby="titulo-clientes">
        <EncabezadoSeccion
          id="titulo-clientes"
          titulo="Clientes por estado"
          ayuda={`Al día, en seguimiento o en riesgo crítico según lo que compró en ${nombreMesCorto(d.meses[d.meses.length - 1])} frente a su promedio de los 3 meses anteriores. Toca un cliente para ver su historial.`}
        />
        <nav aria-label="Filtrar por estado" className="mb-3 flex flex-wrap gap-2">
          {FILTROS.map((f) => {
            const n = d.clientes.filter((c) => coincide(c, f.clave)).length;
            const activo = f.clave === filtro;
            return (
              <Link
                key={f.clave}
                href={f.clave === "todos" ? base : `${base}?color=${f.clave}`}
                scroll={false}
                aria-current={activo ? "true" : undefined}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border-[1.5px] px-3.5 text-sm font-semibold no-underline ${
                  activo ? ACTIVO[f.tono ?? "todos"] : "border-borde bg-superficie text-tinta hover:text-tinta"
                }`}
              >
                {f.tono && (
                  <span className={activo ? "" : COLOR_ICONO[f.tono]}>
                    <IconoTono tono={f.tono} />
                  </span>
                )}
                {f.etiqueta} <span className={activo ? (f.tono ? "font-normal" : "text-azul-suave") : "text-texto-2"}>({n})</span>
              </Link>
            );
          })}
        </nav>
        {d.clientes.length === 0 ? (
          <p className="rounded-control border border-dashed border-borde-fuerte p-4 text-center text-texto-2">Aún no tienes clientes asignados.</p>
        ) : lista.length === 0 ? (
          <p className="rounded-control border border-dashed border-borde-fuerte p-4 text-center text-texto-2">
            {filtro === "rojo" ? "No tienes clientes en riesgo crítico. ¡Muy bien!" : "No hay clientes en este estado."}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {lista.map((c) => (
              <li key={c.id}>
                <details className="group rounded-control border border-borde bg-superficie open:border-azul">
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
                  <DetalleCliente c={c} meses={d.meses} />
                </details>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </>
  );
}

function DetalleCliente({ c, meses }: { c: ClienteCalculado; meses: string[] }) {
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
