import { describe, expect, it } from "vitest";
import { esTipoMision, estadoCemi, eventosMision, nivelDe, puntosMision, racha, totalPuntos } from "./gamificacion";

const NIVELES = [
  { orden: 1, nombre: "Asesor en formación", puntos_min: 0, premio_simbolico: "Insignia de bienvenida" },
  { orden: 2, nombre: "Asesor junior", puntos_min: 1000, premio_simbolico: "Insignia «Primeros pasos»" },
  { orden: 3, nombre: "Asesor consolidado", puntos_min: 3000, premio_simbolico: "Insignia «Ritmo constante»" },
  { orden: 4, nombre: "Asesor senior", puntos_min: 6000, premio_simbolico: "Insignia «Referente»" },
  { orden: 5, nombre: "Asesor élite", puntos_min: 10000, premio_simbolico: "Insignia «Élite»" },
];

describe("puntos (D-08)", () => {
  it("D-37: los puntos salen del tipo de misión (10 + bono), no del asesor", () => {
    expect(puntosMision("recuperar")).toBe(60);
    expect(puntosMision("nuevo")).toBe(60);
    expect(puntosMision("municipio_sin_compra")).toBe(50);
    expect(puntosMision("subir_pedido")).toBe(30);
    expect(eventosMision("recuperar")).toEqual([
      { accion: "sugerencia_hecha", puntos: 10 },
      { accion: "recuperado", puntos: 50 },
    ]);
  });
  it("solo acepta tipos de misión conocidos", () => {
    expect(esTipoMision("recuperar")).toBe(true);
    expect(esTipoMision("recuperado")).toBe(false);
    expect(esTipoMision("toString")).toBe(false);
    expect(esTipoMision(null)).toBe(false);
  });
});

describe("niveles recalibrados por puntos acumulados (CA-6.1, B14)", () => {
  it("950 puntos → Asesor en formación, faltan 50 para Asesor junior", () => {
    const n = nivelDe(950, NIVELES)!;
    expect(n.actual.nombre).toBe("Asesor en formación");
    expect(n.siguiente?.nombre).toBe("Asesor junior");
    expect(n.faltan).toBe(50);
  });
  it("demo: Carlos en 2.980 (junior, faltan 20) + misión «recuperar» o «nuevo» (60) = 3.040 → Asesor consolidado", () => {
    const antes = nivelDe(2980, NIVELES)!;
    expect(antes.actual.nombre).toBe("Asesor junior");
    expect(antes.faltan).toBe(20);
    expect(puntosMision("recuperar")).toBe(totalPuntos(eventosMision("nuevo")));
    const n = nivelDe(2980 + puntosMision("recuperar"), NIVELES)!;
    expect(n.actual.nombre).toBe("Asesor consolidado");
    expect(n.actual.premio_simbolico).toContain("Ritmo constante");
    expect(n.faltan).toBe(2960);
  });
  it("umbrales exactos 1.000 · 3.000 · 6.000 · 10.000", () => {
    expect([999, 1000, 2999, 3000, 5999, 6000, 9999, 10000].map((p) => nivelDe(p, NIVELES)!.actual.orden)).toEqual([1, 2, 2, 3, 3, 4, 4, 5]);
  });
  it("10.000+ → Asesor élite, sin siguiente", () => {
    const n = nivelDe(10500, NIVELES)!;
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
