"use server";

import { revalidatePath } from "next/cache";
import { nivelDe, totalPuntos, type Nivel } from "@/lib/calculos/gamificacion";
import {
  DIAS_ENTRE_VISITAS_EXTRA,
  elegibilidadVisitaExtra,
  MAX_VISITAS_EXTRA_DIA,
  PUNTOS_VISITA_EXTRA,
  TEXTO_MOTIVO,
  type MotivoNoElegible,
} from "@/lib/calculos/visitas-extra";
import { cargarDatosAsesorCon } from "@/lib/datos/cargar";
import { hoyBogota } from "@/lib/fecha";
import { formatoNumero } from "@/lib/formato";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { obtenerSesion } from "@/lib/supabase/sesion";

export type EstadoVisitaExtra = {
  ok?: boolean;
  mensaje?: string;
  puntos?: number;
  /** Visitas extra hechas hoy después de esta (para «2 de 3»). */
  hechas?: number;
  nivelNuevo?: string | null;
  nivelOrden?: number | null;
  premio?: string | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CODIGO_A_MOTIVO: Record<string, MotivoNoElegible> = { en_tarea: "en_tarea", repetida: "repetida", reciente: "reciente", tope: "tope" };

/**
 * B29 (D-55): registrar una visita extra a un cliente desde «Mis clientes».
 * - Solo el propio asesor, solo sobre un cliente suyo, y solo si el cliente está en riesgo, en
 *   seguimiento o es potencial (lo calcula el servidor con las ventas; el navegador no lo declara).
 * - No vale si el cliente está en la tarea de hoy, si ya tuvo visita extra en los últimos 7 días,
 *   ni si el asesor ya hizo las 3 de hoy. La base repite estas comprobaciones en una sola
 *   transacción con bloqueo (registrar_visita_extra), así dos envíos a la vez no pasan el tope.
 * - Puntos fijos (5, menos que una misión) decididos por el servidor; el formulario solo trae «cliente».
 */
export async function registrarVisitaExtra(_prev: EstadoVisitaExtra, formData: FormData): Promise<EstadoVisitaExtra> {
  const clienteId = formData.get("cliente");
  const extras = [...formData.keys()].filter((k) => k !== "cliente" && !k.startsWith("$"));

  const sesion = await obtenerSesion();
  if (sesion.estado !== "con-sesion") return { ok: false, mensaje: "Tu sesión terminó. Inicia sesión de nuevo." };
  const asesorId = sesion.perfil.asesor_id;
  if (sesion.perfil.rol !== "asesor" || !asesorId) return { ok: false, mensaje: "Solo el asesor puede registrar sus visitas extra." };
  if (typeof clienteId !== "string" || !UUID.test(clienteId)) return { ok: false, mensaje: "Cliente no válido." };
  if (extras.length) return { ok: false, mensaje: "Los puntos de la visita los calcula el sistema; no se aceptan otros datos." };

  const db = crearClienteAdmin();
  if (!db) return { ok: false, mensaje: "El servidor no tiene configurada la llave para guardar." };
  const hoy = hoyBogota();
  try {
    if (!sesion.perfil.asesor_codigo) return { ok: false, mensaje: "No encontramos tu perfil de asesor." };
    // Estado del cliente (rojo / amarillo / potencial) con las ventas reales, en el servidor.
    const carga = await cargarDatosAsesorCon(db, sesion.perfil.asesor_codigo);
    if (carga.estado !== "ok") return { ok: false, mensaje: "No pudimos leer tus clientes. Intenta de nuevo." };
    const d = carga.datos;
    if (!d.visitasExtraDisponibles) return { ok: false, mensaje: "Las visitas extra aún no están habilitadas en la base de datos." };
    const cliente = d.clientes.find((c) => c.id === clienteId);
    if (!cliente || cliente.asesor_id !== asesorId) return { ok: false, mensaje: "Este cliente no es tuyo." };
    const enTareaHoy = new Set((d.tareaHoy?.items ?? []).map((i) => i.cliente_id));
    const elegible = elegibilidadVisitaExtra(cliente, { enTareaHoy, visitas: d.visitasExtra, hoy });
    if (!elegible.ok) return { ok: false, mensaje: TEXTO_MOTIVO[elegible.motivo] };

    const [antes, niveles, rpc] = await Promise.all([
      db.from("puntos_eventos").select("puntos").eq("asesor_id", asesorId),
      db.from("niveles").select("orden, nombre, puntos_min, premio_simbolico").order("orden"),
      db.rpc("registrar_visita_extra", {
        p_asesor: asesorId,
        p_cliente: clienteId,
        p_fecha: hoy,
        p_estado: elegible.estado,
        p_limite: MAX_VISITAS_EXTRA_DIA,
        p_puntos: PUNTOS_VISITA_EXTRA,
        p_dias_entre: DIAS_ENTRE_VISITAS_EXTRA,
      }),
    ]);
    if (rpc.error) throw new Error(`registrar_visita_extra: ${rpc.error.message}`);
    const r = rpc.data as { ok: boolean; codigo: string; hechas?: number; limite?: number; puntos?: number };
    if (!r.ok) {
      const motivo = CODIGO_A_MOTIVO[r.codigo];
      return { ok: false, mensaje: motivo ? TEXTO_MOTIVO[motivo] : "Este cliente no es tuyo." };
    }

    const ganados = r.puntos ?? PUNTOS_VISITA_EXTRA;
    const totalAntes = totalPuntos((antes.data ?? []) as { puntos: number }[]);
    const lista = (niveles.data ?? []) as Nivel[];
    const nAntes = nivelDe(totalAntes, lista);
    const nDespues = nivelDe(totalAntes + ganados, lista);
    const subio = nAntes && nDespues && nDespues.indice > nAntes.indice ? nDespues.actual : null;
    revalidatePath("/asesor", "layout");
    const hechas = r.hechas ?? 1;
    return {
      ok: true,
      puntos: ganados,
      hechas,
      nivelNuevo: subio?.nombre ?? null,
      nivelOrden: subio?.orden ?? null,
      premio: subio?.premio_simbolico ?? null,
      mensaje: subio
        ? `+${formatoNumero(ganados)} pts · visita extra. ¡Subiste a ${subio.nombre}! Ganaste: ${subio.premio_simbolico}.`
        : `+${formatoNumero(ganados)} pts · visita extra ${hechas} de ${MAX_VISITAS_EXTRA_DIA} de hoy.`,
    };
  } catch (e) {
    console.error("registrarVisitaExtra", e);
    return { ok: false, mensaje: "No pudimos guardar. Revisa tu conexión e intenta de nuevo." };
  }
}
