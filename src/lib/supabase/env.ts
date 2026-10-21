/**
 * Lee la configuración pública de Supabase. Devuelve null si falta, para que la app
 * muestre «Falta configurar Supabase» en lugar de romperse (p. ej. primer deploy sin variables).
 */
export function supabasePublicEnv(): { url: string; anonKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) return null;
  try {
    new URL(url);
  } catch {
    return null;
  }
  return { url, anonKey };
}

export const supabaseConfigurado = () => supabasePublicEnv() !== null;
