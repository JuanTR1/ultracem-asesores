import { Tarjeta } from "@/components/ui";
import { TIPOS_ASESOR, TIPOS_SUPERVISOR } from "@/lib/notificaciones/reglas";
import { crearClienteServidor } from "@/lib/supabase/server";
import { obtenerSesion } from "@/lib/supabase/sesion";
import { PreferenciasAvisos } from "./PreferenciasAvisos";

/** Página de preferencias de avisos de Cemi (asesor y supervisor, D-45). */
export async function PaginaAvisos() {
  const s = await obtenerSesion();
  const perfil = s.estado === "con-sesion" ? s.perfil : null;
  const sb = await crearClienteServidor();
  let disponible = false;
  let pausado = false;
  let silenciados: string[] = [];
  if (perfil && sb) {
    const { data, error } = await sb.from("notif_preferencias").select("pausado, silenciados").eq("usuario_id", perfil.id).maybeSingle();
    disponible = !error || !["42P01", "PGRST205"].includes(error.code ?? "");
    pausado = Boolean(data?.pausado);
    silenciados = (data?.silenciados as string[] | null) ?? [];
  }
  return (
    <>
      <div>
        <h1 className="text-[34px] font-bold leading-[1.05]">Avisos de Cemi</h1>
        <p className="mt-1 text-texto-2">Elige qué te avisa Cemi. Nunca más de 3 al día y solo en horario de trabajo.</p>
      </div>
      <Tarjeta>
        <PreferenciasAvisos tipos={perfil?.rol === "admin" ? TIPOS_SUPERVISOR : TIPOS_ASESOR} pausado={pausado} silenciados={silenciados} disponible={disponible} />
      </Tarjeta>
    </>
  );
}
