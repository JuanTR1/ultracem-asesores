/**
 * Pruebas añadidas por QA (B1–B3): bordes exactos de los semáforos calculados desde toneladas,
 * Atacar/Defender, validación del login y bordes de la validación de metas.
 */
import { describe, expect, it } from "vitest";
import { estadoAsesor } from "./calculos/asesor";
import { estadoZona, oportunidadT, participacion, semaforoParticipacion } from "./calculos/participacion";
import { validarLogin } from "./validacion/login";
import { validarMeta } from "./validacion/metas";

const MERCADO = 4653177;

describe("QA · semáforo nacional con participación calculada desde toneladas (bordes 8 % y 10 %)", () => {
  it.each([
    [0.1 * MERCADO, "verde"], // exactamente 10 %
    [0.0999 * MERCADO, "amarillo"],
    [0.08 * MERCADO, "amarillo"], // exactamente 8 %
    [0.0799 * MERCADO, "rojo"],
    [364322, "rojo"], // 7,83 % del PRD
  ])("ventas %s t → %s", (ventas, color) => {
    expect(semaforoParticipacion(participacion(ventas, MERCADO), 0.1)).toBe(color);
  });
});

describe("QA · estado del asesor en los bordes 80 % y 100 %", () => {
  it.each([
    [1, "cumple"],
    [14544 / 14544, "cumple"],
    [0.99, "en_riesgo"],
    [0.8, "en_riesgo"],
    [8000 / 10000, "en_riesgo"],
    [0.7999, "critico"],
    [0, "critico"],
    [Number.NaN, "sin_dato"],
  ])("cumplimiento %s → %s", (c, estado) => {
    expect(estadoAsesor(c)).toBe(estado);
  });
});

describe("QA · zona sobre su objetivo → oportunidad 0 y Defender", () => {
  it("Magdalena 28 % sobre 25 %", () => {
    expect(oportunidadT(44800, 160000, 0.25)).toBe(0);
    expect(estadoZona(44800, 160000, 0.25)).toBe("Defender");
  });
  it("exactamente en el objetivo (Cesar 37.500 / 150.000)", () => {
    expect(oportunidadT(37500, 150000, 0.25)).toBe(0);
    expect(estadoZona(37500, 150000, 0.25)).toBe("Defender");
  });
  it("una tonelada por debajo → Atacar", () => {
    expect(estadoZona(37499, 150000, 0.25)).toBe("Atacar");
    expect(oportunidadT(37499, 150000, 0.25)).toBeCloseTo(1, 6);
  });
});

describe("QA · validación del login (cliente y servidor)", () => {
  it("vacío → mensajes por campo", () => {
    const v = validarLogin("", "");
    expect(v.ok).toBe(false);
    expect(v.errores.email).toBe("Escribe tu correo.");
    expect(v.errores.password).toBe("Escribe tu contraseña.");
  });
  it("correo mal escrito y contraseña corta", () => {
    const v = validarLogin("admin@ultracem", "123");
    expect(v.errores.email).toMatch(/Revisa el correo/);
    expect(v.errores.password).toMatch(/entre 6 y 128/);
  });
  it("normaliza el correo (espacios y mayúsculas)", () => {
    const v = validarLogin("  Admin@Ultracem.com ", "secreto1");
    expect(v.ok).toBe(true);
    expect(v.email).toBe("admin@ultracem.com");
  });
  it("valores no texto (envío manipulado) → error", () => {
    expect(validarLogin(null, undefined).ok).toBe(false);
  });
});

describe("QA · bordes de la validación de metas (A5)", () => {
  it.each([
    ["0,1", "1"],
    ["100", "500"],
    ["100,00", "50"],
    [" 23,5 % ", "50"],
    ["23.56", "50"],
  ])("acepta participación %s y clientes %s", (p, c) => {
    expect(validarMeta(p, c).ok).toBe(true);
  });
  it.each([
    ["0,09", "50"],
    ["100,01", "50"],
    ["1e2", "50"],
    ["-5", "50"],
    ["20", "0"],
    ["20", "501"],
    ["20", "-1"],
    ["20", "2.5"],
    ["20", ""],
  ])("rechaza participación %s y clientes %s", (p, c) => {
    expect(validarMeta(p, c).ok).toBe(false);
  });
  it("23,56 % se guarda como 0,2356", () => {
    const v = validarMeta("23,56", "50");
    expect(v.ok && v.valor.participacionObjetivo).toBe(0.2356);
  });
});
