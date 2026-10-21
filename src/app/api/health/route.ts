import { NextResponse } from "next/server";
import { PRODUCTO } from "@/lib/config";
import { supabaseConfigurado } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

/** Estado del servicio. Solo dice SI hay configuración; nunca expone valores. */
export function GET() {
  return NextResponse.json(
    {
      ok: true,
      version: PRODUCTO.version,
      supabaseConfigurado: supabaseConfigurado(),
      servicioConfigurado: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()),
      iaConfigurada: Boolean(process.env.GEMINI_API_KEY?.trim()),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
