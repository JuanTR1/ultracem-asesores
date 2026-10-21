import { describe, expect, it, vi } from "vitest";
import * as semilla from "../../../scripts/semilla/generar.mjs";
import { calcularResumen, mesesDelPeriodo, type DatosBase } from "../calculos/agregados";
import { contextoClientes } from "./contexto";
import { elegirCandidatos, listaDeModelos, sugerirConIA, validarRespuestaIA } from "./ia";
import { candidatosPorTipo, promedioCuandoCompra, sugerirPorReglas, type ClienteContexto } from "./reglas";

/** Cifras que la razón puede citar de un cliente (como en ia.ts). */
const cifras = (c: ClienteContexto) =>
  [c.ultimoMesT, c.base3MesesT, promedioCuandoCompra(c.historial), c.tamanoEstimadoT ?? -1, ...c.historial].map((x) => Math.round(x));

const meses = mesesDelPeriodo("2026-01-01", "2026-07-01");
const r = calcularResumen({
  meses,
  participacionObjetivoNacional: 0.1,
  departamentos: semilla.departamentos,
  municipios: semilla.municipios,
  asesores: semilla.asesoresRows,
  asesorMunicipios: semilla.asesorMunicipios,
  clientes: semilla.clientes,
  ventas: semilla.ventas,
} as unknown as DatosBase);
const ctxDe = (codigo: string) => {
  const a = r.asesores.find((x) => x.codigo === codigo)!;
  return contextoClientes(r.clientes.filter((c) => c.asesor_id === a.id), r.municipios);
};

describe("motor de reglas (respaldo, RF-V3)", () => {
  it("cada asesor recibe entre 1 y 5 sugerencias, sin repetir y solo con sus clientes", () => {
    for (const a of r.asesores) {
      const ctx = ctxDe(a.codigo);
      const t = sugerirPorReglas(ctx, meses);
      expect(t.items.length).toBeGreaterThanOrEqual(1);
      expect(t.items.length).toBeLessThanOrEqual(5);
      const ids = new Set(ctx.map((c) => c.id));
      expect(t.items.every((i) => ids.has(i.cliente_id))).toBe(true);
      expect(new Set(t.items.map((i) => i.cliente_id)).size).toBe(t.items.length);
      expect(t.items.every((i) => i.razon.length > 10 && i.razon.length <= 300)).toBe(true);
    }
  });
  it("prioriza recuperar primero y luego nuevos / municipios sin compra", () => {
    const t = sugerirPorReglas(ctxDe("A02"), meses);
    expect(t.items[0].tipo_accion).toBe("recuperar");
    expect(t.items.map((i) => i.tipo_accion)).toEqual(expect.arrayContaining(["recuperar", "nuevo", "subir_pedido"]));
  });
  it("quien tiene potenciales en municipios sin compra recibe esa sugerencia", () => {
    const conSinCompra = r.asesores.filter((a) => ctxDe(a.codigo).some((c) => c.tipo === "potencial" && !c.municipioConCompra));
    expect(conSinCompra.length).toBeGreaterThan(0);
    for (const a of conSinCompra) {
      expect(sugerirPorReglas(ctxDe(a.codigo), meses).items.some((i) => i.tipo_accion === "municipio_sin_compra")).toBe(true);
    }
  });
  it("un potencial sin tamaño dice «no tenemos dato de su tamaño» y no inventa una cifra", () => {
    const ctx = ctxDe("A02");
    const sinTam = ctx.find((c) => c.tipo === "potencial" && c.tamanoEstimadoT === null)!;
    const soloEse: ClienteContexto[] = [sinTam];
    const t = sugerirPorReglas(soloEse, meses);
    expect(t.items[0].razon).toMatch(/no tenemos dato/i);
    expect(t.items[0].razon).not.toMatch(/\d\s*t\b/);
  });
  it("sin clientes elegibles → tarea vacía con mensaje amable", () => {
    const t = sugerirPorReglas([], meses);
    expect(t.items).toEqual([]);
    expect(t.mensajeAnimo).toMatch(/no hay sugerencias/i);
  });
});

