import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabasePublicEnv } from "./env";

/**
 * Cliente con service_role: SALTA RLS. Solo para código de servidor que ya validó
 * sesión, rol y datos (escrituras de metas, tareas y puntos). Nunca se importa en el cliente
 * («server-only» rompe el build si alguien lo intenta).
 */
export function crearClienteAdmin(): SupabaseClient | null {
  const env = supabasePublicEnv();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!env || !serviceKey) return null;
  return createClient(env.url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
