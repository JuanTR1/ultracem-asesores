import { describe, expect, it } from "vitest";
import {
  calcularRanking,
  enRango,
  fechaBogota,
  lunesDeSemana,
  lunesValido,
  posicionDeAsesor,
  rangoSemana,
  semanaCerrada,
  semanasRecientes,
  validarAsignacion,
  type AsesorRanking,
} from "./ranking";

// Semana del lunes 19 al sábado 24 de octubre de 2026 (Bogotá = UTC−5).
const R = rangoSemana("2026-10-19");

describe("semana en hora de Bogotá", () => {
  it("rango: lunes 00:00 Bogotá (05:00 UTC) a domingo 00:00 Bogotá, excluido", () => {
    expect(R).toEqual({ lunes: "2026-10-19", sabado: "2026-10-24", desde: "2026-10-19T05:00:00.000Z", hasta: "2026-10-25T05:00:00.000Z" });
  });
  it.each([
    ["2026-10-19T05:00:00.000Z", true], // lunes 00:00 Bogotá
    ["2026-10-19T04:59:59.000Z", false], // domingo 18, 23:59:59 Bogotá
    ["2026-10-25T04:59:59.999Z", true], // sábado 24, 23:59:59 Bogotá
    ["2026-10-25T05:00:00.000Z", false], // domingo 25, 00:00 Bogotá
    ["2026-10-25T18:00:00.000Z", false], // domingo a mediodía
  ])("%s dentro de la semana → %s", (t, esperado) => {
    expect(enRango(t, R)).toBe(esperado);
  });
  it("el domingo pertenece a la semana que acaba de terminar; el lunes empieza otra", () => {
    expect(lunesDeSemana("2026-10-25")).toBe("2026-10-19");
    expect(lunesDeSemana("2026-10-24")).toBe("2026-10-19");
    expect(lunesDeSemana("2026-10-26")).toBe("2026-10-26");
  });
  it("cambio de mes y de año", () => {
    expect(lunesDeSemana("2026-10-01")).toBe("2026-09-28");
    expect(rangoSemana("2026-09-28").sabado).toBe("2026-10-03");
    expect(lunesDeSemana("2027-01-02")).toBe("2026-12-28");
  });
  it("fecha de Bogotá de un instante (antes de las 05:00 UTC sigue siendo el día anterior)", () => {
    expect(fechaBogota(new Date("2026-10-25T04:30:00Z"))).toBe("2026-10-24");
    expect(fechaBogota(new Date("2026-10-25T05:30:00Z"))).toBe("2026-10-25");
  });
  it("semana cerrada solo después del sábado 23:59:59 de Bogotá", () => {
    expect(semanaCerrada("2026-10-19", new Date("2026-10-25T04:59:59Z"))).toBe(false);
    expect(semanaCerrada("2026-10-19", new Date("2026-10-25T05:00:00Z"))).toBe(true);
  });
  it("semanas recientes: la actual y las anteriores; en domingo la «actual» ya está cerrada", () => {
    const s = semanasRecientes(new Date("2026-10-25T15:00:00Z"), 2);
    expect(s).toEqual(["2026-10-19", "2026-10-12", "2026-10-05"]);
  });
  it("solo acepta lunes válidos", () => {
    expect(lunesValido("2026-10-19")).toBe("2026-10-19");
    expect(lunesValido("2026-10-20")).toBeNull();
    expect(lunesValido("2026-02-30")).toBeNull();
    expect(lunesValido("x")).toBeNull();
    expect(lunesValido(undefined)).toBeNull();
  });
});

const dep = (id: string) => ({ id, nombre: id });
const as = (id: string, d = "BOL", nombre = id): AsesorRanking => ({ id, nombre, departamento_id: d });
const hecha = (asesor_id: string, cuando: string) => ({ asesor_id, cuando });

describe("cálculo del ranking", () => {
  const asesores = [as("a"), as("b"), as("c"), as("d"), as("x", "MAG"), as("y", "MAG")];
  const base = { rango: R, departamentos: [dep("BOL"), dep("MAG")], asesores };

  it("ordena por tareas realizadas en la semana; fuera de la semana no cuenta", () => {
    const r = calcularRanking({
      ...base,
      realizadas: [
        hecha("a", "2026-10-20T15:00:00Z"),
        hecha("b", "2026-10-20T15:00:00Z"),
        hecha("b", "2026-10-21T15:00:00Z"),
        hecha("c", "2026-10-25T15:00:00Z"), // domingo: no cuenta
        hecha("c", "2026-10-18T15:00:00Z"), // semana anterior
      ],
      puntos: [],
    });
    const bol = r.find((x) => x.departamento.id === "BOL")!;
    expect(bol.filas.map((f) => [f.asesor_id, f.tareas, f.puesto])).toEqual([
      ["b", 2, 1],
      ["a", 1, 2],
      ["c", 0, 3],
      ["d", 0, 4],
    ]);
  });
  it("desempate 1: más puntos de la semana (solo lunes–sábado)", () => {
    const r = calcularRanking({
      ...base,
      realizadas: [hecha("a", "2026-10-20T15:00:00Z"), hecha("b", "2026-10-20T16:00:00Z")],
      puntos: [
        { asesor_id: "a", puntos: 10, fecha: "2026-10-20" },
        { asesor_id: "b", puntos: 10, fecha: "2026-10-20" },
        { asesor_id: "b", puntos: 50, fecha: "2026-10-21" },
        { asesor_id: "a", puntos: 999, fecha: "2026-10-25" }, // domingo: no cuenta
      ],
    })[0];
    expect(r.filas[0]).toMatchObject({ asesor_id: "b", puntos: 60, puesto: 1 });
    expect(r.filas[1]).toMatchObject({ asesor_id: "a", puntos: 10, puesto: 2 });
  });
  it("desempate 2: quien completó antes su última tarea", () => {
    const r = calcularRanking({
      ...base,
      realizadas: [hecha("a", "2026-10-22T20:00:00Z"), hecha("b", "2026-10-22T14:00:00Z")],
      puntos: [
        { asesor_id: "a", puntos: 10, fecha: "2026-10-22" },
        { asesor_id: "b", puntos: 10, fecha: "2026-10-22" },
      ],
    })[0];
    expect(r.filas.map((f) => f.asesor_id).slice(0, 2)).toEqual(["b", "a"]);
  });
  it("departamento con menos de 3 asesores: sin ranking", () => {
    const r = calcularRanking({ ...base, realizadas: [hecha("x", "2026-10-20T15:00:00Z")], puntos: [] });
    const mag = r.find((x) => x.departamento.id === "MAG")!;
    expect(mag.valido).toBe(false);
    expect(mag.asesores).toBe(2);
    expect(r.find((x) => x.departamento.id === "BOL")!.valido).toBe(true);
  });
});

