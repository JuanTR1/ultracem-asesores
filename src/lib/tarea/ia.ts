/**
 * Tarea del día con Gemini (D-04, D-24). Solo se llama desde el servidor y solo si hay GEMINI_API_KEY.
 * La IA elige entre candidatos que ya salieron de la BD y redacta la razón; su respuesta se valida
 * contra un esquema y contra los datos, ítem por ítem. Si ningún modelo da una respuesta con al menos
 * un ítem válido (sin llave, errores, > 15 s en total), quien llama usa el motor de reglas
 * («Sugerencia automática»). Cada fallo se registra con console.warn (sin la llave ni datos personales).
 */
import { formatoNumero } from "@/lib/formato";
import { mensajesPorDefecto, promedioCuandoCompra, TIPOS_ACCION, type ClienteContexto, type ItemSugerido, type TareaGenerada, type TipoAccion } from "./reglas";

/**
 * Modelos por defecto, en orden (disponibles para la llave del proyecto en oct. 2026; gemini-2.5-flash
 * ya responde 404 a cuentas nuevas). GEMINI_MODEL, si está definido, va primero.
 */
export const MODELOS_POR_DEFECTO = ["gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-3.8-flash"] as const;
/** Primer modelo de la lista (compatibilidad). */
export const MODELO_POR_DEFECTO = MODELOS_POR_DEFECTO[0];
/** Límite total para todos los intentos (la vista muestra «Preparando tu tarea…» mientras tanto). */
export const LIMITE_MS = 15_000;
/** Límite por modelo: si uno se cuelga, queda tiempo para probar el siguiente. */
export const LIMITE_INTENTO_MS = 7_000;
/** Estados HTTP con los que se prueba el siguiente modelo (no existe, sin cuota, saturado o caído). */
const REINTENTABLES = new Set([404, 429, 500, 502, 503, 504]);

export function listaDeModelos(preferido?: string): string[] {
  const p = preferido?.trim();
  return [...new Set([...(p ? [p] : []), ...MODELOS_POR_DEFECTO])];
}

/** Registro de diagnóstico para los logs del servidor (Vercel). Nunca incluye la llave ni nombres. */
function avisar(motivo: string, detalle: Record<string, string | number> = {}) {
  const extra = Object.entries(detalle).map(([k, v]) => `${k}=${v}`).join(" ");
  console.warn(`[tarea-ia] ${motivo}${extra ? ` ${extra}` : ""}`);
}

export type Candidato = ClienteContexto & { tipoSugerido: TipoAccion };

/** Datos que se envían a la IA: solo los del asesor, sin teléfonos ni direcciones. */
export function contextoParaIA(candidatos: readonly Candidato[]) {
  return candidatos.map((c) => ({
    cliente_id: c.id,
    nombre: c.nombre,
    municipio: c.municipio,
    municipio_con_compra_de_ultracem: c.municipioConCompra,
    tipo_sugerido: c.tipoSugerido,
    estado: c.estado,
    color: c.color,
    toneladas_ultimo_mes: Math.round(c.ultimoMesT),
    promedio_3_meses_anteriores_t: Math.round(c.base3MesesT),
    promedio_cuando_compra_t: Math.round(promedioCuandoCompra(c.historial)),
    tamano_estimado_t: c.tamanoEstimadoT === null ? "sin dato" : Math.round(c.tamanoEstimadoT),
  }));
}

