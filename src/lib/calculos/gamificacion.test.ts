import { describe, expect, it } from "vitest";
import { estadoCemi, eventosAlMarcar, esResultadoValido, nivelDe, racha, totalPuntos } from "./gamificacion";

const NIVELES = [
  { orden: 1, nombre: "Asesor en formación", puntos_min: 0, premio_simbolico: "Insignia de bienvenida" },
  { orden: 2, nombre: "Asesor junior", puntos_min: 200, premio_simbolico: "Insignia «Primeros pasos»" },
  { orden: 3, nombre: "Asesor consolidado", puntos_min: 400, premio_simbolico: "Insignia «Ritmo constante»" },
  { orden: 4, nombre: "Asesor senior", puntos_min: 600, premio_simbolico: "Insignia «Referente»" },
  { orden: 5, nombre: "Asesor élite", puntos_min: 800, premio_simbolico: "Insignia «Élite»" },
];

describe("puntos (D-08)", () => {
  it("marcar hecha suma 10; con «cliente nuevo» suma 60", () => {
    expect(totalPuntos(eventosAlMarcar(null))).toBe(10);
    expect(totalPuntos(eventosAlMarcar("nuevo"))).toBe(60);
    expect(totalPuntos(eventosAlMarcar("recuperado"))).toBe(40);
    expect(totalPuntos(eventosAlMarcar("subir_pedido"))).toBe(30);
    expect(totalPuntos(eventosAlMarcar("municipio_nuevo"))).toBe(50);
  });
  it("solo acepta resultados permitidos", () => {
    expect(esResultadoValido("nuevo")).toBe(true);
    expect(esResultadoValido("sugerencia_hecha")).toBe(false);
    expect(esResultadoValido("dinero")).toBe(false);
    expect(esResultadoValido(null)).toBe(false);
  });
});

describe("niveles (CA-6.1)", () => {
  it("190 puntos → Asesor en formación, faltan 10 para Asesor junior", () => {
    const n = nivelDe(190, NIVELES)!;
    expect(n.actual.nombre).toBe("Asesor en formación");
    expect(n.siguiente?.nombre).toBe("Asesor junior");
    expect(n.faltan).toBe(10);
  });
  it("190 + 60 = 250 → Asesor junior con premio «Primeros pasos»", () => {
    const n = nivelDe(250, NIVELES)!;
    expect(n.actual.nombre).toBe("Asesor junior");
    expect(n.actual.premio_simbolico).toContain("Primeros pasos");
    expect(n.faltan).toBe(150);
  });
  it("800+ → Asesor élite, sin siguiente", () => {
    const n = nivelDe(820, NIVELES)!;
    expect(n.actual.nombre).toBe("Asesor élite");
    expect(n.siguiente).toBeNull();
    expect(n.faltan).toBeNull();
  });
});

describe("racha lun–vie, sábado suma sin romper (CA-6.3)", () => {
  // Semana de octubre 2026: vie 16, sáb 17, dom 18, lun 19, mar 20.
  it("vie + sáb sin actividad + lun = 2", () => {
    expect(racha(["2026-10-16", "2026-10-19"], "2026-10-19")).toBe(2);
  });
  it("vie + sáb + lun = 3", () => {
    expect(racha(["2026-10-16", "2026-10-17", "2026-10-19"], "2026-10-19")).toBe(3);
  });
  it("vie con actividad y lun sin actividad (ya es martes) = 0", () => {
    expect(racha(["2026-10-16"], "2026-10-20")).toBe(0);
  });
  it("hoy sin actividad todavía no rompe la racha", () => {
    expect(racha(["2026-10-16", "2026-10-19"], "2026-10-20")).toBe(2);
  });
  it("sin actividad = 0", () => {
    expect(racha([], "2026-10-20")).toBe(0);
  });
});

describe("estado de Cemi (CA-6.4)", () => {
  it.each([
    [0, 5, "descansando"],
    [1, 5, "atento"],
    [2, 5, "contento"],
    [3, 5, "contento"],
    [4, 5, "feliz"],
    [5, 5, "cumplida"],
    [0, 0, "descansando"],
  ])("%s de %s → %s", (h, t, e) => {
    expect(estadoCemi(h, t)).toBe(e);
  });
});
