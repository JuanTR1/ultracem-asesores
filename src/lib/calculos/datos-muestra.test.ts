/**
 * CA-2.2 con los datos de muestra: usa el mismo generador que carga Supabase
 * (scripts/semilla/generar.mjs), así que las cifras son las de la BD.
 */
import { describe, expect, it } from "vitest";
import * as semilla from "../../../scripts/semilla/generar.mjs";
import { formatoPorcentaje } from "../formato";
import { calcularResumen, mesesDelPeriodo, ordenarMunicipios, ordenarPorAvance, ordenarPorBrecha, ordenarPorOportunidad, type DatosBase } from "./agregados";

const datos = {
  meses: mesesDelPeriodo("2026-01-01", "2026-07-01"),
  participacionObjetivoNacional: 0.1,
  departamentos: semilla.departamentos,
  municipios: semilla.municipios,
  asesores: semilla.asesoresRows,
  asesorMunicipios: semilla.asesorMunicipios,
  clientes: semilla.clientes,
  ventas: semilla.ventas,
} as unknown as DatosBase;

const r = calcularResumen(datos);
const depto = (nombre: string) => r.departamentos.find((d) => d.nombre === nombre)!;

describe("cifras nacionales desde los datos de muestra", () => {
  it("mercado 4.653.177 t y ventas 364.322 t", () => {
    expect(Math.round(r.nacional.mercadoT)).toBe(4653177);
    expect(Math.abs(r.nacional.ventasT - 364322)).toBeLessThanOrEqual(1);
  });
  it("participación 7,83 %, oportunidad ≈ 100.996 t, aporte ≈ 5.611 t, semáforo rojo", () => {
    expect(formatoPorcentaje(r.nacional.participacion)).toBe("7,83 %");
    expect(Math.abs(r.nacional.oportunidadT - 100996)).toBeLessThanOrEqual(1);
    expect(r.nacional.numeroAsesores).toBe(18);
    expect(Math.abs(r.nacional.aportePorAsesorT! - 5611)).toBeLessThanOrEqual(1);
    expect(r.nacional.semaforo).toBe("rojo");
  });
});

describe("asesores", () => {
  it("7 por debajo del 100 %: 3 en riesgo y 4 críticos", () => {
    const n = (e: string) => r.asesores.filter((a) => a.estado === e).length;
    expect(n("en_riesgo")).toBe(3);
    expect(n("critico")).toBe(4);
    expect(n("cumple")).toBe(11);
  });
  it("suma de metas ≈ 385.000 t y metas parejas (±30 % de la media)", () => {
    const total = r.asesores.reduce((s, a) => s + a.metaT, 0);
    expect(Math.abs(total / 385000 - 1)).toBeLessThan(0.01);
    const media = total / r.asesores.length;
    expect(r.asesores.every((a) => Math.abs(a.metaT / media - 1) <= 0.3)).toBe(true);
  });
  it("orden por avance: el primero es el de menor cumplimiento; ranking por brecha: el de mayor brecha", () => {
    const porAvance = ordenarPorAvance(r.asesores);
    expect(porAvance[0].cumplimiento).toBe(Math.min(...r.asesores.map((a) => a.cumplimiento!)));
    const porBrecha = ordenarPorBrecha(r.asesores);
    expect(porBrecha[0].brechaT).toBe(Math.max(...r.asesores.map((a) => a.brechaT)));
  });
  it("cada asesor tiene clientes en los 4 estados y potenciales", () => {
    for (const a of r.asesores) {
      expect(a.activos).toBeGreaterThan(0);
      expect(a.nuevos).toBeGreaterThan(0);
      expect(a.recuperados).toBeGreaterThan(0);
      expect(a.porRecuperar).toBeGreaterThan(0);
      expect(a.potenciales).toBeGreaterThan(0);
    }
  });
});

describe("departamentos", () => {
  it("Cesar → Defender con faltante 0 y verde; Bolívar → Atacar y rojo", () => {
    expect(depto("Cesar").estado).toBe("Defender");
    expect(depto("Cesar").oportunidadT).toBe(0);
    expect(depto("Cesar").semaforo).toBe("verde");
    expect(depto("Bolívar").estado).toBe("Atacar");
    expect(depto("Bolívar").semaforo).toBe("rojo");
  });
  it("Atlántico marcado «por confirmar» y Bolívar con alerta de concentración (Cartagena > 65 %)", () => {
    expect(depto("Atlántico").participacion_por_confirmar).toBe(true);
    expect(depto("Bolívar").alertaConcentracion).toBe(true);
    expect(depto("Córdoba").alertaConcentracion).toBe(false);
  });
  it("orden por oportunidad de mayor a menor", () => {
    const zonas = ordenarPorOportunidad(r.departamentos.filter((d) => d.zona_comercial));
    for (let i = 1; i < zonas.length; i++) expect(zonas[i - 1].oportunidadT).toBeGreaterThanOrEqual(zonas[i].oportunidadT);
  });
  it("Bolívar: Mompox (potencial medio) va antes que San Juan Nepomuceno (bajo) con la misma oportunidad", () => {
    const orden = ordenarMunicipios(r.municipios.filter((m) => m.departamento === "Bolívar")).map((m) => m.nombre);
    expect(orden.indexOf("Mompox")).toBeLessThan(orden.indexOf("San Juan Nepomuceno"));
    expect(orden[0]).toBe("Arjona");
  });
  it("Bolívar tiene municipios sin compra (prioridad 1)", () => {
    expect(depto("Bolívar").municipiosSinCompra).toBeGreaterThan(0);
    const sinCompra = r.municipios.filter((m) => m.departamento === "Bolívar" && m.motivo === "sin_compra");
    expect(sinCompra.length).toBe(depto("Bolívar").municipiosSinCompra);
  });
});

describe("clientes: datos que pueden faltar (la IA no debe inventarlos)", () => {
  it("hay potenciales sin tamaño y clientes sin teléfono", () => {
    expect(r.clientes.some((c) => c.tipo === "potencial" && c.tamano_estimado_t === null)).toBe(true);
    expect(r.clientes.some((c) => c.telefono === null)).toBe(true);
  });
  it("hay clientes de los tres colores", () => {
    const colores = new Set(r.clientes.map((c) => c.color));
    expect(colores.has("verde") && colores.has("amarillo") && colores.has("rojo") && colores.has(null)).toBe(true);
  });
});
