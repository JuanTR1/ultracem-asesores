import type { Metadata } from "next";
import Link from "next/link";
import { TarjetaError } from "@/components/Avisos";
import { AccionesCanje } from "@/components/premios/AccionesAdmin";
import { Insignia, type Tono } from "@/components/Semaforo";
import { Tarjeta } from "@/components/ui";
import { NOMBRE_ESTADO_CANJE, type EstadoCanje } from "@/lib/calculos/catalogo";
import { AVISO_MIGRACION, cargarCatalogoSupervisor } from "@/lib/datos/catalogo";
import { formatoNumero } from "@/lib/formato";
import { PestanasPremios } from "../Pestanas";

export const metadata: Metadata = { title: "Canjes" };

const TONO: Record<EstadoCanje, Tono> = { en_revision: "neutro", aprobado: "potencial", entregado: "ok", rechazado: "critico" };

/**
 * Bandeja de canjes (D-48): los canjes quedan confirmados al instante; aquí se filtran por estado y
 * se marcan como entregados (con fecha). «Por entregar» incluye los antiguos «en revisión».
 */
type Filtro = "por_entregar" | "entregado" | "rechazado" | "todos";
const POR_ENTREGAR: EstadoCanje[] = ["aprobado", "en_revision"];
export default async function Canjes({ searchParams }: PageProps<"/supervisor/premios/canjes">) {
  const sp = await searchParams;
  const filtro: Filtro = sp.estado === "todos" || sp.estado === "entregado" || sp.estado === "rechazado" ? sp.estado : "por_entregar";
  const carga = await cargarCatalogoSupervisor();
  const canjes = carga.estado === "ok" ? carga.datos.canjes : [];
  const enFiltro = (e: EstadoCanje, f: Filtro) => f === "todos" || (f === "por_entregar" ? POR_ENTREGAR.includes(e) : e === f);
  const cuenta = (f: Filtro) => canjes.filter((c) => enFiltro(c.estado, f)).length;
  const lista = canjes.filter((c) => enFiltro(c.estado, filtro));
  const FILTROS: [Filtro, string][] = [
    ["por_entregar", "Por entregar"],
    ["entregado", "Entregados"],
    ...(cuenta("rechazado") > 0 ? ([["rechazado", "Rechazados"]] as [Filtro, string][]) : []),
    ["todos", "Todos"],
  ];
  const chip = (on: boolean) =>
    `inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[14px] font-semibold no-underline ${
      on ? "border-azul bg-azul text-white hover:text-white" : "border-borde-fuerte bg-superficie text-tinta hover:border-azul hover:text-tinta"
    }`;

  return (
    <>
      <div>
        <h1 className="text-[34px] font-bold leading-[1.05] lg:text-[44px]">Premios</h1>
        <p className="mt-1 text-texto-2">Los canjes quedan confirmados al instante. Márcalos como entregados cuando le des el premio al asesor; él recibe el aviso.</p>
      </div>
      <PestanasPremios activa="canjes" enRevision={cuenta("por_entregar")} />
      {carga.estado === "sin-migracion" ? (
        <Tarjeta>
          <p className="text-texto-2">{AVISO_MIGRACION}</p>
        </Tarjeta>
      ) : carga.estado !== "ok" ? (
        <TarjetaError titulo="No pudimos cargar los canjes" mensaje="Revisa tu conexión e intenta de nuevo." reintentarHref="/supervisor/premios/canjes" />
      ) : (
        <>
          <nav aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
            {FILTROS.map(([f, nombre]) => (
              <Link key={f} href={f === "por_entregar" ? "/supervisor/premios/canjes" : `/supervisor/premios/canjes?estado=${f}`} className={chip(filtro === f)} aria-current={filtro === f ? "page" : undefined}>
                {nombre} <span className="tabular-nums">({cuenta(f)})</span>
              </Link>
            ))}
          </nav>
          {lista.length === 0 ? (
            <Tarjeta>
              <p className="text-texto-2">{filtro === "por_entregar" ? "No hay premios por entregar. ¡Al día!" : "No hay canjes en este estado."}</p>
            </Tarjeta>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {lista.map((c) => (
                <li key={c.id} className="flex flex-col gap-2 rounded-tarjeta border border-borde bg-superficie p-3.5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-bold">{c.premio_nombre}</p>
                    <p className="text-[14px] tabular-nums">
                      {c.asesor ? `${c.asesor.nombre} (${c.asesor.codigo})` : "Asesor"} · ★ {formatoNumero(c.puntos)} pts
                    </p>
                    <p className="text-[13px] text-texto-2">
                      Pedido el {new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" }).format(new Date(c.creado_en))}
                      {c.entregado_en && ` · entregado el ${new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeZone: "America/Bogota" }).format(new Date(c.entregado_en))}`}
                    </p>
                    {c.motivo && <p className="text-[13px]">Motivo: {c.motivo}</p>}
                  </div>
                  <div className="flex flex-col items-start gap-2 sm:items-end">
                    <Insignia tono={TONO[c.estado]} texto={NOMBRE_ESTADO_CANJE[c.estado]} />
                    <AccionesCanje id={c.id} estado={c.estado} premio={c.premio_nombre} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}
