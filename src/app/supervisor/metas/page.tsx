import type { Metadata } from "next";
import Link from "next/link";
import { AvisoMuestra, TarjetaError, TarjetaVacia } from "@/components/Avisos";
import { DesplazarAAncla } from "@/components/DesplazarAAncla";
import { SemaforoAsesor } from "@/components/Semaforo";
import { BarraProgreso, Tarjeta } from "@/components/ui";
import { cargarDatosSupervisor } from "@/lib/datos/cargar";
import { formatoNumero, formatoPorcentaje, formatoToneladas } from "@/lib/formato";
import { CambiosRecientes } from "@/components/supervisor/CambiosRecientes";
import { FiltroAsesores } from "@/components/supervisor/FiltroAsesores";
import { filtrarAsesores, leerFiltros, urlConFiltros } from "@/lib/calculos/filtros-asesores";
import { FormularioMeta } from "./FormularioMeta";

export const metadata: Metadata = { title: "Metas" };

const CAMPO = { participacion_objetivo: "Participación objetivo", clientes_objetivo: "Clientes objetivo" } as const;
const valorCampo = (campo: string, v: number | null) =>
  v === null ? "—" : campo === "participacion_objetivo" ? formatoPorcentaje(v) : formatoNumero(v);

/** RF-A5: definir las metas de cada asesor (participación objetivo y clientes objetivo) con recálculo. */
export default async function Metas({ searchParams }: PageProps<"/supervisor/metas">) {
  const sp = await searchParams;
  const { dep } = sp;
  const filtros = leerFiltros(sp);
  const carga = await cargarDatosSupervisor();
  if (carga.estado === "error" || carga.estado === "sin-configurar")
    return <TarjetaError titulo="No pudimos cargar las metas" mensaje="Revisa tu conexión e intenta de nuevo." reintentarHref="/supervisor/metas" />;
  if (carga.estado === "vacio") return <TarjetaVacia titulo="Aún no hay asesores" mensaje="Carga los datos de muestra con «npm run seed»." />;

  const d = carga.datos;
  const nombrePorId = new Map(d.resumen.asesores.map((a) => [a.id, a.nombre]));
  // Filtro por departamento (D-31): se recuerda en la URL (?dep=BOL).
  const deps = d.resumen.departamentos.filter((x) => d.resumen.asesores.some((a) => a.departamento_id === x.id)).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  const depSel = deps.find((x) => x.codigo === (typeof dep === "string" ? dep.toUpperCase() : "")) ?? null;
  const delDep = [...d.resumen.asesores].filter((a) => !depSel || a.departamento_id === depSel.id).sort((a, b) => a.departamento.localeCompare(b.departamento, "es") || a.nombre.localeCompare(b.nombre, "es"));
  // Filtro por nombre y estado (D-54), encima del de departamento.
  const asesores = filtrarAsesores(delDep, filtros);
  const cambios = d.historialMetas.map((h) => ({
    quien: nombrePorId.get(h.asesor_id) ?? "Asesor",
    texto: `${CAMPO[h.campo as keyof typeof CAMPO] ?? h.campo} de ${valorCampo(h.campo, h.valor_anterior)} a ${valorCampo(h.campo, h.valor_nuevo)}`,
    cuando: new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" }).format(new Date(h.cambiado_en)),
  }));
  const metaTotal = asesores.reduce((s, a) => s + a.metaT, 0);

  return (
    <>
      <div>
        <h1 className="text-[34px] font-bold leading-[1.05] lg:text-[44px]">Metas</h1>
        <p className="mt-1 text-texto-2">
          Define lo que se espera de cada asesor. Meta en toneladas = participación objetivo × mercado de su zona. Suma de metas{depSel ? ` en ${depSel.nombre}` : ""}: {formatoToneladas(metaTotal)} (referencia del PRD: 55.000 t al mes × 7 meses = 385.000 t).
        </p>
      </div>
      <AvisoMuestra />
      <DesplazarAAncla />
      <div className="flex flex-wrap items-center gap-2">
      <nav aria-label="Filtrar por departamento" className="-mx-1 flex flex-wrap gap-2 px-1">
        {[{ codigo: null as string | null, nombre: "Todos" }, ...deps.map((x) => ({ codigo: x.codigo as string | null, nombre: x.nombre }))].map((x) => {
          const activo = (depSel?.codigo ?? null) === x.codigo;
          return (
            <Link
              key={x.codigo ?? "todos"}
              href={urlConFiltros("/supervisor/metas", { dep: x.codigo, q: filtros.q, estado: filtros.estado })}
              aria-current={activo ? "page" : undefined}
              scroll={false}
              className={`inline-flex min-h-11 items-center rounded-full border px-4 text-[15px] font-semibold no-underline ${activo ? "border-azul bg-azul text-white hover:text-white" : "border-borde-fuerte bg-superficie text-tinta hover:border-azul hover:text-tinta"}`}
            >
              {x.nombre}
            </Link>
          );
        })}
      </nav>
      {/* D-54: botón azul cuadrado con los cambios recientes, a la derecha de las zonas */}
      <CambiosRecientes cambios={cambios} />
      </div>
      {typeof dep === "string" && dep !== "" && !depSel && <p role="status" className="text-sm text-texto-2">Ese departamento no existe; se muestran todos.</p>}
      <FiltroAsesores base="/supervisor/metas" filtros={filtros} fijos={{ dep: depSel?.codigo ?? null }} total={delDep.length} visibles={asesores.length} />
      {asesores.length === 0 && (
        <Tarjeta>
          <p className="text-texto-2">Ningún asesor coincide con la búsqueda.</p>
        </Tarjeta>
      )}
      <div className="grid gap-4 xl:grid-cols-2">
        {asesores.map((a) => (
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
