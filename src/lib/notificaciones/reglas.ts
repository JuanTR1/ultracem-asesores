/**
 * Notificaciones de Cemi (D-45). Funciones puras: sin BD, sin reloj implícito, sin IA.
 * - Tipos del asesor: 1 tarea lista, 3 racha en riesgo, 4 cerca de subir de nivel, 5 premio al
 *   alcance, 6 estado del canje (inmediato), 8 premio semanal (inmediato).
 * - Tipos del supervisor: 11 canjes por aprobar, 12 semana cerrada → asignar premios.
 * - Reglas: máximo 3 por usuario y día (los inmediatos cuentan, pero siempre pasan); push solo de
 *   7:00 a 19:00, lunes a sábado, hora de Bogotá; sin repetir la misma clave el mismo día;
 *   respetan «pausar todo» y los tipos silenciados.
 */

export const TIPOS_NOTIFICACION = ["tarea_lista", "racha_riesgo", "cerca_nivel", "premio_alcance", "canje_estado", "premio_semanal", "canjes_pendientes", "asignar_premios", "prueba"] as const;
export type TipoNotificacion = (typeof TIPOS_NOTIFICACION)[number];

export const TIPOS_ASESOR: TipoNotificacion[] = ["tarea_lista", "racha_riesgo", "cerca_nivel", "premio_alcance", "canje_estado", "premio_semanal"];
/** Sin «canjes por aprobar»: desde D-48 los canjes se confirman solos. */
export const TIPOS_SUPERVISOR: TipoNotificacion[] = ["asignar_premios"];
/** Los que responden a algo que acaba de pasar: tienen prioridad sobre el tope diario. */
export const INMEDIATOS: TipoNotificacion[] = ["canje_estado", "premio_semanal", "prueba"];
export const MAX_POR_DIA = 3;

export const NOMBRE_TIPO: Record<TipoNotificacion, string> = {
  tarea_lista: "Tu tarea del día está lista (7:30)",
  racha_riesgo: "Tu racha te espera (16:00, si aún no hay misiones)",
  cerca_nivel: "Estás cerca de subir de nivel",
  premio_alcance: "Ya te alcanza para un premio",
  canje_estado: "Novedades de tus canjes",
  premio_semanal: "Premio del ranking semanal",
  canjes_pendientes: "Canjes por aprobar",
  asignar_premios: "Semana cerrada: asignar premios (lunes 8:00)",
  prueba: "Aviso de prueba",
};

export const esTipo = (x: unknown): x is TipoNotificacion => typeof x === "string" && (TIPOS_NOTIFICACION as readonly string[]).includes(x);

// ---------- Horario (Bogotá, UTC−5 todo el año) ----------
const DESFASE_MS = 5 * 3600_000;
const bogota = (ahora: Date) => new Date(ahora.getTime() - DESFASE_MS);
/** «AAAA-MM-DD» del día de Bogotá. */
export const fechaBogota = (ahora: Date) => bogota(ahora).toISOString().slice(0, 10);
/** Lunes a sábado de 7:00 a 18:59 en Bogotá. */
export function enHorario(ahora: Date): boolean {
  const b = bogota(ahora);
  const dia = b.getUTCDay();
  const hora = b.getUTCHours();
  return dia >= 1 && dia <= 6 && hora >= 7 && hora < 19;
}

// ---------- Decisión ----------
export type Preferencias = { pausado: boolean; silenciados: string[] };
export type EnviadoHoy = { clave: string; tipo: string };
export type Decision = { guardar: boolean; push: boolean; motivo: string | null };

/**
 * ¿Se guarda en la campanita y se manda push? Lo inmediato siempre queda en la campanita (es
 * información del propio canje o premio) aunque esté silenciado el push o fuera de horario.
 */
