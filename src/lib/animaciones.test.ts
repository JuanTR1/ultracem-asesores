import { describe, expect, it } from "vitest";
import { acotar, alturaColumna, digitosOdometro, muroSemana, avanceMision, dashAnillo, desacelera, nombreCorto, posicionCamion, siguienteVarianteMision } from "./animaciones";

describe("animaciones de obra (D-39)", () => {
  it("la variante de misión nunca repite la anterior y cubre las 4", () => {
    for (let ant = 0; ant < 4; ant++) {
      const vistas = new Set([0, 0.3, 0.5, 0.7, 0.99].map((z) => siguienteVarianteMision(ant, z)));
      expect(vistas.has(ant)).toBe(false);
      expect(vistas.size).toBe(3);
    }
    expect(siguienteVarianteMision(null, 0.99)).toBe(3);
    expect(siguienteVarianteMision(null, 0)).toBe(0);
  });
  it("avance de la tarea del día de 2/5 a 3/5 = 40 % → 60 %; no pasa de 100", () => {
    expect(avanceMision(2, 5)).toEqual({ desde: 40, hasta: 60 });
    expect(avanceMision(4, 4)).toEqual({ desde: 100, hasta: 100 });
    expect(avanceMision(0, 0)).toEqual({ desde: 0, hasta: 0 });
  });
  it("el camión se detiene exactamente en el % nuevo", () => {
    expect(posicionCamion(60, 250)).toBe(150);
    expect(posicionCamion(140, 250)).toBe(250);
    expect(posicionCamion(-5, 250)).toBe(0);
  });
  it("anillo y desaceleración", () => {
    expect(dashAnillo(0.5, 100)).toBe(50);
    expect(dashAnillo(1.3, 100)).toBe(0);
    expect(dashAnillo(null, 100)).toBe(100);
    expect(desacelera(0)).toBe(0);
    expect(desacelera(1)).toBe(1);
    expect(acotar(Number.NaN)).toBe(0);
  });
  it("columna de cumplimiento: 100 % = altura de la meta, tope 120 %", () => {
    expect(alturaColumna(1, 100)).toBe(100);
    expect(alturaColumna(0.48, 100)).toBe(48);
    expect(alturaColumna(1.5, 100)).toBe(120);
    expect(alturaColumna(null, 100)).toBe(0);
  });
  it("nombre corto para el podio", () => {
    expect(nombreCorto("Natalia Herrera")).toBe("Natalia H.");
    expect(nombreCorto("Óscar")).toBe("Óscar");
  });
});


describe("muro de la semana (#12, D-49)", () => {
  // Semana del lunes 19 al viernes 23 de octubre de 2026; sábado 24.
  const semana = ["2026-10-19", "2026-10-20", "2026-10-21", "2026-10-22", "2026-10-23"];
  const anterior = ["2026-10-12", "2026-10-13", "2026-10-14", "2026-10-15", "2026-10-16"];
  it("cada día hábil con actividad pone su ladrillo; los días que vienen quedan en blanco", () => {
    const m = muroSemana(["2026-10-19", "2026-10-20"], "2026-10-21");
    expect(m.dias.map((d) => `${d.letra}${d.ladrillo ? 1 : 0}${d.futuro ? "f" : ""}`).join(" ")).toBe("L1 M1 X0 J0f V0f");
    expect(m.texto).toBe("Semana: 2 de 5");
  });
  it("5 de 5: semana completa; el sábado es un ladrillo dorado de bonus", () => {
    expect(muroSemana(semana, "2026-10-23")).toMatchObject({ completa: true, texto: "¡Semana completa!" });
    expect(muroSemana([...semana, "2026-10-24"], "2026-10-24")).toMatchObject({ bonus: true, texto: "¡Semana completa! + bonus de sábado" });
    expect(muroSemana(["2026-10-19", "2026-10-24"], "2026-10-24").texto).toBe("Semana: 1 de 5 + bonus de sábado");
  });
  it("las semanas completas seguidas de la racha actual se cuentan como muros", () => {
    expect(muroSemana([...anterior, "2026-10-19"], "2026-10-20").muros).toBe(1);
    expect(muroSemana([...anterior, "2026-10-19"], "2026-10-19")).toMatchObject({ muros: 1, nuevo: true });
    // Si falta un día hábil ya pasado de esta semana, la racha se cortó: no hay muros (nada se derrumba).
    expect(muroSemana([...anterior, "2026-10-20"], "2026-10-21").muros).toBe(0);
    // El domingo pertenece a la semana que terminó.
    expect(muroSemana(semana, "2026-10-25")).toMatchObject({ completa: true });
  });
  it("sin actividad: 0 de 5, sin regaño", () => {
    expect(muroSemana([], "2026-10-21")).toMatchObject({ colocados: 0, muros: 0, texto: "Semana: 0 de 5" });
  });
});

describe("odómetro (#13)", () => {
  it("separa los miles con punto", () => {
    expect(digitosOdometro(10500)).toEqual(["1", "0", ".", "5", "0", "0"]);
    expect(digitosOdometro(980)).toEqual(["9", "8", "0"]);
    expect(digitosOdometro(-5)).toEqual(["0"]);
  });
});
