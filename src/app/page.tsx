import Link from "next/link";
import { redirect } from "next/navigation";
import { AvisoConfiguracion } from "@/components/AvisoConfiguracion";
import { Cemi, CEMI_ESTADOS } from "@/components/Cemi";
import { Encabezado } from "@/components/Encabezado";
import { Pie } from "@/components/Pie";
import { PRODUCTO } from "@/lib/config";
import { saludo } from "@/lib/fecha";
import { obtenerSesion, rutaInicio } from "@/lib/supabase/sesion";

export const dynamic = "force-dynamic";

const QUE_HACE = [
  { titulo: "Tu tarea del día", texto: "Hasta 5 clientes sugeridos y por qué visitarlos hoy." },
  { titulo: "Tus clientes por color", texto: "Verde, amarillo o rojo según su compra frente a lo esperado." },
  { titulo: "Tus logros", texto: "Puntos, racha y niveles por el trabajo de cada día." },
];

export default async function Inicio() {
  const sesion = await obtenerSesion();
  // Con sesión, cada rol va a su vista: supervisor → /supervisor, asesor → /asesor/<código>.
  if (sesion.estado === "con-sesion" && rutaInicio(sesion.perfil) !== "/") redirect(rutaInicio(sesion.perfil));
  const conSesion = sesion.estado === "con-sesion";
  const nombre = conSesion ? sesion.perfil.nombre : null;
  const subtitulo = conSesion ? (sesion.perfil.rol === "admin" ? "Supervisión" : "Asesor comercial") : "Copiloto comercial";

  return (
    <>
      <Encabezado subtitulo={subtitulo} usuario={nombre} />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-4 py-4 sm:py-6">
        <div>
          <p className="text-[15px] text-texto-2">{nombre ? `${saludo()}, ${nombre.split(" ")[0]}` : "Bienvenido a"}</p>
          <h1 className="mt-0.5 text-[34px] font-bold leading-[1.05] sm:text-[44px]">{PRODUCTO.nombre}</h1>
        </div>

        <section
          aria-label="Presentación"
          className="flex items-end overflow-hidden rounded-[22px] bg-azul pb-3.5 pl-[18px] pr-2 pt-[18px] text-white"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-2.5 pb-1.5">
            <span className="self-start rounded-full bg-amarillo px-3 py-0.5 text-[13px] font-bold text-tinta">
              Canal distribución
            </span>
            <p className="text-xs font-semibold tracking-[0.14em] text-azul-suave">META DE ULTRACEM</p>
            <p className="titulo text-[26px] font-bold leading-tight sm:text-[32px]">Subir la participación de mercado al 10 %</p>
            <p className="text-[15px] text-azul-suave">{PRODUCTO.lema}</p>
            {sesion.estado === "sin-sesion" && (
              <Link
                href="/login"
                className="mt-1 flex min-h-[52px] items-center justify-center self-stretch rounded-control bg-amarillo px-4 text-[17px] font-bold text-tinta no-underline hover:bg-amarillo-borde hover:text-tinta sm:self-start"
              >
                Iniciar sesión
              </Link>
            )}
          </div>
          <div className="w-[112px] shrink-0 sm:w-[150px]">
            <Cemi estado={conSesion ? "contento" : "atento"} tamano={150} marca className="-mb-1 block h-auto w-full" decorativo />
          </div>
        </section>

        {sesion.estado === "sin-configurar" && <AvisoConfiguracion />}

        {sesion.estado === "error" && (
          <section role="alert" className="rounded-tarjeta border border-critico-texto/30 bg-critico-fondo p-4">
            <h2 className="text-xl font-bold text-critico-texto">No pudimos cargar tu información</h2>
            <p className="mt-1">{sesion.mensaje} Revisa tu conexión e intenta de nuevo.</p>
            <Link
              href="/"
              className="mt-3 inline-flex min-h-11 items-center rounded-control bg-azul px-4 font-semibold text-white no-underline hover:bg-azul-hover hover:text-white"
            >
              Reintentar
            </Link>
          </section>
        )}

        {sesion.estado === "sin-perfil" && (
          <section role="status" className="rounded-tarjeta border border-borde bg-superficie p-4">
            <h2 className="text-xl font-bold">Tu usuario aún no tiene un rol asignado</h2>
            <p className="mt-1 text-texto-2">
              Iniciaste sesión como {sesion.email ?? "este usuario"}, pero no encontramos tu perfil de asesor o supervisor.
              Pídele al administrador que lo cree.
            </p>
          </section>
        )}

        {conSesion && (
          <section
            aria-label="Mensaje de Cemi"
            className="flex flex-col gap-0.5 rounded-tarjeta border border-borde bg-superficie px-4 py-3"
          >
            <span className="text-xs font-bold tracking-[0.14em] text-azul">CEMI DICE</span>
            <span className="text-[17px] font-semibold leading-snug">
              {sesion.perfil.rol === "admin"
                ? "Tu panel del equipo se está preparando. Muy pronto verás la oportunidad por zona y el avance de cada asesor."
                : `${CEMI_ESTADOS.contento.mensaje} Muy pronto verás aquí tu meta, tus clientes y tu tarea del día.`}
            </span>
          </section>
        )}

        <section aria-labelledby="que-hace" className="flex flex-col gap-2.5">
          <h2 id="que-hace" className="font-texto text-xs font-bold tracking-[0.14em] text-texto-2">
            QUÉ ENCUENTRAS AQUÍ
          </h2>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {QUE_HACE.map((x) => (
              <div key={x.titulo} className="flex flex-col gap-1 rounded-tarjeta border border-borde bg-superficie p-4">
                <span className="text-base font-semibold">{x.titulo}</span>
                <span className="text-sm text-texto-2">{x.texto}</span>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Pie />
    </>
  );
}