export function decidir(p: { tipo: TipoNotificacion; clave: string; ahora: Date; enviadosHoy: readonly EnviadoHoy[]; prefs: Preferencias }): Decision {
  const inmediato = INMEDIATOS.includes(p.tipo);
  if (p.enviadosHoy.some((e) => e.clave === p.clave)) return { guardar: false, push: false, motivo: "duplicado" };
  const silenciado = p.prefs.pausado || p.prefs.silenciados.includes(p.tipo);
  if (p.tipo === "prueba") return { guardar: true, push: !p.prefs.pausado, motivo: p.prefs.pausado ? "pausado" : null };
  if (!inmediato) {
    if (silenciado) return { guardar: false, push: false, motivo: p.prefs.pausado ? "pausado" : "silenciado" };
    if (p.enviadosHoy.length >= MAX_POR_DIA) return { guardar: false, push: false, motivo: "tope" };
    if (!enHorario(p.ahora)) return { guardar: false, push: false, motivo: "fuera_de_horario" };
    return { guardar: true, push: true, motivo: null };
  }
  const push = !silenciado && enHorario(p.ahora);
  return { guardar: true, push, motivo: push ? null : silenciado ? "silenciado" : "fuera_de_horario" };
}

// ---------- Plantillas (tono Cemi: cercano, sin regaño, sin comparar) ----------
export type DatosMensaje = { puesto?: number; nombre?: string; puntos?: number; nivel?: string; premio?: string; estado?: "aprobado" | "rechazado" | "entregado"; cantidad?: number; misiones?: number };
type Plantilla = (d: DatosMensaje) => { titulo: string; cuerpo: string };
const n = (x: number | undefined) => new Intl.NumberFormat("es-CO").format(x ?? 0);
const hola = (d: DatosMensaje) => (d.nombre ? `${d.nombre.split(" ")[0]}, ` : "");

