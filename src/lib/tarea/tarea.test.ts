import { describe, expect, it, vi } from "vitest";
import * as semilla from "../../../scripts/semilla/generar.mjs";
import { calcularResumen, mesesDelPeriodo, type DatosBase } from "../calculos/agregados";
import { contextoClientes } from "./contexto";
import { elegirCandidatos, sugerirConIA, validarRespuestaIA } from "./ia";
import { candidatosPorTipo, sugerirPorReglas, type ClienteContexto } from "./reglas";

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
  it("rechaza más de 5, repetidos o tipo inválido", () => {
    expect(validarRespuestaIA({ ...valida, items: Array(6).fill(valida.items[0]) }, cand)).toBeNull();
    expect(validarRespuestaIA({ ...valida, items: [valida.items[0], valida.items[0]] }, cand)).toBeNull();
    expect(validarRespuestaIA({ ...valida, items: [{ ...valida.items[0], tipo_accion: "regalar" }] }, cand)).toBeNull();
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
    const permitida = Math.round(recuperar.ultimoMesT) === 10 || Math.round(recuperar.base3MesesT) === 10;
    if (!permitida) expect(validarRespuestaIA(r2, cand)).toBeNull();
  });
  it("revisa cifras en los mensajes de ánimo y recordatorio (N3)", () => {
    expect(validarRespuestaIA({ ...valida, mensaje_animo: "Hoy puedes vender 7.777 t. ¡Vamos!" }, cand)).toBeNull();
    expect(validarRespuestaIA({ ...valida, mensaje_recordatorio: "Tienes 9 clientes esperándote hoy." }, cand)).toBeNull();
    // El número de sugerencias sí se puede citar.
    expect(validarRespuestaIA({ ...valida, mensaje_animo: "Hoy tienes 1 cliente sugerido. ¡Vamos!" }, cand)).not.toBeNull();
  });
  it("rechaza comparaciones o regaños", () => {
    expect(validarRespuestaIA({ ...valida, mensaje_animo: "Vas en el puesto 8 del ranking." }, cand)).toBeNull();
  });
});

describe("llamada a Gemini (sin red)", () => {
  const cand = elegirCandidatos(candidatosPorTipo(ctxDe("A02")));
  it("sin llave no llama y devuelve null (se usan reglas)", async () => {
    const f = vi.fn();
    expect(await sugerirConIA(cand, { apiKey: "", fetchImpl: f as unknown as typeof fetch })).toBeNull();
    expect(f).not.toHaveBeenCalled();
  });
  it("respuesta válida → tarea con modelo", async () => {
    const c = cand[0];
    const cuerpo = {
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
    };
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify(cuerpo), { status: 200 }));
    const r2 = await sugerirConIA(cand, { apiKey: "prueba", fetchImpl: f as unknown as typeof fetch });
    expect(r2?.items[0].cliente_id).toBe(c.id);
    expect(r2?.modelo).toBe("gemini-2.5-flash");
    // la llave va en la cabecera, no en la URL
    expect(String(f.mock.calls[0][0])).not.toContain("prueba");
  });
  it("error HTTP, JSON roto o tiempo agotado → null", async () => {
    expect(await sugerirConIA(cand, { apiKey: "x", fetchImpl: vi.fn().mockResolvedValue(new Response("x", { status: 500 })) as unknown as typeof fetch })).toBeNull();
    expect(await sugerirConIA(cand, { apiKey: "x", fetchImpl: vi.fn().mockResolvedValue(new Response("{no json", { status: 200 })) as unknown as typeof fetch })).toBeNull();
    const lenta = vi.fn((_u: unknown, init: RequestInit) => new Promise((_res, rej) => init.signal?.addEventListener("abort", () => rej(new Error("abort")))));
    expect(await sugerirConIA(cand, { apiKey: "x", limiteMs: 20, fetchImpl: lenta as unknown as typeof fetch })).toBeNull();
  });
});
