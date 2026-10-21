import { requerirAccesoAsesor } from "@/lib/supabase/sesion";

export const dynamic = "force-dynamic";

/**
 * Guarda de acceso antes del límite de carga (loading.tsx): así la redirección es una
 * respuesta HTTP real y no se llega a renderizar nada de otro asesor.
 */
export default async function LayoutAsesor({ children, params }: LayoutProps<"/asesor/[codigo]">) {
  const { codigo } = await params;
  await requerirAccesoAsesor(decodeURIComponent(codigo).toUpperCase());
  return <>{children}</>;
}
