import type { Metadata } from "next";
import Link from "next/link";
import { AvisoComoSupervisor, AvisoMuestra, TarjetaError } from "@/components/Avisos";
import { Cemi, CEMI_ESTADOS } from "@/components/Cemi";
import { Encabezado } from "@/components/Encabezado";
import { Pie } from "@/components/Pie";
import { SemaforoAsesor } from "@/components/Semaforo";
import { BarraProgreso, EncabezadoSeccion, Tarjeta } from "@/components/ui";
import { aportePorAsesor, oportunidadT, participacion } from "@/lib/calculos/participacion";
import { cargarDatosAsesor, etiquetaPeriodo, type DatosAsesor } from "@/lib/datos/cargar";
import { saludo } from "@/lib/fecha";
import { formatoNumero, formatoPorcentaje, formatoToneladas } from "@/lib/formato";
import { requerirAccesoAsesor } from "@/lib/supabase/sesion";

export const metadata: Metadata = { title: "Mi día" };
export const dynamic = "force-dynamic";

const CODIGO_VALIDO = /^A\d{2,3}$/;

function NoEncontrado() {
  return (
    <section className="rounded-tarjeta border border-borde bg-superficie p-6 text-center">
      <h1 className="text-2xl font-bold">No encontramos este asesor</h1>
      <p className="mt-1 text-texto-2">Revisa el enlace o vuelve al inicio.</p>
      <Link
        href="/"
        className="mt-3 inline-flex min-h-11 items-center rounded-control bg-azul px-4 font-semibold text-white no-underline hover:bg-azul-hover hover:text-white"
      >
        Ir al inicio
      </Link>
    </section>
  );
}

export default async function VistaAsesor({ params }: PageProps<"/asesor/[codigo]">) {
  const { codigo: crudo } = await params;
  const codigo = decodeURIComponent(crudo).toUpperCase();
  // El admin puede abrir cualquier asesor; un asesor solo el suyo (si no, vuelve a su vista).
  const { perfil, comoSupervisor } = await requerirAccesoAsesor(codigo);
  const carga = CODIGO_VALIDO.test(codigo) ? await cargarDatosAsesor(codigo) : ({ estado: "vacio" } as const);
  const d = carga.estado === "ok" ? carga.datos : null;

  return (
    <>
      <Encabezado subtitulo={d?.asesor.departamento ?? "Asesor comercial"} usuario={perfil.nombre} />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-3.5 px-4 py-4">
        {carga.estado === "error" || carga.estado === "sin-configurar" ? (
          <TarjetaError titulo="No pudimos cargar tu información" mensaje="Revisa tu conexión e intenta de nuevo." reintentarHref={`/asesor/${codigo}`} />
        ) : !d ? (
          <NoEncontrado />
        ) : (
          <>
            {comoSupervisor && <AvisoComoSupervisor nombre={d.asesor.nombre} />}
            <div>
              <p className="text-[15px] text-texto-2">
                {saludo()}, {d.asesor.nombre.split(" ")[0]}
              </p>
              <h1 className="mt-0.5 text-[34px] font-bold leading-[1.05]">Tu meta de hoy</h1>
            </div>
            <section aria-label="Cemi" className="flex items-end overflow-hidden rounded-[22px] bg-azul pb-3.5 pl-[18px] pr-2 pt-[18px] text-white">
              <div className="flex min-w-0 flex-1 flex-col gap-2.5 pb-1.5">
                <span className="self-start rounded-full bg-amarillo px-3 py-0.5 text-[13px] font-bold text-tinta">{CEMI_ESTADOS.descansando.nombre}</span>
                <p className="titulo text-[24px] font-bold leading-tight">{CEMI_ESTADOS.descansando.mensaje}</p>
                <p className="text-[15px] text-azul-suave">Tu tarea del día aparecerá aquí.</p>
              </div>
              <div className="w-[112px] shrink-0">
                <Cemi estado="descansando" tamano={136} className="-mb-1 block h-auto w-full" decorativo />
              </div>
            </section>
            <MiAvance d={d} />
            <AvisoMuestra />
          </>
        )}
      </main>
      <Pie />
    </>
  );
}

/** RF-V1 (base): meta, venta, cumplimiento y aporte a la meta de Ultracem. Tono cercano, sin comparar. */
function MiAvance({ d }: { d: DatosAsesor }) {
  const a = d.asesor;
  const n = d.nacional;
  const partNac = participacion(n.ventasT, n.mercadoT);
  const opNac = oportunidadT(n.ventasT, n.mercadoT, n.participacionObjetivo);
  const aporte = aportePorAsesor(opNac, n.asesores);
  return (
    <Tarjeta aria-labelledby="titulo-avance">
      <EncabezadoSeccion
        id="titulo-avance"
        titulo={`Mi avance · ${etiquetaPeriodo(d.meses)}`}
        ayuda="Meta definida por tu supervisor: participación objetivo × mercado de tu zona."
        accion={<SemaforoAsesor estado={a.estado} />}
      />
      <div className="flex items-baseline justify-between gap-2 text-[15px]">
        <span className="tabular-nums">
          <strong className="cifra text-[28px] text-azul">{formatoToneladas(a.ventasT)}</strong> de {formatoToneladas(a.metaT)}
        </span>
        <strong className="tabular-nums">{formatoPorcentaje(a.cumplimiento, 0)}</strong>
      </div>
      <div className="mt-1.5">
        <BarraProgreso valor={a.cumplimiento} etiqueta="Avance de tu meta" alto="h-3" />
      </div>
      <p className="mt-3 rounded-control bg-fondo px-3 py-2.5 text-[15px]">
        {a.brechaT > 0 ? (
          <>
            Te faltan <strong>{formatoToneladas(a.brechaT)}</strong>.{" "}
            {a.clientesFaltantes !== null && a.pedidoPromedioFaltante !== null ? (
              <>
                Puedes llegar sumando <strong>{formatoNumero(a.clientesFaltantes)} clientes</strong> con tu pedido promedio actual ({formatoToneladas(a.pedidoPromedio, 1)}), o con{" "}
                <strong>{formatoToneladas(a.pedidoPromedioFaltante, 1)} más por cliente</strong> con tus {a.activos} clientes activos.
              </>
            ) : (
              "Tu primer cliente activo te pone en marcha."
            )}
          </>
        ) : (
          "Ya cumpliste tu meta. Cada tonelada extra suma a la meta de Ultracem."
        )}
      </p>
      {partNac !== null && aporte !== null && (
        <p className="mt-3 text-[15px]">
          Ultracem participa con el {formatoPorcentaje(partNac)} del mercado. Si el equipo llega al {formatoPorcentaje(n.participacionObjetivo, 0)}, se generan unas{" "}
          {formatoNumero(Math.round(opNac / 1000))} mil toneladas adicionales. Tu aporte esperado es de <strong>{formatoNumero(aporte)} toneladas</strong>.
        </p>
      )}
    </Tarjeta>
  );
}
