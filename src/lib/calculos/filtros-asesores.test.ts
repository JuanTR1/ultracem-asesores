import { describe, expect, it } from "vitest";
import { filtrarAsesores, leerFiltros, urlConFiltros } from "./filtros-asesores";

const lista = [
  { nombre: "Carlos Pérez", codigo: "A02", estado: "critico" as const },
  { nombre: "Óscar Ramírez", codigo: "A10", estado: "en_riesgo" as const },
  { nombre: "Laura Gómez", codigo: "A06", estado: "cumple" as const },
];

describe("filtrar asesores", () => {
  it("por nombre sin tildes ni mayúsculas, y por código", () => {
    expect(filtrarAsesores(lista, { q: "oscar", estado: null }).map((a) => a.codigo)).toEqual(["A10"]);
    expect(filtrarAsesores(lista, { q: "PEREZ", estado: null }).map((a) => a.codigo)).toEqual(["A02"]);
    expect(filtrarAsesores(lista, { q: "a06", estado: null }).map((a) => a.codigo)).toEqual(["A06"]);
  });
  it("por estado y combinado con el nombre", () => {
    expect(filtrarAsesores(lista, { q: "", estado: "en_riesgo" }).map((a) => a.codigo)).toEqual(["A10"]);
    expect(filtrarAsesores(lista, { q: "carlos", estado: "cumple" })).toEqual([]);
  });
  it("sin filtros devuelve todo", () => {
    expect(filtrarAsesores(lista, { q: "  ", estado: null })).toHaveLength(3);
  });
});

describe("leer y escribir filtros en la URL", () => {
  it("ignora un estado desconocido y recorta la búsqueda", () => {
    expect(leerFiltros({ q: "  ana ", estado: "otro" })).toEqual({ q: "ana", estado: null });
    expect(leerFiltros({ estado: "critico" })).toEqual({ q: "", estado: "critico" });
  });
  it("arma la URL solo con los parámetros con valor", () => {
    expect(urlConFiltros("/supervisor/metas", { dep: "BOL", q: "", estado: "critico" })).toBe("/supervisor/metas?dep=BOL&estado=critico");
    expect(urlConFiltros("/supervisor", { orden: null, q: "" })).toBe("/supervisor");
  });
});