export function construirPrompt(candidatos: readonly Candidato[], max = 5): string {
  return [
    "Eres el copiloto comercial de un asesor de Ultracem (cemento, canal distribución, Colombia).",
    `Elige hasta ${max} clientes para la visita de hoy entre los candidatos (JSON abajo), con esta prioridad: recuperar clientes, abrir clientes nuevos o potenciales, llegar a municipios sin compra y subir el pedido.`,
    "Para cada uno escribe UNA frase en español de Colombia, cercana y sin regaño, que explique por qué visitarlo.",
    "Escribe con naturalidad, como un compañero: no uses los nombres de los campos (di «compraba unas 80 t al mes», no «promedio cuando compra de 80 t»).",
    "Reglas estrictas:",
    "- Usa SOLO los datos de los candidatos. No inventes cifras, fechas ni hechos.",
    "- Cita cifras solo si ayudan, y solo las del propio candidato (toneladas_ultimo_mes, promedio_3_meses_anteriores_t, promedio_cuando_compra_t o tamano_estimado_t). No cites conteos, porcentajes, días ni fechas.",
    '- Si un dato es "sin dato" (por ejemplo el tamaño), dilo así ("no tenemos dato de su tamaño") y no pongas una cifra.',
    "- Cifras en toneladas con «t» y miles con punto (ej. 1.250 t).",
    "- No compares al asesor con otros asesores ni menciones rankings.",
    "- cliente_id debe ser exactamente uno de los candidatos; no repitas clientes.",
    "- tipo_accion: recuperar | nuevo | municipio_sin_compra | subir_pedido.",
    "Además escribe mensaje_animo (máx. 2 líneas, celebra y propone empezar) y mensaje_recordatorio (invitación amable, sin urgencia ni regaño).",
    "Candidatos:",
    JSON.stringify(contextoParaIA(candidatos)),
  ].join("\n");
}

export const ESQUEMA_RESPUESTA = {
  type: "OBJECT",
  properties: {
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          cliente_id: { type: "STRING" },
          tipo_accion: { type: "STRING", enum: [...TIPOS_ACCION] },
          razon: { type: "STRING" },
        },
        required: ["cliente_id", "tipo_accion", "razon"],
      },
    },
    mensaje_animo: { type: "STRING" },
    mensaje_recordatorio: { type: "STRING" },
  },
  required: ["items", "mensaje_animo", "mensaje_recordatorio"],
} as const;

/** Frases que no se le dicen al asesor (también las usa el chat con Cemi, D-50). */
export const PROHIBIDAS = /ranking|puesto|compañer|no cumpliste|atrasad|bajo rendimiento|fallaste|urgente|último aviso/i;

/** Todas las cifras que aparecen en un texto (1.250, 80, 12,5…), normalizadas. Ninguna se ignora (N3). */
export function numerosEn(texto: string): number[] {
  return [...texto.matchAll(/\d[\d.]*(?:,\d+)?/g)]
    .map((m) => {
      const t = m[0].replace(/\.$/, ""); // punto final de la frase
      // «1.250» / «98.765» → miles es-CO; si no, el punto es decimal («12.5»).
      const sinMiles = /^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(t) ? t.split(".").join("") : t;
      return Number(sinMiles.replace(",", "."));
    })
    .filter((n) => Number.isFinite(n));
}

/**
 * Tipos de acción que tienen sentido para un cliente según sus datos (N3):
 * por recuperar → recuperar; potencial → nuevo (municipio con compra) o municipio_sin_compra;
 * atendido que compra → subir_pedido.
 */
export function tiposPermitidos(c: ClienteContexto): TipoAccion[] {
  if (c.tipo === "potencial") return c.municipioConCompra ? ["nuevo"] : ["municipio_sin_compra", "nuevo"];
  if (c.estado === "por_recuperar") return ["recuperar"];
  return ["subir_pedido"];
}

/** Cifras que la razón puede citar de un cliente (redondeadas como se muestran). */
function cifrasPermitidas(c: ClienteContexto): Set<number> {
  const s = new Set<number>();
  const agregar = (x: number | null) => {
    if (x === null || !Number.isFinite(x)) return;
    s.add(Math.round(x));
    s.add(Number(formatoNumero(x).replace(/\./g, "")));
  };
  agregar(c.ultimoMesT);
  agregar(c.base3MesesT);
  agregar(promedioCuandoCompra(c.historial));
  agregar(c.tamanoEstimadoT);
  c.historial.forEach(agregar);
  return s;
}

/**
 * Cifras de contexto que el propio prompt entrega y no son datos inventados (D-24): el «3» de
 * «los 3 meses anteriores» (ventana de `promedio_3_meses_anteriores_t` y del color), solo cuando va
 * seguido de «mes»/«meses» (también «3 últimos meses»).
 */
function quitarCifrasDeContexto(texto: string): string {
  return texto.replace(/(^|[^\d.,])3\s+(?:últimos\s+)?mes(?:es)?\b/gi, "$1meses");
}

