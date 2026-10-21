import { describe, expect, it } from "vitest";
import { formato, formatoNumero, formatoPorcentaje, formatoToneladas, SIN_DATO } from "./formato";

describe("formato es-CO (CA-2.7, RNF-9)", () => {
  it("miles con punto", () => {
    expect(formato(4653177)).toBe("4.653.177");
    expect(formatoNumero(364322)).toBe("364.322");
    expect(formatoNumero(999)).toBe("999");
  });
  it("porcentaje con coma decimal y espacio", () => {
    expect(formato(0.0783, "%")).toBe("7,83 %");
    expect(formatoPorcentaje(0.1)).toBe("10,00 %");
    expect(formatoPorcentaje(0.25, 0)).toBe("25 %");
  });
  it("toneladas y decimales", () => {
    expect(formatoToneladas(100995.7)).toBe("100.996 t");
    expect(formatoNumero(1234.5, 1)).toBe("1.234,5");
  });
  it("sin dato", () => {
    expect(formatoNumero(null)).toBe(SIN_DATO);
    expect(formatoPorcentaje(Number.NaN)).toBe(SIN_DATO);
    expect(formatoToneladas(undefined)).toBe(SIN_DATO);
  });
  it("no usa coma de miles ni punto decimal", () => {
    expect(formatoNumero(1000000.25, 2)).toBe("1.000.000,25");
  });
});
