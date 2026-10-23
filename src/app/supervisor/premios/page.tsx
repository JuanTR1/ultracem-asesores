import type { Metadata } from "next";
import Link from "next/link";
import { TarjetaError } from "@/components/Avisos";
import { AccionesPremio } from "@/components/premios/AccionesAdmin";
import { ImagenPremio } from "@/components/premios/TarjetaPremio";
import { Insignia } from "@/components/Semaforo";
import { Tarjeta } from "@/components/ui";
import { NOMBRE_TIPO, textoLimite } from "@/lib/calculos/catalogo";
import { AVISO_MIGRACION, cargarCatalogoSupervisor, leerNiveles, urlImagenPremio } from "@/lib/datos/catalogo";
import { formatoNumero } from "@/lib/formato";
import { PestanasPremios } from "./Pestanas";

export const metadata: Metadata = { title: "Premios" };

/** Catálogo de puntos (supervisor, D-34): crear, editar, pausar y eliminar premios. */
export default async function Premios({ searchParams }: PageProps<"/supervisor/premios">) {
  const { guardado } = await searchParams;
  const [carga, niveles] = await Promise.all([cargarCatalogoSupervisor(), leerNiveles()]);
  const nombreNivel = (o: number) => niveles.find((n) => n.orden === o)?.nombre ?? `Nivel ${o}`;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[34px] font-bold leading-[1.05] lg:text-[44px]">Premios</h1>
          <p className="mt-1 text-texto-2">Catálogo de puntos: lo que cada asesor puede canjear. Propuesto, pendiente de aprobación de Ultracem.</p>
        </div>
        {carga.estado === "ok" && (
          <Link href="/supervisor/premios/nuevo" className="inline-flex min-h-11 items-center rounded-control bg-azul px-4 font-semibold text-white no-underline hover:bg-azul-hover hover:text-white">
            + Nuevo premio
          </Link>
        )}
      </div>
      <PestanasPremios activa="catalogo" enRevision={carga.estado === "ok" ? carga.datos.canjes.filter((c) => c.estado === "aprobado" || c.estado === "en_revision").length : 0} />
      {typeof guardado === "string" && (
        <p role="status" className="rounded-control bg-ok-fondo px-3 py-2 font-semibold text-ok-texto">
          Premio «{guardado.slice(0, 120)}» guardado.
        </p>
      )}
      {carga.estado === "sin-migracion" ? (
        <Tarjeta>
          <p className="text-texto-2">{AVISO_MIGRACION}</p>
        </Tarjeta>
      ) : carga.estado !== "ok" ? (
        <TarjetaError titulo="No pudimos cargar el catálogo" mensaje="Revisa tu conexión e intenta de nuevo." reintentarHref="/supervisor/premios" />
      ) : carga.datos.premios.length === 0 ? (
        <Tarjeta>
          <p className="text-texto-2">Aún no hay premios. Crea el primero con «Nuevo premio».</p>
        </Tarjeta>
      ) : (
        <ul className="grid gap-3 xl:grid-cols-2">
          {carga.datos.premios.map((p) => {
            const usados = carga.datos.usoEquipo.get(p.id) ?? 0;
            return (
              <li key={p.id} className="flex gap-3 rounded-tarjeta border border-borde bg-superficie p-3">
                <div className="group h-[72px] w-24 shrink-0 overflow-hidden rounded-control border border-borde">
                  <ImagenPremio p={{ nombre: p.nombre, ilustracion: p.ilustracion, imagenUrl: urlImagenPremio(p.imagen_path) }} apagada={p.estado === "pausado"} />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-texto text-[16px] font-bold leading-snug">{p.nombre}</h2>
                    {p.estado === "pausado" && <Insignia tono="riesgo" texto="Pausado" />}
                    {p.aliado_por_confirmar && <Insignia tono="neutro" texto="Aliado por confirmar" />}
                  </div>
                  <p className="text-[14px] tabular-nums">
                    <strong className="text-puntos-texto">★ {formatoNumero(p.puntos)} pts</strong> · {NOMBRE_TIPO[p.tipo]} · desde {nombreNivel(p.nivel_min)}
                  </p>
                  <p className="text-[13px] text-texto-2 tabular-nums">
                    Límite {textoLimite(p.limite_cantidad, p.limite_periodo)} por asesor
                    {p.cupo_equipo_mes !== null ? ` · cupo del equipo ${usados}/${p.cupo_equipo_mes} este mes` : " · sin cupo de equipo"}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Link href={`/supervisor/premios/${p.id}`} className="inline-flex min-h-10 items-center rounded-control border border-azul px-3 text-[14px] font-semibold no-underline">
                      Editar
                    </Link>
                    <AccionesPremio id={p.id} nombre={p.nombre} estado={p.estado === "pausado" ? "pausado" : "activo"} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
