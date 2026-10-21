"use server";

import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import { validarLogin, type ErroresLogin } from "@/lib/validacion/login";

export type EstadoLogin = { errores?: ErroresLogin; mensaje?: string; email?: string };

export async function iniciarSesion(_prev: EstadoLogin, formData: FormData): Promise<EstadoLogin> {
  // Validación en el servidor (además de la del navegador).
  const v = validarLogin(formData.get("email"), formData.get("password"));
  if (!v.ok) return { errores: v.errores, email: v.email };

  const supabase = await crearClienteServidor();
  if (!supabase) {
    return { mensaje: "El inicio de sesión aún no está disponible: falta configurar Supabase.", email: v.email };
  }

  try {
    const { error } = await supabase.auth.signInWithPassword({ email: v.email, password: v.password });
    if (error) {
      const credenciales = error.status === 400 || /invalid login credentials/i.test(error.message);
      return {
        mensaje: credenciales
          ? "Correo o contraseña incorrectos. Revisa los datos e intenta de nuevo."
          : "No pudimos iniciar tu sesión en este momento. Intenta de nuevo en unos segundos.",
        email: v.email,
      };
    }
  } catch {
    return { mensaje: "No pudimos conectar. Revisa tu conexión e intenta de nuevo.", email: v.email };
  }
  redirect("/");
}
