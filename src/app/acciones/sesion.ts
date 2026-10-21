"use server";

import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";

export async function cerrarSesion() {
  const supabase = await crearClienteServidor();
  // Solo este dispositivo: en la demo varias personas pueden usar la misma cuenta.
  if (supabase) await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
