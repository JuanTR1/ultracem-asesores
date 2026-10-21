import { describe, expect, it } from "vitest";
import { formatoPorcentaje } from "../formato";
import {
  aportePorAsesor,
  estadoZona,
  oportunidadT,
  participacion,
  resumenParticipacion,
  semaforoParticipacion,
} from "./participacion";

// Cifras del PRD §01 (canal distribución, ene–jul 2026)
const MERCADO = 4653177;
const VENTAS = 364322;
const OBJETIVO = 0.1;

describe("participación nacional con las cifras del PRD (CA-2.2)", () => {
  it("7,83 % de participación", () => {
    expect(formatoPorcentaje(participacion(VENTAS, MERCADO))).toBe("7,83 %");
  });
  it("oportunidad ≈ 100.996 t (objetivo 10 % = 465.318 t)", () => {
    const r = resumenParticipacion(VENTAS, MERCADO, OBJETIVO);
    expect(Math.round(r.objetivoT)).toBe(465318);
    expect(Math.abs(r.oportunidadT - 100996)).toBeLessThanOrEqual(1);
    expect(r.estado).toBe("Atacar");
    expect(r.semaforo).toBe("rojo");
  });
  it("aporte esperado ≈ 5.611 t por asesor (18 asesores)", () => {
    const a = aportePorAsesor(oportunidadT(VENTAS, MERCADO, OBJETIVO), 18)!;
    expect(Math.abs(a - 5611)).toBeLessThanOrEqual(1);
  });
  it("sin mercado no hay participación", () => {
    expect(participacion(10, 0)).toBeNull();
    expect(aportePorAsesor(100, 0)).toBeNull();
  });
});

describe("semáforo nacional (CA-2.3, cortes del PRD)", () => {
  it.each([
    [0.1, "verde"],
    [0.12, "verde"],
    [0.0999, "amarillo"],
    [0.08, "amarillo"],
    [0.0799, "rojo"],
    [VENTAS / MERCADO, "rojo"],
  ])("participación %s → %s", (p, color) => {
    expect(semaforoParticipacion(p, OBJETIVO)).toBe(color);
  });
  it("sin dato → gris", () => {
    expect(semaforoParticipacion(null, OBJETIVO)).toBe("sin_dato");
  });
});

describe("zonas: Atacar / Defender (CA-2.4)", () => {
  it("Cesar 25 % con objetivo 25 % → Defender, oportunidad 0, verde", () => {
    const r = resumenParticipacion(37500, 150000, 0.25);
    expect(r.estado).toBe("Defender");
    expect(r.oportunidadT).toBe(0);
    expect(r.semaforo).toBe("verde");
  });
  it("Bolívar 15 % con objetivo 25 % → Atacar, rojo", () => {
    const r = resumenParticipacion(63000, 420000, 0.25);
    expect(r.estado).toBe("Atacar");
    expect(r.semaforo).toBe("rojo");
    expect(r.oportunidadT).toBeCloseTo(42000, 6);
  });
  it("Magdalena 28 % → Defender (supera el objetivo)", () => {
    expect(estadoZona(44800, 160000, 0.25)).toBe("Defender");
  });
  it("Atlántico 20 % → amarillo (≥ 80 % del objetivo)", () => {
    expect(semaforoParticipacion(0.2, 0.25)).toBe("amarillo");
  });
});
