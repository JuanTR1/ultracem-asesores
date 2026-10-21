import type { Metadata } from "next";
import Link from "next/link";
import { AvisoComoSupervisor, AvisoMuestra, TarjetaError } from "@/components/Avisos";
import { Cemi, CEMI_ESTADOS } from "@/components/Cemi";
import { Encabezado } from "@/components/Encabezado";
import { Pie } from "@/components/Pie";
import { saludo } from "@/lib/fecha";
import { crearClienteServidor } from "@/lib/supabase/server";
import { requerirAccesoAsesor } from "@/lib/supabase/sesion";

export const metadata: Metadata = { title: "Mi día" };
export const dynamic = "force-dynamic";

const CODIGO_VALIDO = /^A\d{2,3}$/;
type Fila = { codigo: string; nombre: string; departamentos: { nombre: string } | { nombre: string }[] | null };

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

  const supabase = await crearClienteServidor();
  const resultado =
    supabase && CODIGO_VALIDO.test(codigo)
      ? await supabase.from("asesores").select("codigo, nombre, departamentos(nombre)").eq("codigo", codigo).maybeSingle<Fila>()
      : null;
  const asesor = resultado?.data ?? null;
  const depto = asesor ? (Array.isArray(asesor.departamentos) ? asesor.departamentos[0] : asesor.departamentos) : null;

  return (
    <>
      <Encabezado subtitulo={depto?.nombre ?? "Asesor comercial"} usuario={perfil.nombre} />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-3.5 px-4 py-4">
        {resultado?.error ? (
          <TarjetaError
            titulo="No pudimos cargar tu información"
            mensaje="Revisa tu conexión e intenta de nuevo."
            reintentarHref={`/asesor/${codigo}`}
          />
        ) : !asesor ? (
          <NoEncontrado />
        ) : (
          <>
            {comoSupervisor && <AvisoComoSupervisor nombre={asesor.nombre} />}
            <div>
              <p className="text-[15px] text-texto-2">
                {saludo()}, {asesor.nombre.split(" ")[0]}
              </p>
              <h1 className="mt-0.5 text-[34px] font-bold leading-[1.05]">Tu meta de hoy</h1>
            </div>
            <section
              aria-label="Cemi"
              className="flex items-end overflow-hidden rounded-[22px] bg-azul pb-3.5 pl-[18px] pr-2 pt-[18px] text-white"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-2.5 pb-1.5">
                <span className="self-start rounded-full bg-amarillo px-3 py-0.5 text-[13px] font-bold text-tinta">
                  {CEMI_ESTADOS.descansando.nombre}
                </span>
                <p className="titulo text-[24px] font-bold leading-tight">{CEMI_ESTADOS.descansando.mensaje}</p>
                <p className="text-[15px] text-azul-suave">Tu avance, tus clientes y tu tarea del día aparecen aquí.</p>
              </div>
              <div className="w-[112px] shrink-0">
                <Cemi estado="descansando" tamano={136} className="-mb-1 block h-auto w-full" decorativo />
              </div>
            </section>
            <AvisoMuestra />
          </>
        )}
      </main>
      <Pie />
    </>
  );
}
