import { describe, expect, it } from "vitest";
import { intensidadMapa } from "./mapa";
import { semaforoParticipacion } from "./participacion";

describe("intensidad del mapa de calor (D-29)", () => {
  it("usa el mismo semáforo y crece con la distancia al objetivo", () => {
    // Participación nacional del PRD 7,83 % frente a objetivo 10 %: 78 % del objetivo → rojo suave.
    expect(semaforoParticipacion(0.0783, 0.1)).toBe("rojo");
    const rojoSuave = intensidadMapa(0.0783, 0.1, "rojo");
    const rojoFuerte = intensidadMapa(0.03, 0.1, "rojo");
    expect(rojoFuerte).toBeGreaterThan(rojoSuave);
    expect(rojoFuerte).toBe(1);
    expect(intensidadMapa(0.1, 0.1, "verde")).toBe(0.45);
    expect(intensidadMapa(0.13, 0.1, "verde")).toBe(1);
    expect(intensidadMapa(0.08, 0.1, "amarillo")).toBe(1);
  });
  it("sin dato u objetivo inválido queda en la intensidad mínima", () => {
    expect(intensidadMapa(null, 0.1, "sin_dato")).toBe(0.45);
    expect(intensidadMapa(0.05, 0, "rojo")).toBe(0.45);
  });
});
