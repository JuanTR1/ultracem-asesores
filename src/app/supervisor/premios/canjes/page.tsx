import type { Metadata } from "next";
import Link from "next/link";
import { TarjetaError } from "@/components/Avisos";
import { AccionesCanje } from "@/components/premios/AccionesAdmin";
import { Insignia, type Tono } from "@/components/Semaforo";
import { Tarjeta } from "@/components/ui";
import { ESTADOS_CANJE, NOMBRE_ESTADO_CANJE, type EstadoCanje } from "@/lib/calculos/catalogo";
import { AVISO_MIGRACION, cargarCatalogoSupervisor } from "@/lib/datos/catalogo";
import { formatoNumero } from "@/lib/formato";
import { PestanasPremios } from "../Pestanas";

export const metadata: Metadata = { title: "Canjes" };

const TONO: Record<EstadoCanje, Tono> = { en_revision: "neutro", aprobado: "potencial", entregado: "ok", rechazado: "critico" };

/** Bandeja de canjes (D-35): filtrar por estado; aprobar, rechazar con motivo o marcar entregado. */
export default async function Canjes({ searchParams }: PageProps<"/supervisor/premios/canjes">) {
  const sp = await searchParams;
  const filtro: EstadoCanje | "todos" =
    sp.estado === "todos" ? "todos" : typeof sp.estado === "string" && (ESTADOS_CANJE as readonly string[]).includes(sp.estado) ? (sp.estado as EstadoCanje) : "en_revision";
  const carga = await cargarCatalogoSupervisor();
  const canjes = carga.estado === "ok" ? carga.datos.canjes : [];
  const cuenta = (e: EstadoCanje) => canjes.filter((c) => c.estado === e).length;
  const lista = filtro === "todos" ? canjes : canjes.filter((c) => c.estado === filtro);
  const chip = (on: boolean) =>
    `inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[14px] font-semibold no-underline ${
      on ? "border-azul bg-azul text-white hover:text-white" : "border-borde-fuerte bg-superficie text-tinta hover:border-azul hover:text-tinta"
    }`;

  return (
    <>
      <div>
        <h1 className="text-[34px] font-bold leading-[1.05] lg:text-[44px]">Premios</h1>
        <p className="mt-1 text-texto-2">Revisa los canjes de los asesores. Si rechazas uno, los puntos vuelven a su saldo.</p>
      </div>
      <PestanasPremios activa="canjes" enRevision={cuenta("en_revision")} />
      {carga.estado === "sin-migracion" ? (
        <Tarjeta>
          <p className="text-texto-2">{AVISO_MIGRACION}</p>
        </Tarjeta>
      ) : carga.estado !== "ok" ? (
        <TarjetaError titulo="No pudimos cargar los canjes" mensaje="Revisa tu conexión e intenta de nuevo." reintentarHref="/supervisor/premios/canjes" />
      ) : (
        <>
          <nav aria-label="Filtrar por estado" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0">
            {ESTADOS_CANJE.map((e) => (
              <Link key={e} href={`/supervisor/premios/canjes?estado=${e}`} className={chip(filtro === e)} aria-current={filtro === e ? "page" : undefined}>
                {NOMBRE_ESTADO_CANJE[e]} <span className="tabular-nums">({cuenta(e)})</span>
              </Link>
            ))}
            <Link href="/supervisor/premios/canjes?estado=todos" className={chip(filtro === "todos")} aria-current={filtro === "todos" ? "page" : undefined}>
              Todos <span className="tabular-nums">({canjes.length})</span>
            </Link>
          </nav>
          {lista.length === 0 ? (
            <Tarjeta>
              <p className="text-texto-2">{filtro === "en_revision" ? "No hay canjes por revisar. ¡Al día!" : "No hay canjes en este estado."}</p>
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
