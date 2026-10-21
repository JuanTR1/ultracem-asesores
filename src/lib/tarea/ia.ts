/**
 * Tarea del día con Gemini (D-04). Solo se llama desde el servidor y solo si hay GEMINI_API_KEY.
 * La IA elige entre candidatos que ya salieron de la BD y redacta la razón; su respuesta se valida
 * contra un esquema y contra los datos. Si algo falla (sin llave, error, > 10 s o respuesta inválida),
 * quien llama usa el motor de reglas (sugerencia automática). Nunca se envía al navegador.
 */
import { formatoNumero } from "@/lib/formato";
import { promedioCuandoCompra, TIPOS_ACCION, type ClienteContexto, type ItemSugerido, type TareaGenerada, type TipoAccion } from "./reglas";

export const MODELO_POR_DEFECTO = "gemini-2.5-flash";
export const LIMITE_MS = 10_000;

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
    "Reglas estrictas:",
    "- Usa SOLO los datos de los candidatos. No inventes cifras, fechas ni hechos.",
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

const PROHIBIDAS = /ranking|puesto|compañer|no cumpliste|atrasad|bajo rendimiento|fallaste|urgente|último aviso/i;

/** Todas las cifras que aparecen en un texto (1.250, 80, 12,5…), normalizadas. Ninguna se ignora (N3). */
function numerosEn(texto: string): number[] {
  return [...texto.matchAll(/\d[\d.]*(?:,\d+)?/g)]
    .map((m) => Number(m[0].replace(/\.(?=\d{3})/g, "").replace(/\.$/, "").replace(",", ".")))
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
 * Valida la respuesta de la IA contra el esquema y contra los datos (RNF-6):
 * ids existentes y del asesor, sin repetir, ≤ max, tipo válido, una frase ≤ 300 caracteres,
 * acción coherente con el cliente, sin cifras que no estén en sus datos (tampoco en los mensajes)
 * y sin frases prohibidas.
 * Devuelve null si no es válida (entonces se usa el motor de reglas).
 */
export function validarRespuestaIA(json: unknown, candidatos: readonly Candidato[], max = 5): TareaGenerada | null {
  if (!json || typeof json !== "object") return null;
  const r = json as { items?: unknown; mensaje_animo?: unknown; mensaje_recordatorio?: unknown };
  if (!Array.isArray(r.items) || r.items.length < 1 || r.items.length > max) return null;
  const porId = new Map(candidatos.map((c) => [c.id, c]));
  const vistos = new Set<string>();
  const items: ItemSugerido[] = [];
  for (const it of r.items) {
    if (!it || typeof it !== "object") return null;
    const { cliente_id, tipo_accion, razon } = it as Record<string, unknown>;
    if (typeof cliente_id !== "string" || !porId.has(cliente_id) || vistos.has(cliente_id)) return null;
    if (typeof tipo_accion !== "string" || !(TIPOS_ACCION as readonly string[]).includes(tipo_accion)) return null;
    if (typeof razon !== "string") return null;
    const texto = razon.trim();
    if (texto.length < 10 || texto.length > 300 || PROHIBIDAS.test(texto)) return null;
    const c = porId.get(cliente_id)!;
    // La acción debe corresponder a los datos del cliente (p. ej. no «recuperar» a quien nunca compró).
    if (!tiposPermitidos(c).includes(tipo_accion as TipoAccion)) return null;
    // Sin tamaño: la razón no puede poner una cifra en toneladas para él.
    if (c.tamanoEstimadoT === null && c.tipo === "potencial" && /\d\s*t\b/.test(texto)) return null;
    const permitidas = cifrasPermitidas(c);
    if (numerosEn(texto).some((n) => !permitidas.has(n))) return null;
    vistos.add(cliente_id);
    items.push({ cliente_id, tipo_accion: tipo_accion as TipoAccion, razon: texto });
  }
  const animo = typeof r.mensaje_animo === "string" ? r.mensaje_animo.trim() : "";
  const recordatorio = typeof r.mensaje_recordatorio === "string" ? r.mensaje_recordatorio.trim() : "";
  if (!animo || !recordatorio || animo.length > 220 || recordatorio.length > 220) return null;
  if (PROHIBIDAS.test(animo) || PROHIBIDAS.test(recordatorio)) return null;
  // Los mensajes solo pueden citar el número de sugerencias o cifras de los clientes elegidos (N3).
  const enMensajes = new Set<number>([items.length]);
  for (const it of items) cifrasPermitidas(porId.get(it.cliente_id)!).forEach((n) => enMensajes.add(n));
  if ([...numerosEn(animo), ...numerosEn(recordatorio)].some((n) => !enMensajes.has(n))) return null;
  return { items, mensajeAnimo: animo, mensajeRecordatorio: recordatorio };
}

/**
 * Pide la tarea a Gemini. Devuelve null ante cualquier falla (sin llave, red, tiempo, formato).
 * `fetchImpl` permite probarla sin red.
 */
export async function sugerirConIA(
  candidatos: readonly Candidato[],
  opciones: { apiKey?: string; modelo?: string; fetchImpl?: typeof fetch; limiteMs?: number; max?: number } = {},
): Promise<(TareaGenerada & { modelo: string }) | null> {
  const apiKey = opciones.apiKey?.trim();
  if (!apiKey || candidatos.length === 0) return null;
  const modelo = opciones.modelo?.trim() || MODELO_POR_DEFECTO;
  const max = opciones.max ?? 5;
  const ctrl = new AbortController();
  const reloj = setTimeout(() => ctrl.abort(), opciones.limiteMs ?? LIMITE_MS);
  try {
    const res = await (opciones.fetchImpl ?? fetch)(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`,
      {
        method: "POST",
        signal: ctrl.signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: construirPrompt(candidatos, max) }] }],
          generationConfig: { responseMimeType: "application/json", responseSchema: ESQUEMA_RESPUESTA, temperature: 0.4 },
        }),
      },
    );
    if (!res.ok) return null;
    const cuerpo = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const texto = cuerpo.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    const valida = validarRespuestaIA(JSON.parse(texto), candidatos, max);
    return valida ? { ...valida, modelo } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(reloj);
  }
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
