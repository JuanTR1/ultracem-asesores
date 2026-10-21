import { NextResponse, type NextRequest } from "next/server";
import { cargarDatosAsesorCon } from "@/lib/datos/cargar";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { obtenerTareaDelDia } from "@/lib/tarea/servicio";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Cron diario de Vercel (vercel.json): pregenera la tarea del día de cada asesor (D-05).
 * Protegido con CRON_SECRET (Vercel lo envía como «Authorization: Bearer …»). Sin secreto, no corre.
 */
export async function GET(req: NextRequest) {
  const secreto = process.env.CRON_SECRET?.trim();
  if (!secreto || req.headers.get("authorization") !== `Bearer ${secreto}`) {
    return NextResponse.json({ ok: false, error: "no autorizado" }, { status: 401 });
  }
  const db = crearClienteAdmin();
  if (!db) return NextResponse.json({ ok: false, error: "sin configurar" }, { status: 503 });

  const { data: asesores, error } = await db.from("asesores").select("codigo").order("codigo");
  if (error) return NextResponse.json({ ok: false, error: "no se pudo leer asesores" }, { status: 500 });

  const resultado = { creadasOExistentes: 0, sinSugerencias: 0, errores: 0, ia: 0, reglas: 0 };
  for (const { codigo } of asesores ?? []) {
    const carga = await cargarDatosAsesorCon(db, codigo, { nacional: false });
    if (carga.estado !== "ok") {
      resultado.errores++;
      continue;
    }
    const r = await obtenerTareaDelDia(carga.datos);
    if (r.estado === "error") resultado.errores++;
    else {
      if (r.estado === "ok") resultado.creadasOExistentes++;
      else resultado.sinSugerencias++;
      if (r.tarea?.origen === "ia") resultado.ia++;
      else resultado.reglas++;
    }
  }
  return NextResponse.json({ ok: resultado.errores === 0, ...resultado }, { headers: { "Cache-Control": "no-store" } });
}