describe("validación de la respuesta de la IA (RNF-6)", () => {
  const ctx = ctxDe("A02");
  const cand = elegirCandidatos(candidatosPorTipo(ctx));
  const recuperar = cand.find((c) => c.tipoSugerido === "recuperar")!;
  const sinTam = cand.find((c) => c.tipo === "potencial" && c.tamanoEstimadoT === null);
  const valida = {
    items: [{ cliente_id: recuperar.id, tipo_accion: "recuperar", razon: `${recuperar.nombre} no compra desde hace unos meses; vale la pena visitarlo hoy.` }],
    mensaje_animo: "Hoy tienes un cliente para recuperar. ¡Vamos!",
    mensaje_recordatorio: "Tu cliente te espera hoy. ¿Le damos una vuelta?",
  };
  it("acepta una respuesta correcta", () => {
    expect(validarRespuestaIA(valida, cand)?.items).toHaveLength(1);
  });
  it("rechaza ids inventados o de otro asesor", () => {
    const otro = { ...valida, items: [{ ...valida.items[0], cliente_id: "00000000-0000-0000-0000-000000000000" }] };
    expect(validarRespuestaIA(otro, cand)).toBeNull();
  });
  it("más de 5 se recorta a 5; repetidos y tipo inválido se descartan (D-24)", () => {
    const rech: string[] = [];
    const r6 = validarRespuestaIA({ ...valida, items: Array(6).fill(valida.items[0]) }, cand, 5, (r) => rech.push(r.regla));
    expect(r6?.items).toHaveLength(1); // los otros 5 son el mismo cliente repetido
    expect(rech.filter((x) => x === "cliente repetido")).toHaveLength(5);
    expect(validarRespuestaIA({ ...valida, items: [valida.items[0], valida.items[0]] }, cand)?.items).toHaveLength(1);
    expect(validarRespuestaIA({ ...valida, items: [{ ...valida.items[0], tipo_accion: "regalar" }] }, cand)).toBeNull();
  });
  it("descarta solo el ítem inválido y usa los válidos (D-24)", () => {
    const otro = cand.find((c) => c.id !== recuperar.id && c.tipoSugerido === "recuperar") ?? cand.find((c) => c.id !== recuperar.id)!;
    const motivos: string[] = [];
    const r2 = validarRespuestaIA(
      {
        ...valida,
        items: [
          { cliente_id: "00000000-0000-0000-0000-000000000000", tipo_accion: "recuperar", razon: "Cliente inventado que no existe en la base." },
          valida.items[0],
          { cliente_id: otro.id, tipo_accion: otro.tipoSugerido, razon: "Compraba 98.765 t al mes; vale la pena visitarlo hoy." },
        ],
      },
      cand,
      5,
      (r) => motivos.push(`${r.indice}:${r.regla}`),
    );
    expect(r2?.items.map((i) => i.cliente_id)).toEqual([recuperar.id]);
    expect(motivos[0]).toMatch(/^0:cliente_id no está/);
    expect(motivos[1]).toMatch(/^2:cifras que no están en los datos: 98765/);
  });
  it("acepta «3 meses anteriores» (cifra de contexto del prompt) con el promedio real del cliente (D-24)", () => {
    const base = Math.round(recuperar.base3MesesT);
    const prom = Math.round(promedioCuandoCompra(recuperar.historial));
    const r2 = { ...valida, items: [{ ...valida.items[0], razon: `Compraba un promedio de ${prom} t; en los 3 meses anteriores promedió ${base} t. Visítalo hoy.` }] };
    expect(validarRespuestaIA(r2, cand)?.items).toHaveLength(1);
    // pero un «3» suelto que no es «3 meses» sigue sin estar permitido
    const r3 = { ...valida, items: [{ ...valida.items[0], razon: "Tiene 3 sucursales en el municipio; visítalo hoy mismo." }] };
    expect(validarRespuestaIA(r3, cand)).toBeNull();
  });
  it("rechaza cifras que no están en los datos", () => {
    const inventa = { ...valida, items: [{ ...valida.items[0], razon: "Compraba 98.765 t al mes; recupéralo hoy mismo, por favor." }] };
    expect(validarRespuestaIA(inventa, cand)).toBeNull();
  });
  it("rechaza una cifra de tamaño para un cliente sin dato de tamaño", () => {
    if (!sinTam) return;
    const r2 = { ...valida, items: [{ cliente_id: sinTam.id, tipo_accion: "nuevo", razon: "Podría comprar unas 50 t al mes; visítalo hoy." }] };
    expect(validarRespuestaIA(r2, cand)).toBeNull();
  });
  it("rechaza una acción que no corresponde al cliente (N3): «recuperar» a un potencial", () => {
    const pot = cand.find((c) => c.tipo === "potencial")!;
    const r2 = { ...valida, items: [{ cliente_id: pot.id, tipo_accion: "recuperar", razon: `${pot.nombre} podría ser un buen cliente; visítalo hoy.` }] };
    expect(validarRespuestaIA(r2, cand)).toBeNull();
  });
  it("no ignora cifras pequeñas inventadas (N3): «unas 10 t»", () => {
    const r2 = { ...valida, items: [{ ...valida.items[0], razon: `${recuperar.nombre} compraba unas 10 t al mes; visítalo hoy.` }] };
    const permitida = cifras(recuperar).includes(10);
    if (!permitida) expect(validarRespuestaIA(r2, cand)).toBeNull();
  });
  it("mensajes con cifras inventadas → se usan los de plantilla (D-24); el número de sugerencias sí vale", () => {
    const a = validarRespuestaIA({ ...valida, mensaje_animo: "Hoy puedes vender 7.777 t. ¡Vamos!" }, cand)!;
    expect(a.mensajeAnimo).toMatch(/^Hoy tienes 1 cliente sugerido\. Empieza por /);
    const b = validarRespuestaIA({ ...valida, mensaje_recordatorio: "Tienes 9 clientes esperándote hoy." }, cand)!;
    expect(b.mensajeRecordatorio).toMatch(/te espera hoy/);
    expect(validarRespuestaIA({ ...valida, mensaje_animo: "Hoy tienes 1 cliente sugerido. ¡Vamos!" }, cand)?.mensajeAnimo).toBe("Hoy tienes 1 cliente sugerido. ¡Vamos!");
  });
  it("comparaciones o regaños en los mensajes → plantilla; en una razón → ítem descartado", () => {
    expect(validarRespuestaIA({ ...valida, mensaje_animo: "Vas en el puesto 8 del ranking." }, cand)?.mensajeAnimo).not.toMatch(/ranking/);
    const r2 = { ...valida, items: [{ ...valida.items[0], razon: "Estás atrasado con este cliente, visítalo ya." }] };
    expect(validarRespuestaIA(r2, cand)).toBeNull();
  });
});

