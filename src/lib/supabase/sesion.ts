import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import { crearClienteServidor } from "./server";

export type Rol = "admin" | "asesor";
export type Perfil = {
  id: string;
  nombre: string;
  rol: Rol;
  asesor_id: string | null;
  /** Código del asesor (p. ej. «A02»); null para el admin. */
  asesor_codigo: string | null;
};

export type EstadoSesion =
  | { estado: "sin-configurar" }
  | { estado: "sin-sesion" }
  | { estado: "sin-perfil"; email: string | null }
  | { estado: "error"; mensaje: string }
  | { estado: "con-sesion"; email: string | null; perfil: Perfil };

type FilaPerfil = {
  id: string;
  nombre: string;
  rol: Rol;
  asesor_id: string | null;
  asesores: { codigo: string } | { codigo: string }[] | null;
};

/**
 * Usuario actual y su perfil (rol). Nunca lanza: devuelve un estado que la vista sabe mostrar.
 * Con `cache` se consulta una sola vez por petición aunque la llamen layout y página.
 */
export const obtenerSesion = cache(async (): Promise<EstadoSesion> => {
  const supabase = await crearClienteServidor();
  if (!supabase) return { estado: "sin-configurar" };
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return { estado: "sin-sesion" };
    const { data: fila, error: errPerfil } = await supabase
      .from("perfiles")
      .select("id, nombre, rol, asesor_id, asesores(codigo)")
      .eq("id", data.user.id)
      .maybeSingle<FilaPerfil>();
    if (errPerfil) return { estado: "error", mensaje: "No pudimos leer tu perfil." };
    if (!fila) return { estado: "sin-perfil", email: data.user.email ?? null };
    const asesor = Array.isArray(fila.asesores) ? fila.asesores[0] : fila.asesores;
    return {
      estado: "con-sesion",
      email: data.user.email ?? null,
      perfil: { id: fila.id, nombre: fila.nombre, rol: fila.rol, asesor_id: fila.asesor_id, asesor_codigo: asesor?.codigo ?? null },
    };
  } catch {
    return { estado: "error", mensaje: "No pudimos conectar con el servidor de datos." };
  }
});

/** Ruta de inicio de cada rol. */
export function rutaInicio(perfil: Perfil): string {
  if (perfil.rol === "admin") return "/supervisor";
  return perfil.asesor_codigo ? `/asesor/${perfil.asesor_codigo}` : "/";
}

/** Exige sesión con perfil; si no hay, manda a /login (o al inicio, que explica el problema). */
export async function requerirPerfil(): Promise<Perfil> {
  const s = await obtenerSesion();
  if (s.estado === "con-sesion") return s.perfil;
  if (s.estado === "sin-sesion") redirect("/login");
  redirect("/"); // sin configurar, sin perfil o error: el inicio muestra el estado correspondiente
}

/** Solo el supervisor (rol admin). Un asesor que llegue aquí vuelve a su propia vista. */
export async function requerirAdmin(): Promise<Perfil> {
  const perfil = await requerirPerfil();
  if (perfil.rol !== "admin") redirect(rutaInicio(perfil));
  return perfil;
}

/**
 * Acceso a la vista de un asesor: el admin puede abrir cualquiera; el asesor solo la suya
 * (si pide otra, se le lleva a la propia). RLS refuerza esto en la base de datos.
 */
export async function requerirAccesoAsesor(codigo: string): Promise<{ perfil: Perfil; comoSupervisor: boolean }> {
  const perfil = await requerirPerfil();
  if (perfil.rol === "admin") return { perfil, comoSupervisor: true };
  if (perfil.asesor_codigo !== codigo) redirect(rutaInicio(perfil));
  return { perfil, comoSupervisor: false };
}
