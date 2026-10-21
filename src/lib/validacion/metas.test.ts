import { describe, expect, it } from "vitest";
import { validarMeta } from "./metas";

describe("validación de metas (CA-3.6)", () => {
  it.each([
    ["0", "50", "participacion"],
    ["150", "50", "participacion"],
    ["12,345", "50", "participacion"],
    ["abc", "50", "participacion"],
    ["", "50", "participacion"],
    ["20", "0", "clientes"],
    ["20", "501", "clientes"],
    ["20", "2,5", "clientes"],
    ["20", "", "clientes"],
  ])("participación «%s» y clientes «%s» → error en %s", (p, c, campo) => {
    const r = validarMeta(p, c);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errores[campo as "participacion" | "clientes"]).toBeTruthy();
  });

  it.each([
    ["23,57", "50", 0.2357, 50],
    ["23.5", "1", 0.235, 1],
    ["0,1", "500", 0.001, 500],
    ["100", "50", 1, 50],
    [" 18 % ", "45", 0.18, 45],
  ])("«%s» y «%s» son válidos", (p, c, frac, cli) => {
    const r = validarMeta(p, c);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.valor.participacionObjetivo).toBeCloseTo(frac, 10);
      expect(r.valor.clientesObjetivo).toBe(cli);
    }
  });

  it("rechaza valores que no son texto (envío manipulado)", () => {
    expect(validarMeta(null, undefined).ok).toBe(false);
    expect(validarMeta(25 as unknown, 50 as unknown).ok).toBe(false);
  });
});