const cuerpoOk = (c: { id: string; tipoSugerido: string; nombre: string; municipio: string }) => ({
  candidates: [
    {
      content: {
        parts: [
          {
            text: JSON.stringify({
              items: [{ cliente_id: c.id, tipo_accion: c.tipoSugerido, razon: `${c.nombre} es una buena visita para hoy en ${c.municipio}.` }],
              mensaje_animo: "Buen día. Empecemos con calma.",
              mensaje_recordatorio: "Tienes una visita sugerida para hoy.",
            }),
          },
        ],
      },
    },
  ],
});
/** fetch simulado: una respuesta por llamada, en orden. */
const secuencia = (...resp: (() => Response)[]) => {
  let i = 0;
  return vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => resp[Math.min(i++, resp.length - 1)]());
};

describe("llamada a Gemini (sin red)", () => {
  const cand = elegirCandidatos(candidatosPorTipo(ctxDe("A02")));
  const c = cand[0];
  const ok = () => new Response(JSON.stringify(cuerpoOk(c)), { status: 200 });
  it("sin llave no llama y devuelve null (se usan reglas)", async () => {
    const f = vi.fn();
    expect(await sugerirConIA(cand, { apiKey: "", fetchImpl: f as unknown as typeof fetch })).toBeNull();
    expect(f).not.toHaveBeenCalled();
  });
  it("lista de modelos: GEMINI_MODEL primero y luego los de respaldo, sin repetir", () => {
    expect(listaDeModelos()).toEqual(["gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-3.8-flash"]);
    expect(listaDeModelos("gemini-3.8-flash")).toEqual(["gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-flash-lite-latest"]);
    expect(listaDeModelos("  ")).toEqual(listaDeModelos());
  });
  it("respuesta válida → tarea con el primer modelo; la llave va en la cabecera", async () => {
    const f = secuencia(ok);
    const r2 = await sugerirConIA(cand, { apiKey: "prueba", fetchImpl: f as unknown as typeof fetch });
    expect(r2?.items[0].cliente_id).toBe(c.id);
    expect(r2?.modelo).toBe("gemini-3.5-flash-lite");
    expect(String(f.mock.calls[0][0])).not.toContain("prueba");
  });
  it("404 → prueba el siguiente modelo y guarda el que respondió", async () => {
    const f = secuencia(() => new Response("{}", { status: 404 }), ok);
    const r2 = await sugerirConIA(cand, { apiKey: "x", fetchImpl: f as unknown as typeof fetch });
    expect(f).toHaveBeenCalledTimes(2);
    expect(String(f.mock.calls[1][0])).toContain("gemini-flash-lite-latest");
    expect(r2?.modelo).toBe("gemini-flash-lite-latest");
  });
  it("429 y 503 → siguiente modelo; si todos fallan → null", async () => {
    const f = secuencia(() => new Response("{}", { status: 429 }), () => new Response("{}", { status: 503 }), ok);
    expect((await sugerirConIA(cand, { apiKey: "x", fetchImpl: f as unknown as typeof fetch }))?.modelo).toBe("gemini-3.8-flash");
    const todos = secuencia(() => new Response("{}", { status: 503 }));
    expect(await sugerirConIA(cand, { apiKey: "x", fetchImpl: todos as unknown as typeof fetch })).toBeNull();
    expect(todos).toHaveBeenCalledTimes(3);
  });
  it("401/403 (llave inválida) → no prueba otros modelos", async () => {
    const f = secuencia(() => new Response("{}", { status: 403 }), ok);
    expect(await sugerirConIA(cand, { apiKey: "x", fetchImpl: f as unknown as typeof fetch })).toBeNull();
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("JSON roto → siguiente modelo", async () => {
    const roto = () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "{no json" }] } }] }), { status: 200 });
    const f = secuencia(roto, ok);
    expect((await sugerirConIA(cand, { apiKey: "x", fetchImpl: f as unknown as typeof fetch }))?.modelo).toBe("gemini-flash-lite-latest");
  });
  it("tiempo agotado → null sin seguir probando", async () => {
    const lenta = vi.fn((_u: unknown, init: RequestInit) => new Promise((_res, rej) => init.signal?.addEventListener("abort", () => rej(new Error("abort")))));
    expect(await sugerirConIA(cand, { apiKey: "x", limiteMs: 30, fetchImpl: lenta as unknown as typeof fetch })).toBeNull();
    expect(lenta).toHaveBeenCalledTimes(1);
  });
  it("un modelo que se cuelga no se come todo el tiempo: pasa al siguiente (límite por intento)", async () => {
    let n = 0;
    const f = vi.fn((_u: unknown, init: RequestInit) => {
      n++;
      if (n === 1) return new Promise((_res, rej) => init.signal?.addEventListener("abort", () => rej(new Error("abort"))));
      return Promise.resolve(ok());
    });
    const r2 = await sugerirConIA(cand, { apiKey: "x", limiteMs: 2_000, limiteIntentoMs: 30, fetchImpl: f as unknown as typeof fetch });
    expect(f).toHaveBeenCalledTimes(2);
    expect(r2?.modelo).toBe("gemini-flash-lite-latest");
  });
  it("registra el motivo de cada fallo sin la llave", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const f = secuencia(() => new Response("{}", { status: 404 }), ok);
    await sugerirConIA(cand, { apiKey: "llave-secreta-de-prueba", fetchImpl: f as unknown as typeof fetch });
    const textos = warn.mock.calls.map((a) => String(a[0]));
    expect(textos.some((t) => t.includes("status=404") && t.includes("modelo=gemini-3.5-flash-lite"))).toBe(true);
    expect(textos.every((t) => !t.includes("llave-secreta-de-prueba"))).toBe(true);
    warn.mockRestore();
  });
});