/** Cifras de un texto que no están en el conjunto permitido (ya sin las cifras de contexto). */
function cifrasNoPermitidas(texto: string, permitidas: Set<number>): number[] {
  return numerosEn(quitarCifrasDeContexto(texto)).filter((n) => !permitidas.has(n));
}

export type Rechazo = { indice: number; regla: string };

/**
 * Valida la respuesta de la IA contra el esquema y contra los datos (RNF-6), ítem por ítem (D-24):
 * se DESCARTAN los ítems inválidos (id inexistente, de otro asesor o repetido; tipo no válido o que no
 * corresponde al cliente; razón vacía, larga o con frases prohibidas; cifras que no están en los datos
 * del cliente; cifra de tamaño para un cliente sin ese dato) y se usan los válidos (máx. `max`).
 * Si no queda ninguno, devuelve null (motor de reglas). Si los mensajes de ánimo o recordatorio no son
 * válidos, se usan los de plantilla. `alRechazar` recibe el motivo de cada descarte (para los logs).
 */
export function validarRespuestaIA(
  json: unknown,
  candidatos: readonly Candidato[],
  max = 5,
  alRechazar: (r: Rechazo) => void = () => {},
): TareaGenerada | null {
  if (!json || typeof json !== "object") return null;
  const r = json as { items?: unknown; mensaje_animo?: unknown; mensaje_recordatorio?: unknown };
  if (!Array.isArray(r.items) || r.items.length < 1) return null;
  const porId = new Map(candidatos.map((c) => [c.id, c]));
  const vistos = new Set<string>();
  const items: ItemSugerido[] = [];
  r.items.forEach((it: unknown, indice: number) => {
    const rechazar = (regla: string) => alRechazar({ indice, regla });
    if (items.length >= max) return rechazar("sobra (más del máximo)");
    if (!it || typeof it !== "object") return rechazar("no es un objeto");
    const { cliente_id, tipo_accion, razon } = it as Record<string, unknown>;
    if (typeof cliente_id !== "string" || !porId.has(cliente_id)) return rechazar("cliente_id no está entre los candidatos");
    if (vistos.has(cliente_id)) return rechazar("cliente repetido");
    if (typeof tipo_accion !== "string" || !(TIPOS_ACCION as readonly string[]).includes(tipo_accion)) return rechazar("tipo_accion no válido");
    if (typeof razon !== "string") return rechazar("razón no es texto");
    const texto = razon.trim();
    if (texto.length < 10 || texto.length > 300) return rechazar("razón vacía o de más de 300 caracteres");
    if (PROHIBIDAS.test(texto)) return rechazar("frase prohibida (ranking o regaño)");
    const c = porId.get(cliente_id)!;
    // La acción debe corresponder a los datos del cliente (p. ej. no «recuperar» a quien nunca compró).
    if (!tiposPermitidos(c).includes(tipo_accion as TipoAccion)) return rechazar(`tipo_accion ${tipo_accion} no corresponde al cliente`);
    // Sin tamaño: la razón no puede poner una cifra en toneladas para él.
    if (c.tamanoEstimadoT === null && c.tipo === "potencial" && /\d\s*t\b/.test(quitarCifrasDeContexto(texto)))
      return rechazar("cifra de tamaño para un cliente sin ese dato");
    const malas = cifrasNoPermitidas(texto, cifrasPermitidas(c));
    if (malas.length) return rechazar(`cifras que no están en los datos: ${malas.join(", ")}`);
    vistos.add(cliente_id);
    items.push({ cliente_id, tipo_accion: tipo_accion as TipoAccion, razon: texto });
  });
  if (items.length === 0) return null;

  // Mensajes: pueden citar el número de sugerencias (o el máximo pedido) y cifras de los clientes elegidos.
  const enMensajes = new Set<number>([items.length, max]);
  for (const it of items) cifrasPermitidas(porId.get(it.cliente_id)!).forEach((n) => enMensajes.add(n));
  const mensajeValido = (m: unknown): m is string =>
    typeof m === "string" && m.trim().length > 0 && m.trim().length <= 220 && !PROHIBIDAS.test(m) && cifrasNoPermitidas(m, enMensajes).length === 0;
  const plantilla = mensajesPorDefecto(items, candidatos);
  const animoOk = mensajeValido(r.mensaje_animo);
  const recordatorioOk = mensajeValido(r.mensaje_recordatorio);
  if (!animoOk) alRechazar({ indice: -1, regla: "mensaje_animo no válido: se usa la plantilla" });
  if (!recordatorioOk) alRechazar({ indice: -1, regla: "mensaje_recordatorio no válido: se usa la plantilla" });
  return {
    items,
    mensajeAnimo: animoOk ? (r.mensaje_animo as string).trim() : plantilla.mensajeAnimo,
    mensajeRecordatorio: recordatorioOk ? (r.mensaje_recordatorio as string).trim() : plantilla.mensajeRecordatorio,
  };
}

