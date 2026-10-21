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

  it("negativos: mensaje de rango, no de decimales (D7 de QA)", () => {
    const r = validarMeta("-5", "-3");
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errores.participacion).toBe("Debe estar entre 0,1 % y 100 %.");
      expect(r.errores.clientes).toBe("Debe estar entre 1 y 500.");
    }
  });

  it.each([
    ["1.000", "Debe estar entre 1 y 500."],
    ["2.000", "Debe estar entre 1 y 500."],
    ["1.0", "Escribe un número entero, sin decimales."],
    ["1,0", "Escribe un número entero, sin decimales."],
    ["600,5", "Debe estar entre 1 y 500."],
    ["1.00", "Escribe un número entero, sin decimales."],
    ["abc", "Escribe un número entero, por ejemplo 50."],
  ])("clientes «%s» no se guarda como otro número (N1 de QA) → %s", (c, msg) => {
    const r = validarMeta("20", c);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errores.clientes).toBe(msg);
  });

  it("clientes «050» se lee como 50", () => {
    const r = validarMeta("20", "050");
    expect(r.ok && r.valor.clientesObjetivo).toBe(50);
  });

  it("rechaza valores que no son texto (envío manipulado)", () => {
    expect(validarMeta(null, undefined).ok).toBe(false);
    expect(validarMeta(25 as unknown, 50 as unknown).ok).toBe(false);
  });
});
