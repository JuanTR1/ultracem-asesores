"use server";

/**
 * Chat con Cemi (B21, D-50). La conversación vive en el navegador; aquí llega el historial reciente
 * (solo como contexto, nunca para autorizar) y el mensaje nuevo.
 * - El rol y el asesor salen de la sesión.
 * - La IA solo usa herramientas de lectura y «proponer_…»; las tarjetas llaman a las acciones de
 *   servidor de siempre al confirmar.
 * - Límite de 50 mensajes por usuario al día (0007_chat.sql). Sin la migración, no hay límite.
 * - Sin llave, con error de Gemini o al llegar al límite: modo atajos.
 */
import { atajosDe, esAtajoDe, responderAtajo } from "@/lib/chat/atajos";
import { conversarConGemini, type Contenido } from "@/lib/chat/gemini";
import { crearHerramientasAsesor } from "@/lib/chat/herramientas-asesor";
import { crearHerramientasSupervisor } from "@/lib/chat/herramientas-supervisor";
import { instruccionesSistema } from "@/lib/chat/prompt";
import { AVISO_SIN_IA, resumenDatos } from "@/lib/chat/respaldo";
import { LIMITE_DIARIO, MAX_LARGO_MENSAJE, type Grafico, type MotivoSinIA, type Propuesta, type RespuestaChat } from "@/lib/chat/tipos";
import { cifrasDe, limpiarHistorial, problemasRespuesta, textoPlano } from "@/lib/chat/validacion";
import { hoyBogota } from "@/lib/fecha";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { obtenerSesion, type Perfil } from "@/lib/supabase/sesion";

const SIN_SESION: RespuestaChat = { texto: "Tu sesión terminó. Vuelve a iniciar sesión para seguir conversando.", propuestas: [], graficos: [], error: true };

function herramientasDe(perfil: Perfil, propuestas: Propuesta[], graficos: Grafico[]) {
  if (perfil.rol === "admin") return crearHerramientasSupervisor(propuestas, graficos);
  if (!perfil.asesor_codigo) return null;
  return crearHerramientasAsesor(perfil.asesor_codigo, true, propuestas);
}

const sinIA = (perfil: Perfil, motivo: MotivoSinIA): RespuestaChat => ({
  texto: AVISO_SIN_IA[motivo],
  propuestas: [],
  graficos: [],
  sinIA: { motivo, atajos: atajosDe(perfil.rol) },
});

/** Cuenta el mensaje contra el límite diario. true = puede seguir. Sin la migración 0007, no limita. */
async function contarMensaje(usuarioId: string): Promise<boolean> {
  const db = crearClienteAdmin();
  if (!db) return true;
  const { data, error } = await db.rpc("chat_contar_mensaje", { p_usuario: usuarioId, p_fecha: hoyBogota(), p_limite: LIMITE_DIARIO });
  if (error) {
    const sinMigracion = error.code === "PGRST202" || error.code === "42883" || error.code === "42P01";
    console.warn(sinMigracion ? "[chat] falta la migración 0007_chat.sql: chat sin límite diario" : `[chat] no se pudo contar el mensaje: ${error.code}`);
    return true;
  }
  return Boolean((data as { ok?: boolean } | null)?.ok);
}

export async function conversar(historialCrudo: unknown, textoCrudo: unknown): Promise<RespuestaChat> {
  const s = await obtenerSesion();
  if (s.estado !== "con-sesion") return SIN_SESION;
  const perfil = s.perfil;
  const texto = typeof textoCrudo === "string" ? textoCrudo.trim() : "";
  if (!texto) return { texto: "Escríbeme tu pregunta.", propuestas: [], graficos: [], error: true };
  if (texto.length > MAX_LARGO_MENSAJE) return { texto: `Tu mensaje es muy largo; usa máximo ${MAX_LARGO_MENSAJE} caracteres.`, propuestas: [], graficos: [], error: true };

  const propuestas: Propuesta[] = [];
  const graficos: Grafico[] = [];
  const h = herramientasDe(perfil, propuestas, graficos);
  if (!h) return { texto: "Tu usuario no tiene un asesor asignado. Pídele al administrador que lo revise.", propuestas: [], graficos: [], error: true };

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey?.trim()) return sinIA(perfil, "sin_llave");
  if (!(await contarMensaje(perfil.id))) return sinIA(perfil, "limite");

  const historial = limpiarHistorial(historialCrudo);
  while (historial.length && historial[0].rol !== "usuario") historial.shift(); // Gemini empieza con el usuario
  const contenidos: Contenido[] = [...historial, { rol: "usuario" as const, texto }].map((m) => ({ role: m.rol === "usuario" ? "user" : "model", parts: [{ text: m.texto }] }));
  const textosConversacion = [...historial.map((m) => m.texto), texto];

  const r = await conversarConGemini({
    apiKey,
    modelo: process.env.GEMINI_MODEL,
    sistema: instruccionesSistema({ rol: perfil.rol, nombre: perfil.nombre, hoy: hoyBogota() }),
    contenidos,
    herramientas: h.declaraciones,
    ejecutar: h.ejecutar,
    validar: (t, llamadas) => problemasRespuesta(t, cifrasDe([llamadas.map((l) => l.resultado), textosConversacion]), perfil.rol),
  });
  if (!r) return sinIA(perfil, "error_ia");
  return {
    texto: r.texto ? textoPlano(r.texto) : resumenDatos(r.llamadas.map((l) => l.resultado)),
    propuestas,
    graficos,
  };
}

/** Atajos sin IA: no cuentan contra el límite diario. */
export async function usarAtajo(idCrudo: unknown): Promise<RespuestaChat> {
  const s = await obtenerSesion();
  if (s.estado !== "con-sesion") return SIN_SESION;
  const perfil = s.perfil;
  if (!esAtajoDe(perfil.rol, idCrudo)) return { texto: "Ese atajo no existe.", propuestas: [], graficos: [], error: true };
  const propuestas: Propuesta[] = [];
  const graficos: Grafico[] = [];
  const h = herramientasDe(perfil, propuestas, graficos);
  if (!h) return { texto: "Tu usuario no tiene un asesor asignado.", propuestas: [], graficos: [], error: true };
  try {
    return { texto: await responderAtajo(idCrudo, h.ejecutar), propuestas, graficos };
  } catch (e) {
    const mensaje = e instanceof Error && e.message.startsWith("usuario:") ? e.message.slice(8) : "No pude leer ese dato ahora. Intenta de nuevo en un momento.";
    if (!(e instanceof Error && e.message.startsWith("usuario:"))) console.error("usarAtajo", e);
    return { texto: mensaje, propuestas: [], graficos: [], error: true };
  }
}