describe("lo que recibe la vista del asesor", () => {
  const r = calcularRanking({
    rango: R,
    departamentos: [dep("BOL"), dep("MAG")],
    asesores: [as("a", "BOL", "Ana"), as("b", "BOL", "Beto"), as("c", "BOL", "Caro"), as("x", "MAG", "Xavi"), as("y", "MAG", "Yuli")],
    realizadas: [hecha("b", "2026-10-20T15:00:00Z"), hecha("b", "2026-10-21T15:00:00Z"), hecha("a", "2026-10-20T15:00:00Z")],
    puntos: [{ asesor_id: "b", puntos: 777, fecha: "2026-10-21" }],
  });
  it("solo su departamento, si hay ranking, su puesto y sus tareas: ningún dato de otros", () => {
    const p = posicionDeAsesor(r, "a")!;
    expect(p).toEqual({ departamento: "BOL", valido: true, puesto: 2, tareas: 1 });
    expect(Object.keys(p).sort()).toEqual(["departamento", "puesto", "tareas", "valido"]);
    const texto = JSON.stringify(p);
    for (const ajeno of ["Beto", "Caro", "777", "Xavi", '"b"', '"c"']) expect(texto).not.toContain(ajeno);
  });
  it("departamento sin ranking: sin puesto", () => {
    expect(posicionDeAsesor(r, "x")).toEqual({ departamento: "MAG", valido: false, puesto: null, tareas: 0 });
  });
  it("asesor desconocido → null", () => {
    expect(posicionDeAsesor(r, "zzz")).toBeNull();
  });
});

describe("asignar premio", () => {
  const cerrada = new Date("2026-10-26T12:00:00Z");
  const enCurso = new Date("2026-10-23T12:00:00Z");
  it("solo el supervisor", () => {
    expect(validarAsignacion({ rol: "asesor", lunes: "2026-10-19", ahora: cerrada, puesto: 1, valido: true })).toMatch(/Solo el supervisor/);
    expect(validarAsignacion({ rol: null, lunes: "2026-10-19", ahora: cerrada, puesto: 1, valido: true })).toMatch(/Solo el supervisor/);
  });
  it("solo semanas cerradas", () => {
    expect(validarAsignacion({ rol: "admin", lunes: "2026-10-19", ahora: enCurso, puesto: 1, valido: true })).toMatch(/provisional/);
    expect(validarAsignacion({ rol: "admin", lunes: "2026-10-19", ahora: cerrada, puesto: 1, valido: true })).toBeNull();
  });
  it("sin tareas en la semana no hay premio; semanas fuera del selector no se premian (D-30)", () => {
    expect(validarAsignacion({ rol: "admin", lunes: "2026-10-19", ahora: cerrada, puesto: 1, valido: true, tareas: 0 })).toMatch(/no tuvo tareas/);
    expect(validarAsignacion({ rol: "admin", lunes: "2026-10-19", ahora: cerrada, puesto: 1, valido: true, tareas: 3 })).toBeNull();
    expect(validarAsignacion({ rol: "admin", lunes: "1999-01-04", ahora: cerrada, puesto: 1, valido: true, tareas: 3 })).toMatch(/Semana no válida/);
    expect(validarAsignacion({ rol: "admin", lunes: "2030-01-07", ahora: cerrada, puesto: 1, valido: true, tareas: 3 })).toMatch(/Semana no válida/);
  });
  it("solo top 3 de un departamento con ranking", () => {
    expect(validarAsignacion({ rol: "admin", lunes: "2026-10-19", ahora: cerrada, puesto: 4, valido: true })).toMatch(/top 3/);
    expect(validarAsignacion({ rol: "admin", lunes: "2026-10-19", ahora: cerrada, puesto: 1, valido: false })).toMatch(/menos de 3/);
    expect(validarAsignacion({ rol: "admin", lunes: null, ahora: cerrada, puesto: 1, valido: true })).toMatch(/Semana no válida/);
  });
});
