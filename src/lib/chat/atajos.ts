/**
 * Modo atajos del chat (D-50): respuestas sin IA, con plantilla, para cuando no hay llave, Gemini
 * falla o se llegó al límite diario. Usan las MISMAS herramientas que la IA (inyectadas), así que las
 * cifras y las tarjetas de acción son las mismas.
 */
import type { Atajo, TipoAtajo } from "./tipos";

export const ATAJOS_ASESOR: Atajo[] = [
  { id: "como_voy", texto: "¿Cómo voy?" },
  { id: "mi_nivel", texto: "Mi nivel y puntos" },
  { id: "mi_tarea", texto: "Mi tarea de hoy" },
  { id: "que_canjear", texto: "¿Qué puedo canjear?" },
];
export const ATAJOS_SUPERVISOR: Atajo[] = [
  { id: "resumen_equipo", texto: "Resumen del equipo" },
  { id: "mas_atrasados", texto: "¿Quién va más atrasado?" },
  { id: "ventas_mes", texto: "Ventas por mes" },
  { id: "canjes_entregar", texto: "Canjes por entregar" },
];

export const atajosDe = (rol: "asesor" | "admin") => (rol === "admin" ? ATAJOS_SUPERVISOR : ATAJOS_ASESOR);
export const esAtajoDe = (rol: "asesor" | "admin", id: unknown): id is TipoAtajo => atajosDe(rol).some((a) => a.id === id);

type Ejecutar = (nombre: string, args: Record<string, unknown>) => Promise<unknown>;
// Los resultados de las herramientas son objetos con cifras ya formateadas; aquí se leen sin tipos estrictos.
type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const lista = (filas: string[]) => filas.map((f) => `• ${f}`).join("\n");

export async function responderAtajo(id: TipoAtajo, ejecutar: Ejecutar): Promise<string> {
  const leer = async (nombre: string, args: Record<string, unknown> = {}) => {
    const r = (await ejecutar(nombre, args)) as Obj;
    if (r && typeof r === "object" && "error" in r) throw new Error(`usuario:${r.error}`);
    return r;
  };
  switch (id) {
    case "como_voy": {
      const a = await leer("mi_avance");
      return `Llevas ${a.ventas} de tu meta de ${a.meta} (${a.avance}) en ${a.periodo}. Te faltan ${a.faltan}.\nClientes activos: ${a.clientes.activos} de ${a.clientes.objetivo}. Por recuperar: ${a.clientes.por_recuperar}.`;
    }
    case "mi_nivel": {
      const n = await leer("mis_puntos_y_nivel");
      const siguiente = n.faltan_para_siguiente ? ` Te faltan ${n.faltan_para_siguiente} puntos para ${n.siguiente_nivel}.` : "";
      return `Eres ${n.nivel} con ${n.puntos_acumulados} puntos acumulados y ${n.saldo_para_canjear} para canjear.${siguiente}\nRacha: ${n.racha_dias} días. Hoy llevas ${n.misiones_hoy.hechas} de ${n.misiones_hoy.total} misiones.`;
    }
    case "mi_tarea": {
      const t = await leer("mi_tarea_de_hoy");
      if (!t.misiones) return t.nota ?? "Aún no hay tarea de hoy.";
      const pendientes = (t.misiones as Obj[]).filter((m) => m.estado === "pendiente");
      for (const m of pendientes) await ejecutar("proponer_completar_mision", { item_id: m.item_id });
      return `Tu tarea de hoy:\n${lista((t.misiones as Obj[]).map((m) => `${m.cliente} · ${m.mision} · ${m.estado} (${m.puntos})`))}${pendientes.length ? "\nToca «Confirmar» en la misión que ya completaste." : "\n¡Completaste todas!"}`;
    }
    case "que_canjear": {
      const p = await leer("premios", { solo_disponibles: true });
      const disponibles = (p.premios as Obj[]).slice(0, 3);
      for (const x of disponibles) await ejecutar("proponer_canje", { premio: x.premio_id });
      if (!disponibles.length) return `Tienes ${p.saldo_para_canjear} puntos para canjear. Por ahora no hay premios que puedas canjear; sigue sumando con tus misiones.`;
      return `Tienes ${p.saldo_para_canjear} puntos para canjear. Algunos premios que ya puedes canjear:\n${lista(disponibles.map((x) => `${x.nombre} · ${x.puntos} pts`))}`;
    }
    case "resumen_equipo": {
      const r = await leer("resumen_equipo");
      return `Participación ${r.participacion_actual} frente a la meta de ${r.participacion_meta} (${r.periodo}). Ventas: ${r.ventas}; faltan ${r.oportunidad_para_la_meta} para la meta.\nAsesores: ${r.asesores.cumplen} cumplen, ${r.asesores.en_riesgo} en riesgo y ${r.asesores.criticos} críticos.\nMisiones de hoy: ${r.misiones_hoy.hechas} hechas de ${r.misiones_hoy.sugerencias}.`;
    }
    case "mas_atrasados": {
      const r = await leer("avance_asesores", { orden: "mas_atrasados", limite: 5 });
      return `Los 5 asesores con menos avance:\n${lista((r.asesores as Obj[]).map((a) => `${a.nombre} (${a.codigo}, ${a.departamento}) · ${a.avance} · faltan ${a.faltan}`))}`;
    }
    case "ventas_mes": {
      const r = await leer("ventas", { agrupar: "mes" });
      return `Ventas por mes (${r.periodo}): ${r.total} en total.`;
    }
    case "canjes_entregar": {
      const r = await leer("canjes_por_entregar");
      const canjes = (r.canjes as Obj[]).slice(0, 5);
      for (const c of canjes) await ejecutar("proponer_entregar_canje", { canje_id: c.canje_id });
      if (!canjes.length) return "No hay canjes por entregar.";
      return `Hay ${r.total} canjes por entregar${r.total > canjes.length ? `; estos son los ${canjes.length} más recientes` : ""}:\n${lista(canjes.map((c) => `${c.premio} · ${c.asesor} · ${c.fecha}`))}`;
    }
  }
}
