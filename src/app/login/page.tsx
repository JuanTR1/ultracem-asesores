import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AvisoConfiguracion } from "@/components/AvisoConfiguracion";
import { Cemi } from "@/components/Cemi";
import { Encabezado } from "@/components/Encabezado";
import { Pie } from "@/components/Pie";
import { obtenerSesion } from "@/lib/supabase/sesion";
import { FormularioLogin } from "./FormularioLogin";

export const metadata: Metadata = { title: "Inicia sesión" };
export const dynamic = "force-dynamic";

export default async function PaginaLogin() {
  const sesion = await obtenerSesion();
  if (sesion.estado === "con-sesion") redirect("/");
  const configurado = sesion.estado !== "sin-configurar";

  return (
    <>
      <Encabezado subtitulo="Copiloto comercial" />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6">
        <section className="rounded-tarjeta border border-borde bg-superficie p-4 sm:p-6">
          <div className="flex items-center gap-3">
            <Cemi estado="atento" tamano={72} decorativo className="shrink-0" />
            <div>
              <h1 className="text-[30px] font-bold leading-tight">Inicia sesión</h1>
              <p className="text-[15px] text-texto-2">Entra con tu correo para ver tu meta y tu tarea del día.</p>
            </div>
          </div>
          <FormularioLogin deshabilitado={!configurado} />
        </section>
        {!configurado && <AvisoConfiguracion compacto />}
        <p className="text-center text-sm text-texto-2">¿Olvidaste tu contraseña? Pídele al supervisor que la restablezca.</p>
      </main>
      <Pie />
    </>
  );
}
