/** Bucle de herramientas con Gemini (D-50), con `fetch` simulado (sin red). */
import { describe, expect, it, vi } from "vitest";
import { conversarConGemini, type OpcionesConversacion } from "./gemini";
import { cifrasDe, problemasRespuesta } from "./validacion";

type Parte = Record<string, unknown>;
const respuesta = (parts: Parte[], status = 200) =>
  new Response(JSON.stringify({ candidates: [{ content: { role: "model", parts } }] }), { status, headers: { "Content-Type": "application/json" } });

function opciones(fetchImpl: typeof fetch, extra: Partial<OpcionesConversacion> = {}): OpcionesConversacion {
  return {
    apiKey: "llave-de-prueba",
    modelos: ["modelo-a", "modelo-b"],
    sistema: "Eres Cemi.",
    contenidos: [{ role: "user", parts: [{ text: "¿Cómo voy?" }] }],
    herramientas: [{ name: "mi_avance", description: "avance" }],
    ejecutar: async () => ({ ventas: "1.250 t", avance: "62,5 %" }),
    validar: (t, llamadas) => problemasRespuesta(t, cifrasDe(llamadas.map((l) => l.resultado)), "asesor"),
    fetchImpl,
    limiteMs: 5000,
    ...extra,
  };
}

describe("conversarConGemini", () => {
  it("sin llave no llama a nada", async () => {
    const f = vi.fn();
    expect(await conversarConGemini(opciones(f as unknown as typeof fetch, { apiKey: "" }))).toBeNull();
    expect(f).not.toHaveBeenCalled();
  });

  it("ejecuta la herramienta pedida y devuelve el texto final", async () => {
    const cuerpos: { contents: { role: string; parts: Parte[] }[]; toolConfig?: unknown }[] = [];
    const f = vi.fn(async (_url: string, init: RequestInit) => {
      cuerpos.push(JSON.parse(String(init.body)));
      return cuerpos.length === 1
        ? respuesta([{ functionCall: { name: "mi_avance", args: {} }, thoughtSignature: "firma" }])
        : respuesta([{ text: "Llevas 1.250 t, el 62,5 % de tu meta." }]);
    });
    const ejecutar = vi.fn(async () => ({ ventas: "1.250 t", avance: "62,5 %" }));
    const r = await conversarConGemini(opciones(f as unknown as typeof fetch, { ejecutar }));
    expect(r?.texto).toBe("Llevas 1.250 t, el 62,5 % de tu meta.");
    expect(r?.modelo).toBe("modelo-a");
    expect(ejecutar).toHaveBeenCalledWith("mi_avance", {});
    // La segunda petición devuelve el turno del modelo tal cual (con su firma) y la respuesta de la herramienta.
    const segunda = cuerpos[1].contents;
    expect(segunda[1]).toEqual({ role: "model", parts: [{ functionCall: { name: "mi_avance", args: {} }, thoughtSignature: "firma" }] });
    expect(segunda[2].parts[0]).toEqual({ functionResponse: { name: "mi_avance", response: { resultado: { ventas: "1.250 t", avance: "62,5 %" } } } });
  });

  it("si el texto trae una cifra inventada pide reescribir una vez", async () => {
    let n = 0;
    const f = vi.fn(async () => {
      n++;
      if (n === 1) return respuesta([{ functionCall: { name: "mi_avance", args: {} } }]);
      if (n === 2) return respuesta([{ text: "Llevas 9.999 t." }]);
      return respuesta([{ text: "Llevas 1.250 t." }]);
    });
    const r = await conversarConGemini(opciones(f as unknown as typeof fetch));
    expect(r?.texto).toBe("Llevas 1.250 t.");
    expect(n).toBe(3);
  });

  it("si sigue mal tras reescribir, devuelve texto null (la app muestra solo los datos)", async () => {
    let n = 0;
    const f = vi.fn(async () => (++n === 1 ? respuesta([{ functionCall: { name: "mi_avance", args: {} } }]) : respuesta([{ text: "Llevas 9.999 t." }])));
    const r = await conversarConGemini(opciones(f as unknown as typeof fetch));
    expect(r?.texto).toBeNull();
    expect(r?.llamadas).toHaveLength(1);
  });

  it("429 en el primer modelo pasa al siguiente; 401 se detiene", async () => {
    const urls: string[] = [];
    const f429 = vi.fn(async (url: string) => {
      urls.push(url);
      return url.includes("modelo-a") ? respuesta([], 429) : respuesta([{ text: "Hola." }]);
    });
    const r = await conversarConGemini(opciones(f429 as unknown as typeof fetch));
    expect(r?.modelo).toBe("modelo-b");
    const f401 = vi.fn(async () => respuesta([], 401));
    expect(await conversarConGemini(opciones(f401 as unknown as typeof fetch))).toBeNull();
    expect(f401).toHaveBeenCalledTimes(1);
  });

  it("en la última ronda obliga a responder con texto (sin más herramientas)", async () => {
    const modos: string[] = [];
    const f = vi.fn(async (_url: string, init: RequestInit) => {
      const cuerpo = JSON.parse(String(init.body));
      modos.push(cuerpo.toolConfig.functionCallingConfig.mode);
      return cuerpo.toolConfig.functionCallingConfig.mode === "NONE" ? respuesta([{ text: "Listo." }]) : respuesta([{ functionCall: { name: "mi_avance", args: {} } }]);
    });
    const r = await conversarConGemini(opciones(f as unknown as typeof fetch, { maxRondas: 2 }));
    expect(r?.texto).toBe("Listo.");
    expect(modos).toEqual(["AUTO", "AUTO", "NONE"]);
  });

  it("un error de la herramienta llega a la IA como mensaje, sin romper la conversación", async () => {
    let n = 0;
    const respuestas: unknown[] = [];
    const f = vi.fn(async (_url: string, init: RequestInit) => {
      if (++n === 1) return respuesta([{ functionCall: { name: "mi_avance", args: {} } }]);
      respuestas.push(JSON.parse(String(init.body)).contents[2].parts[0].functionResponse.response);
      return respuesta([{ text: "No pude leer tus datos ahora." }]);
    });
    const r = await conversarConGemini(
      opciones(f as unknown as typeof fetch, {
        ejecutar: async () => {
          throw new Error("usuario:No pude leer tus datos en este momento.");
        },
      }),
    );
    expect(r?.texto).toBe("No pude leer tus datos ahora.");
    expect(respuestas[0]).toEqual({ resultado: { error: "No pude leer tus datos en este momento." } });
  });
});
