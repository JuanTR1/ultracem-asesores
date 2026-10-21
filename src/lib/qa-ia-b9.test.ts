/**
 * QA B9 (IA de la tarea del día, D-24): bordes de la validación por ítem, cadena de modelos y registro.
 * Candidatos sintéticos para que cada cifra sea explícita.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { sugerirConIA, validarRespuestaIA, type Candidato } from "./tarea/ia";

const base = { municipio: "Cartagena", municipioConCompra: true, color: null } as const;
const recuperar: Candidato = {
  ...base, id: "c-rec", nombre: "Ferretería Prueba Uno", tipo: "atendido", estado: "por_recuperar",
  historial: [1250, 1250, 0, 0], ultimoMesT: 0, base3MesesT: 417, tamanoEstimadoT: null, tipoSugerido: "recuperar",
};
const potSinTam: Candidato = {
  ...base, id: "c-pot", nombre: "Depósito Prueba Dos", tipo: "potencial", estado: "potencial",
  historial: [0, 0, 0, 0], ultimoMesT: 0, base3MesesT: 0, tamanoEstimadoT: null, tipoSugerido: "nuevo",
};
const cand = [recuperar, potSinTam];
const msg = { mensaje_animo: "Hoy tienes clientes para visitar. ¡Vamos!", mensaje_recordatorio: "Tus clientes te esperan hoy." };
const conRazon = (c: Candidato, razon: string, tipo = c.tipoSugerido) => ({ ...msg, items: [{ cliente_id: c.id, tipo_accion: tipo, razon }] });

describe("QA B9 · validación por ítem (bordes)", () => {
  it("miles con punto: «1.250 t» real se acepta; «1.251 t» se rechaza", () => {
    expect(validarRespuestaIA(conRazon(recuperar, "Compraba unas 1.250 t al mes; vale la pena recuperarlo."), cand)).not.toBeNull();
    expect(validarRespuestaIA(conRazon(recuperar, "Compraba unas 1.251 t al mes; vale la pena recuperarlo."), cand)).toBeNull();
  });
  it("«13 meses» no se cuela por la excepción de «3 meses»", () => {
    expect(validarRespuestaIA(conRazon(recuperar, "Lleva 13 meses sin comprar; vale la pena recuperarlo."), cand)).toBeNull();
    expect(validarRespuestaIA(conRazon(recuperar, "En los 3 meses anteriores promedió 417 t; visítalo hoy."), cand)).not.toBeNull();
  });
  it("potencial sin tamaño: decirlo vale; cualquier cifra en t no", () => {
    expect(validarRespuestaIA(conRazon(potSinTam, "Cliente potencial en Cartagena; no tenemos dato de su tamaño, confírmalo."), cand)).not.toBeNull();
    expect(validarRespuestaIA(conRazon(potSinTam, "Podría comprar unas 0 t, no tenemos dato de su tamaño."), cand)).toBeNull();
  });
  it("comparaciones con compañeros o rankings en la razón → ítem descartado", () => {
    expect(validarRespuestaIA(conRazon(recuperar, "Tus compañeros ya lo visitaron; súbete en el ranking."), cand)).toBeNull();
  });
  it("mensaje de ánimo con cifra ajena («18 asesores») → plantilla, ítems intactos", () => {
    const r = validarRespuestaIA({ ...conRazon(recuperar, "Compraba unas 1.250 t al mes; vale la pena recuperarlo."), mensaje_animo: "Eres uno de 18 asesores, ¡vamos!" }, cand);
    expect(r?.items).toHaveLength(1);
    expect(r?.mensajeAnimo).not.toContain("18");
  });
});

describe("QA B9 · cadena de modelos y registro", () => {
  afterEach(() => vi.restoreAllMocks());
  const ok = (json: unknown) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(json) }] } }] }), { status: 200 });

  it("400 en el primer modelo → no prueba más y devuelve null", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const f = vi.fn(async () => new Response("{}", { status: 400 }));
    expect(await sugerirConIA(cand, { apiKey: "k", modelos: ["a", "b"], fetchImpl: f as unknown as typeof fetch })).toBeNull();
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("500 → siguiente modelo; respuesta sin ítems válidos → siguiente; el modelo guardado es el que respondió", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const malo = conRazon(recuperar, "Compraba 99.999 t; recupéralo ya mismo hoy.");
    const bueno = conRazon(recuperar, "Compraba unas 1.250 t al mes; vale la pena recuperarlo.");
    const resp = [new Response("x", { status: 500 }), ok(malo), ok(bueno)];
    const f = vi.fn(async () => resp.shift()!);
    const r = await sugerirConIA(cand, { apiKey: "k", modelos: ["m1", "m2", "m3"], fetchImpl: f as unknown as typeof fetch });
    expect(r?.modelo).toBe("m3");
    expect(f).toHaveBeenCalledTimes(3);
  });
  it("el límite total se respeta aunque todos los modelos se cuelguen", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const colgado = (_u: unknown, init?: RequestInit) =>
      new Promise<Response>((_, rej) => init?.signal?.addEventListener("abort", () => rej(Object.assign(new Error("abort"), { name: "AbortError" }))));
    const t0 = Date.now();
    const r = await sugerirConIA(cand, { apiKey: "k", modelos: ["a", "b", "c", "d"], fetchImpl: colgado as unknown as typeof fetch, limiteMs: 120, limiteIntentoMs: 50 });
    expect(r).toBeNull();
    expect(Date.now() - t0).toBeLessThan(400);
  });
  it("los logs [tarea-ia] no llevan la llave ni nombres de clientes", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const malo = { ...msg, items: [{ cliente_id: recuperar.id, tipo_accion: "recuperar", razon: `${recuperar.nombre} es el puesto 1 del ranking.` }] };
    const resp = [new Response("x", { status: 404 }), ok(malo), new Response("x", { status: 429 })];
    const f = vi.fn(async () => resp.shift()!);
    await sugerirConIA(cand, { apiKey: "LLAVE-SECRETA-QA", modelos: ["m1", "m2", "m3"], fetchImpl: f as unknown as typeof fetch });
    const lineas = warn.mock.calls.map((c) => String(c[0]));
    expect(lineas.length).toBeGreaterThanOrEqual(4);
    for (const l of lineas) {
      expect(l.startsWith("[tarea-ia] ")).toBe(true);
      expect(l).not.toContain("LLAVE-SECRETA-QA");
      for (const c of cand) expect(l).not.toContain(c.nombre);
    }
  });
});
