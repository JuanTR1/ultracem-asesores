import { describe, expect, it } from "vitest";
import { acotar, alturaColumna, digitosOdometro, estadoRacha, avanceMision, dashAnillo, desacelera, nombreCorto, posicionCamion, siguienteVarianteMision } from "./animaciones";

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


describe("racha como muro (#12)", () => {
  it("día 1: primer ladrillo del muro 1", () => {
    expect(estadoRacha(1)).toMatchObject({ enMuro: 1, muros: 0, nuevo: false, completo: false, texto: "Muro 1: 1 de 7 ladrillos. Uno más cada día que trabajas." });
  });
  it("día 7 y 14: semana completa", () => {
    expect(estadoRacha(7)).toMatchObject({ enMuro: 7, muros: 0, completo: true, texto: "¡Semana completa! Muro 1 terminado." });
    expect(estadoRacha(14)).toMatchObject({ enMuro: 7, muros: 1, texto: "¡Semana completa! Muro 2 terminado." });
  });
  it("día 8 y 15: muro nuevo, el número sigue", () => {
    expect(estadoRacha(8)).toMatchObject({ dias: 8, enMuro: 1, muros: 1, nuevo: true, texto: "¡Muro nuevo! Ya tienes 1 muro terminado." });
    expect(estadoRacha(15)).toMatchObject({ enMuro: 1, muros: 2, nuevo: true, texto: "¡Muro nuevo! Ya tienes 2 muros terminados." });
    expect(estadoRacha(10)).toMatchObject({ enMuro: 3, muros: 1, nuevo: false });
  });
  it("racha 0 o inválida: sin ladrillos y sin regaño", () => {
    expect(estadoRacha(0)).toMatchObject({ enMuro: 0, muros: 0 });
    expect(estadoRacha(Number.NaN).dias).toBe(0);
  });
});

describe("odómetro (#13)", () => {
  it("separa los miles con punto", () => {
    expect(digitosOdometro(10500)).toEqual(["1", "0", ".", "5", "0", "0"]);
    expect(digitosOdometro(980)).toEqual(["9", "8", "0"]);
    expect(digitosOdometro(-5)).toEqual(["0"]);
  });
});
