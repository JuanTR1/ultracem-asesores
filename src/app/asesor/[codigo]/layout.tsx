import Link from "next/link";
import { AvisoComoSupervisor } from "@/components/Avisos";
import { ChatCemi } from "@/components/chat/ChatCemi";
import { Encabezado } from "@/components/Encabezado";
import { NavAsesor } from "@/components/NavAsesor";
import { Pie } from "@/components/Pie";
import { saldoCanjeable } from "@/lib/calculos/catalogo";
import { totalPuntos } from "@/lib/calculos/gamificacion";
import { cargarDatosAsesor } from "@/lib/datos/cargar";
import { requerirAccesoAsesor } from "@/lib/supabase/sesion";

export const dynamic = "force-dynamic";

const CODIGO_VALIDO = /^A\d{2,3}$/;

/**
 * Marco de la vista del asesor. La guarda de acceso va aquí, antes del límite de carga
 * (loading.tsx), para que la redirección sea HTTP y no se renderice nada de otro asesor.
 */
export default async function LayoutAsesor({ children, params }: LayoutProps<"/asesor/[codigo]">) {
  const { codigo: crudo } = await params;
  const codigo = decodeURIComponent(crudo).toUpperCase();
  const { perfil, comoSupervisor } = await requerirAccesoAsesor(codigo);
  const carga = CODIGO_VALIDO.test(codigo) ? await cargarDatosAsesor(codigo) : null;
  const asesor = carga?.estado === "ok" ? carga.datos.asesor : null;

  return (
    <>
      <Encabezado
        subtitulo={asesor?.departamento ?? "Asesor comercial"}
        usuario={perfil.nombre}
        rol={perfil.rol === "admin" ? "Supervisor" : "Asesor comercial"}
        // Saldo para canjear del asesor de esta vista (D-33); el título dice también los acumulados.
        puntos={carga?.estado === "ok" ? saldoCanjeable(totalPuntos(carga.datos.puntos), carga.datos.canjes) : null}
        acumulados={carga?.estado === "ok" ? totalPuntos(carga.datos.puntos) : null}
        claveContador={codigo}
        enlaceAvisos={perfil.rol === "admin" ? "/supervisor/avisos" : `/asesor/${codigo}/avisos`}
      />
      {asesor ? (
        <>
          <NavAsesor codigo={asesor.codigo} />
          <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-3.5 px-4 pb-24 pt-4 md:pb-6">
            {comoSupervisor && <AvisoComoSupervisor nombre={asesor.nombre} />}
            {children}
          </main>
          {/* Chat con Cemi (D-50): el supervisor que mira esta vista conversa con sus propias herramientas. */}
          <ChatCemi rol={perfil.rol} conBarraInferior />
        </>
      ) : (
        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-3.5 px-4 py-6">
          {carga?.estado === "error" || carga?.estado === "sin-configurar" ? (
            <section role="alert" className="rounded-tarjeta border border-critico-texto/30 bg-critico-fondo p-4">
              <h1 className="text-2xl font-bold text-critico-texto">No pudimos cargar tu información</h1>
              <p className="mt-1">Revisa tu conexión e intenta de nuevo.</p>
              <Link href={`/asesor/${codigo}`} className="mt-3 inline-flex min-h-11 items-center rounded-control bg-azul px-4 font-semibold text-white no-underline hover:bg-azul-hover hover:text-white">
                Reintentar
              </Link>
            </section>
          ) : (
            <section className="rounded-tarjeta border border-borde bg-superficie p-6 text-center">
              <h1 className="text-2xl font-bold">No encontramos este asesor</h1>
              <p className="mt-1 text-texto-2">Revisa el enlace o vuelve al inicio.</p>
              <Link href="/" className="mt-3 inline-flex min-h-11 items-center rounded-control bg-azul px-4 font-semibold text-white no-underline hover:bg-azul-hover hover:text-white">
                Ir al inicio
              </Link>
            </section>
          )}
        </main>
      )}
      <div className="pb-16 md:pb-0">
        <Pie />
      </div>
    </>
  );
}
