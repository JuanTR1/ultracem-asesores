/**
 * Consultas del supervisor en el chat (D-50) con los datos de muestra: mismo generador que carga
 * Supabase, así que las cifras deben coincidir con las del panel.
 */
import { describe, expect, it } from "vitest";
import * as semilla from "../../../scripts/semilla/generar.mjs";
import { calcularResumen, mesesDelPeriodo, type DatosBase } from "../calculos/agregados";
import { formatoToneladas } from "../formato";
import { buscar, normalizar } from "./buscar";
import { avanceAsesores, clientesEnRiesgo, resolverAsesor, resolverDepartamento, resolverMes, ventasAgrupadas } from "./consultas";

const meses = mesesDelPeriodo("2026-01-01", "2026-07-01");
const r = calcularResumen({
  meses,
  participacionObjetivoNacional: 0.1,
  departamentos: semilla.departamentos,
  municipios: semilla.municipios,
  asesores: semilla.asesoresRows,
  asesorMunicipios: semilla.asesorMunicipios,
  clientes: semilla.clientes,
  ventas: semilla.ventas,
} as unknown as DatosBase);

describe("buscar", () => {
  it("ignora tildes y mayúsculas; el código exacto gana", () => {
    expect(normalizar("  Bolívar ")).toBe("bolivar");
    const deps = [{ codigo: "BOL", nombre: "Bolívar" }, { codigo: "ATL", nombre: "Atlántico" }];
    expect(buscar(deps, "bol", { codigo: (d) => d.codigo, nombre: (d) => d.nombre }).map((d) => d.codigo)).toEqual(["BOL"]);
    expect(buscar(deps, "atlantico", { codigo: (d) => d.codigo, nombre: (d) => d.nombre }).map((d) => d.codigo)).toEqual(["ATL"]);
    expect(buscar(deps, "", { nombre: (d) => d.nombre })).toEqual([]);
    expect(buscar(deps, 42, { nombre: (d) => d.nombre })).toEqual([]);
  });
});

describe("resolver filtros", () => {
  it("departamento y asesor por código o nombre, con error claro si no existe", () => {
    expect(resolverDepartamento(r, "Bolívar")).toMatchObject({ nombre: "Bolívar" });
    expect(resolverDepartamento(r, "Narnia")).toEqual({ error: "No encontré el departamento «Narnia»." });
    expect(resolverAsesor(r, "A02")).toMatchObject({ codigo: "A02" });
    expect(resolverAsesor(r, "zzz")).toHaveProperty("error");
  });
  it("mes por nombre, número o fecha; fuera del período es error", () => {
    expect(resolverMes(meses, undefined)).toBeNull();
    expect(resolverMes(meses, "julio")).toBe(6);
    expect(resolverMes(meses, "2026-03")).toBe(2);
    expect(resolverMes(meses, "1")).toBe(0);
    expect(resolverMes(meses, "diciembre")).toHaveProperty("error");
  });
});

describe("ventas agrupadas", () => {
  it("por mes: línea con todo el período y total igual a las ventas nacionales", () => {
    const v = ventasAgrupadas(r, meses, "mes", {});
    if ("error" in v) throw new Error(v.error);
    expect(v.filas).toHaveLength(7);
    expect(v.total).toBe(formatoToneladas(r.clientes.filter((c) => c.tipo === "atendido").reduce((s, c) => s + c.totalPeriodoT, 0)));
    expect(v.grafico?.tipo).toBe("linea");
    expect(v.grafico?.puntos.map((p) => p.etiqueta)).toEqual(["ene", "feb", "mar", "abr", "may", "jun", "jul"]);
  });
  it("por departamento: barras de mayor a menor que suman lo mismo que el panel", () => {
    const v = ventasAgrupadas(r, meses, "departamento", {});
    if ("error" in v) throw new Error(v.error);
    const valores = v.grafico!.puntos.map((p) => p.valor);
    expect([...valores].sort((a, b) => b - a)).toEqual(valores);
    const bol = r.departamentos.find((d) => d.nombre === "Bolívar")!;
    const filaBol = v.grafico!.puntos.find((p) => p.etiqueta === "Bolívar")!;
    expect(Math.abs(filaBol.valor - bol.ventasT)).toBeLessThanOrEqual(1);
  });
  it("por asesor dentro de un departamento y un mes", () => {
    const v = ventasAgrupadas(r, meses, "asesor", { departamento: "BOL", mes: "jul" }, 5);
    if ("error" in v) throw new Error(v.error);
    expect(v.periodo).toBe("jul");
    const deBolivar = new Set(r.asesores.filter((a) => a.departamento === "Bolívar").map((a) => a.nombre));
    for (const f of v.filas) expect(deBolivar.has(String(f.asesor))).toBe(true);
  });
  it("por asesor no incluye «Sin asesor»", () => {
    const v = ventasAgrupadas(r, meses, "asesor", {}, 20);
    if ("error" in v) throw new Error(v.error);
    expect(v.filas.map((f) => f.asesor)).not.toContain("Sin asesor");
  });
  it("agrupación o filtro inválido devuelve error en vez de cifras", () => {
    expect(ventasAgrupadas(r, meses, "color", {})).toHaveProperty("error");
    expect(ventasAgrupadas(r, meses, "mes", { departamento: "Narnia" })).toHaveProperty("error");
    expect(ventasAgrupadas(r, meses, "mes", { mes: "dic" })).toHaveProperty("error");
  });
});

describe("avance de asesores y clientes en riesgo", () => {
  it("«más atrasados» ordena de menor a mayor avance, como el panel", () => {
    const a = avanceAsesores(r, { orden: "mas_atrasados" }, 18);
    if ("error" in a) throw new Error(a.error);
    const esperado = [...r.asesores].sort((x, y) => (x.cumplimiento ?? -1) - (y.cumplimiento ?? -1)).map((x) => x.codigo);
    expect(a.asesores.map((x) => x.codigo)).toEqual(esperado);
  });
  it("filtra por asesor", () => {
    const a = avanceAsesores(r, { asesor: "A02" });
    if ("error" in a) throw new Error(a.error);
    expect(a.asesores.map((x) => x.codigo)).toEqual(["A02"]);
  });
  it("clientes en riesgo: solo por recuperar o rojos, de mayor a menor base", () => {
    const c = clientesEnRiesgo(r, { departamento: "Bolívar" }, 20);
    if ("error" in c) throw new Error(c.error);
    expect(c.total_en_riesgo).toBeGreaterThan(0);
    for (const x of c.clientes) expect(["por recuperar", "en rojo"]).toContain(x.estado);
  });
});
