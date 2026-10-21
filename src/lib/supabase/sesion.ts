import "server-only";

import { crearClienteServidor } from "./server";

export type Rol = "admin" | "asesor";
export type Perfil = { id: string; nombre: string; rol: Rol; asesor_id: string | null };

export type EstadoSesion =
  | { estado: "sin-configurar" }
  | { estado: "sin-sesion" }
  | { estado: "sin-perfil"; email: string | null }
  | { estado: "error"; mensaje: string }
  | { estado: "con-sesion"; email: string | null; perfil: Perfil };

/** Usuario actual y su perfil (rol). Nunca lanza: devuelve un estado que la vista sabe mostrar. */
export async function obtenerSesion(): Promise<EstadoSesion> {
  const supabase = await crearClienteServidor();
  if (!supabase) return { estado: "sin-configurar" };
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return { estado: "sin-sesion" };
    const { data: perfil, error: errPerfil } = await supabase
      .from("perfiles")
      .select("id, nombre, rol, asesor_id")
      .eq("id", data.user.id)
      .maybeSingle();
    if (errPerfil) return { estado: "error", mensaje: "No pudimos leer tu perfil." };
    if (!perfil) return { estado: "sin-perfil", email: data.user.email ?? null };
    return { estado: "con-sesion", email: data.user.email ?? null, perfil: perfil as Perfil };
  } catch {
    return { estado: "error", mensaje: "No pudimos conectar con el servidor de datos." };
  }
}