/**
 * Pide la tarea a Gemini probando los modelos en orden (D-24): si uno responde 404, 429 o 5xx, su JSON
 * no se puede leer o su respuesta no deja ningún ítem válido, se prueba el siguiente mientras quede
 * tiempo (límite total). Devuelve la tarea y el modelo que respondió, o null (entonces se usan las reglas).
 * `fetchImpl` permite probarla sin red.
 */
export async function sugerirConIA(
  candidatos: readonly Candidato[],
  opciones: { apiKey?: string; modelo?: string; modelos?: string[]; fetchImpl?: typeof fetch; limiteMs?: number; limiteIntentoMs?: number; max?: number } = {},
): Promise<(TareaGenerada & { modelo: string }) | null> {
  const apiKey = opciones.apiKey?.trim();
  if (!apiKey) return null;
  if (candidatos.length === 0) {
    avisar("sin candidatos: se usan las reglas");
    return null;
  }
  const modelos = opciones.modelos ?? listaDeModelos(opciones.modelo);
  const max = opciones.max ?? 5;
  const fin = Date.now() + (opciones.limiteMs ?? LIMITE_MS);
  const prompt = construirPrompt(candidatos, max);

  for (const modelo of modelos) {
    const restante = fin - Date.now();
    if (restante <= 0) {
      avisar("tiempo agotado antes de probar", { modelo });
      break;
    }
    const ctrl = new AbortController();
    const reloj = setTimeout(() => ctrl.abort(), Math.min(restante, opciones.limiteIntentoMs ?? LIMITE_INTENTO_MS));
    try {
      const res = await (opciones.fetchImpl ?? fetch)(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`,
        {
          method: "POST",
          signal: ctrl.signal,
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json", responseSchema: ESQUEMA_RESPUESTA, temperature: 0.4 },
          }),
        },
      );
      if (!res.ok) {
        avisar("respuesta HTTP no exitosa", { modelo, status: res.status });
        if (REINTENTABLES.has(res.status)) continue;
        break; // 400/401/403: llave o petición inválida; otro modelo no lo arregla
      }
      const cuerpo = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const texto = cuerpo.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
      let json: unknown;
      try {
        json = JSON.parse(texto);
      } catch {
        avisar("JSON inválido en la respuesta", { modelo });
        continue;
      }
      const valida = validarRespuestaIA(json, candidatos, max, (r) => avisar("ítem descartado", { modelo, item: r.indice, regla: r.regla }));
      if (valida) return { ...valida, modelo };
      avisar("respuesta sin ítems válidos", { modelo });
    } catch (e) {
      const abortado = ctrl.signal.aborted || (e instanceof Error && e.name === "AbortError");
      avisar(abortado ? "tiempo agotado" : "error de red", { modelo });
      // Si este modelo se colgó pero queda tiempo total, se prueba el siguiente.
    } finally {
      clearTimeout(reloj);
    }
  }
  avisar("ningún modelo dio una tarea válida: se usan las reglas");
  return null;
}

/** Candidatos para la IA: los primeros de cada tipo (máx. `porTipo`), sin repetir clientes. */
export function elegirCandidatos(porTipo: Record<TipoAccion, ClienteContexto[]>, maxPorTipo = 6): Candidato[] {
  const vistos = new Set<string>();
  const out: Candidato[] = [];
  for (const tipo of TIPOS_ACCION) {
    for (const c of porTipo[tipo].slice(0, maxPorTipo)) {
      if (vistos.has(c.id)) continue;
      vistos.add(c.id);
      out.push({ ...c, tipoSugerido: tipo });
    }
  }
  return out;
}