export const PLANTILLAS: Record<TipoNotificacion, Plantilla[]> = {
  tarea_lista: [
    (d) => ({ titulo: "¡Buenos días! Tu tarea está lista", cuerpo: `${hola(d)}Cemi ya preparó tus ${d.misiones ?? ""} misiones de hoy. ¡Vamos por la primera!`.replace("  ", " ") }),
    (d) => ({ titulo: "Tu ruta de hoy ya está armada", cuerpo: `${hola(d)}revisa a qué clientes ir hoy. Cada misión suma puntos.` }),
    () => ({ titulo: "Arrancamos el día", cuerpo: "Tu tarea del día te espera. Cemi ya tiene el casco puesto." }),
  ],
  racha_riesgo: [
    (d) => ({ titulo: "Tu racha te espera", cuerpo: `${hola(d)}todavía hay tiempo hoy: una misión mantiene tu racha encendida.` }),
    () => ({ titulo: "Un ladrillo más para tu muro", cuerpo: "Con una misión hoy sumas otro día a tu racha. ¡Tú puedes!" }),
    () => ({ titulo: "¿Una visita más?", cuerpo: "Cemi guardó tu racha. Una misión completada hoy la mantiene viva." }),
  ],
  cerca_nivel: [
    (d) => ({ titulo: `¡Casi en ${d.nivel ?? "el siguiente nivel"}!`, cuerpo: `Te faltan ${n(d.puntos)} puntos. Una o dos misiones y subes.` }),
    (d) => ({ titulo: "Estás a un paso de subir", cuerpo: `Solo ${n(d.puntos)} puntos para ${d.nivel ?? "tu próximo nivel"}. ¡Vamos!` }),
    (d) => ({ titulo: "Tu próximo nivel está cerca", cuerpo: `${hola(d)}con ${n(d.puntos)} puntos más llegas a ${d.nivel ?? "otro nivel"}.` }),
  ],
  premio_alcance: [
    (d) => ({ titulo: "Ya te alcanza para un premio", cuerpo: `Con tus puntos puedes canjear: ${d.premio ?? "un premio del catálogo"}.` }),
    (d) => ({ titulo: "Tu saldo tiene premio", cuerpo: `${d.premio ?? "Un premio"} ya está a tu alcance en el catálogo.` }),
    (d) => ({ titulo: "Mira el catálogo", cuerpo: `${hola(d)}ya puedes canjear ${d.premio ?? "un premio"}. ¡Te lo ganaste!` }),
  ],
  canje_estado: [
    (d) =>
      d.estado === "rechazado"
        ? { titulo: "Tu canje no salió esta vez", cuerpo: `${d.premio ?? "El premio"}: tus puntos volvieron a tu saldo.` }
        : d.estado === "entregado"
          ? { titulo: "¡Tu premio fue entregado!", cuerpo: `${d.premio ?? "Tu premio"} ya es tuyo. ¡Disfrútalo!` }
          : { titulo: "¡Canje confirmado!", cuerpo: `${d.premio ?? "Tu premio"}: el supervisor te avisará cuando lo entregue.` },
    (d) =>
      d.estado === "rechazado"
        ? { titulo: "Novedad de tu canje", cuerpo: `No se pudo con ${d.premio ?? "el premio"}; los puntos están de nuevo en tu saldo.` }
        : d.estado === "entregado"
          ? { titulo: "Premio entregado", cuerpo: `Cemi confirma: ${d.premio ?? "tu premio"} fue entregado.` }
          : { titulo: "Tu canje quedó listo", cuerpo: `${d.premio ?? "Tu canje"} está confirmado. Te avisamos cuando te lo entreguen.` },
    (d) =>
      d.estado === "rechazado"
        ? { titulo: "Tus puntos volvieron", cuerpo: `El canje de ${d.premio ?? "tu premio"} no se aprobó y el saldo ya está de vuelta.` }
        : d.estado === "entregado"
          ? { titulo: "¡Ya lo tienes!", cuerpo: `${d.premio ?? "Tu premio"}: entregado. Gracias por tu trabajo.` }
          : { titulo: "¡Buenas noticias!", cuerpo: `Confirmamos ${d.premio ?? "tu canje"}. ¡Bien ganado!` },
  ],
  premio_semanal: [
    (d) => ({ titulo: `¡Quedaste ${d.puesto ?? 1}.º en tu departamento!`, cuerpo: `Ganaste ${d.premio ?? "el premio de la semana"}. ¡Felicitaciones!` }),
    (d) => ({ titulo: "Premio de la semana para ti", cuerpo: `Quedaste ${d.puesto ?? 1}.º en tu departamento. Tu premio: ${d.premio ?? "ya está asignado"}.` }),
    (d) => ({ titulo: "¡Semana de premio!", cuerpo: `Quedaste ${d.puesto ?? 1}.º en tu departamento y ganaste ${d.premio ?? "tu premio"}.` }),
  ],
  canjes_pendientes: [
    (d) => ({ titulo: "Canjes por revisar", cuerpo: `Hay ${n(d.cantidad)} ${d.cantidad === 1 ? "canje" : "canjes"} esperando tu aprobación.` }),
    (d) => ({ titulo: "Tu equipo canjeó premios", cuerpo: `${n(d.cantidad)} ${d.cantidad === 1 ? "canje espera" : "canjes esperan"} tu visto bueno.` }),
    (d) => ({ titulo: "Bandeja de canjes", cuerpo: `Tienes ${n(d.cantidad)} por aprobar en Premios › Canjes.` }),
  ],
  asignar_premios: [
    () => ({ titulo: "Semana cerrada", cuerpo: "Ya puedes asignar los premios del ranking semanal." }),
    () => ({ titulo: "Premios de la semana", cuerpo: "La semana pasada ya cerró: asigna los premios del top 3 de cada departamento." }),
    () => ({ titulo: "Lunes de premios", cuerpo: "Revisa el ranking cerrado y asigna los premios de cada departamento." }),
  ],
  prueba: [
    () => ({ titulo: "¡Hola! Soy Cemi", cuerpo: "Este es un aviso de prueba. Así te avisaré cuando tengas novedades." }),
    () => ({ titulo: "Prueba de avisos", cuerpo: "Si ves esto, los avisos de Cemi funcionan en este dispositivo." }),
    () => ({ titulo: "Aviso de prueba", cuerpo: "Todo listo: Cemi ya puede avisarte." }),
  ],
};

/** Variación estable por usuario y día (sin IA): la misma persona no ve siempre la misma frase. */
export function semilla(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  return h >>> 0;
}
export function elegirMensaje(tipo: TipoNotificacion, datos: DatosMensaje, sem: number) {
  const lista = PLANTILLAS[tipo];
  return lista[sem % lista.length](datos);
}

/** Palabras que no van en un aviso de Cemi (regaño o comparación con compañeros). */
export const PALABRAS_PROHIBIDAS = ["deberías", "debes", "tarde", "mal ", "peor", "último", "atrasad", "compañer", "ranking de", "otros asesores", "regañ", "fallaste", "incumpl", "castig"];

// ---------- Qué aviso toca a cada asesor ----------
/** 4: a 100 puntos o menos del siguiente nivel. */
export const cercaDeNivel = (faltan: number | null) => faltan !== null && faltan > 0 && faltan <= 100;
