import { describe, expect, it } from "vitest";
import { colorCliente, cuentaComoActivo, estadoCliente } from "./cliente";

const INICIO = "2026-01-01";

describe("color del cliente (CA-2.6, §4.5)", () => {
  // Historial ene…jul: los 3 meses previos a julio (abr, may, jun) son la base.
  const conBase10 = (julio: number) => [10, 10, 10, 10, 10, 10, julio];
  it("base 10 y M 10 → verde", () => expect(colorCliente("atendido", conBase10(10))).toBe("verde"));
  it("M 8 → amarillo", () => expect(colorCliente("atendido", conBase10(8))).toBe("amarillo"));
  it("M 7,9 → rojo", () => expect(colorCliente("atendido", conBase10(7.9))).toBe("rojo"));
  it("sin compra en M → rojo", () => expect(colorCliente("atendido", conBase10(0))).toBe("rojo"));
  it("base 0 con compra en M → verde", () => expect(colorCliente("atendido", [0, 0, 0, 0, 0, 0, 5])).toBe("verde"));
  it("potencial → sin color", () => expect(colorCliente("potencial", [0, 0, 0, 0, 0, 0, 0])).toBeNull());
  it("un mes sin compra cuenta como 0 en la base", () => {
    // base = (0 + 12 + 12) / 3 = 8 → 8 / 8 = 100 % → verde
    expect(colorCliente("atendido", [0, 0, 0, 0, 12, 12, 8])).toBe("verde");
  });
});

describe("estado del cliente (§4.4)", () => {
  it("activo: compró en los últimos 3 meses y es cliente antiguo", () => {
    expect(estadoCliente("atendido", [5, 5, 5, 5, 5, 5, 5], "2021-03-01", INICIO)).toBe("activo");
  });
  it("por recuperar: compraba y no compra desde mayo", () => {
    expect(estadoCliente("atendido", [5, 5, 4, 3, 0, 0, 0], "2021-03-01", INICIO)).toBe("por_recuperar");
  });
  it("recuperado: 3 meses sin compra (feb–abr) y volvió", () => {
    expect(estadoCliente("atendido", [8, 0, 0, 0, 6, 7, 8], "2020-01-01", INICIO)).toBe("recuperado");
  });
  it("2 meses sin compra no es recuperado", () => {
    expect(estadoCliente("atendido", [8, 8, 0, 0, 6, 7, 8], "2020-01-01", INICIO)).toBe("activo");
  });
  it("nuevo: primera compra dentro del período", () => {
    expect(estadoCliente("atendido", [0, 0, 0, 4, 5, 6, 6], "2026-04-01", INICIO)).toBe("nuevo");
  });
  it("potencial", () => {
    expect(estadoCliente("potencial", [0, 0, 0, 0, 0, 0, 0], null, INICIO)).toBe("potencial");
  });
  it("nuevos y recuperados cuentan como activos", () => {
    expect(["activo", "nuevo", "recuperado"].every((e) => cuentaComoActivo(e as never))).toBe(true);
    expect(cuentaComoActivo("por_recuperar")).toBe(false);
    expect(cuentaComoActivo("potencial")).toBe(false);
  });
});
