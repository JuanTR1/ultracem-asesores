import { describe, expect, it } from "vitest";
import { diasEntre, elegibilidadVisitaExtra, estadoVisitaExtra, MAX_VISITAS_EXTRA_DIA, PUNTOS_VISITA_EXTRA, visitasHoy } from "./visitas-extra";
import { PUNTOS } from "./gamificacion";

const HOY = "2026-10-23";
const ctx = (visitas: { cliente_id: string; fecha: string }[] = [], enTarea: string[] = []) => ({
  hoy: HOY,
  enTareaHoy: new Set(enTarea),
  visitas: visitas.map((v) => ({ ...v, estado_cliente: "rojo" })),
});

describe("visitas extra: reglas", () => {
  it("valen menos que una misión diaria", () => {
    expect(PUNTOS_VISITA_EXTRA).toBeLessThan(PUNTOS.sugerencia_hecha);
    expect(MAX_VISITAS_EXTRA_DIA).toBe(3);
  });
  it("solo clientes en riesgo, en seguimiento o potenciales", () => {
    expect(estadoVisitaExtra({ color: "rojo" })).toBe("rojo");
    expect(estadoVisitaExtra({ color: "amarillo" })).toBe("amarillo");
    expect(estadoVisitaExtra({ color: null })).toBe("potencial");
    expect(estadoVisitaExtra({ color: "verde" })).toBeNull();
    expect(elegibilidadVisitaExtra({ id: "c1", color: "verde" }, ctx())).toEqual({ ok: false, motivo: "al_dia" });
    expect(elegibilidadVisitaExtra({ id: "c1", color: null }, ctx())).toEqual({ ok: true, estado: "potencial" });
  });
  it("no si el cliente ya está en la tarea de hoy", () => {
    expect(elegibilidadVisitaExtra({ id: "c1", color: "rojo" }, ctx([], ["c1"]))).toEqual({ ok: false, motivo: "en_tarea" });
  });
  it("no se repite el mismo cliente hoy ni dentro de la semana", () => {
    expect(elegibilidadVisitaExtra({ id: "c1", color: "rojo" }, ctx([{ cliente_id: "c1", fecha: HOY }]))).toEqual({ ok: false, motivo: "repetida" });
    expect(elegibilidadVisitaExtra({ id: "c1", color: "rojo" }, ctx([{ cliente_id: "c1", fecha: "2026-10-20" }]))).toEqual({ ok: false, motivo: "reciente" });
    expect(elegibilidadVisitaExtra({ id: "c1", color: "rojo" }, ctx([{ cliente_id: "c1", fecha: "2026-10-16" }]))).toEqual({ ok: true, estado: "rojo" });
    expect(elegibilidadVisitaExtra({ id: "c2", color: "amarillo" }, ctx([{ cliente_id: "c1", fecha: HOY }]))).toEqual({ ok: true, estado: "amarillo" });
  });
  it("tope de 3 al día", () => {
    const tres = [1, 2, 3].map((n) => ({ cliente_id: `x${n}`, fecha: HOY }));
    expect(visitasHoy(ctx(tres).visitas, HOY)).toBe(3);
    expect(elegibilidadVisitaExtra({ id: "c9", color: "rojo" }, ctx(tres))).toEqual({ ok: false, motivo: "tope" });
    expect(elegibilidadVisitaExtra({ id: "c9", color: "rojo" }, ctx(tres.slice(0, 2)))).toEqual({ ok: true, estado: "rojo" });
    // Las de ayer no cuentan para el tope de hoy.
    expect(elegibilidadVisitaExtra({ id: "c9", color: "rojo" }, ctx(tres.map((v) => ({ ...v, fecha: "2026-10-22" }))))).toEqual({ ok: true, estado: "rojo" });
  });
  it("días entre fechas", () => {
    expect(diasEntre("2026-10-16", HOY)).toBe(7);
    expect(diasEntre(HOY, HOY)).toBe(0);
  });
});
