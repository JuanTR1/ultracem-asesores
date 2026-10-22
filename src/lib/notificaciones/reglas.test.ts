import { describe, expect, it } from "vitest";
import { cercaDeNivel, decidir, elegirMensaje, enHorario, fechaBogota, PALABRAS_PROHIBIDAS, PLANTILLAS, semilla, TIPOS_NOTIFICACION, type TipoNotificacion } from "./reglas";

// Jueves 22-oct-2026.
const B = (h: number, m = 0, dia = 22) => new Date(Date.UTC(2026, 9, dia, h + 5, m)); // hora de Bogotá → UTC
const prefs = { pausado: false, silenciados: [] as string[] };
const base = { tipo: "tarea_lista" as TipoNotificacion, clave: "tarea_lista", ahora: B(7, 30), enviadosHoy: [], prefs };

describe("horario de avisos (Bogotá)", () => {
  it("7:00–18:59 de lunes a sábado", () => {
    expect(enHorario(B(7, 0))).toBe(true);
    expect(enHorario(B(18, 59))).toBe(true);
    expect(enHorario(B(6, 59))).toBe(false);
    expect(enHorario(B(19, 0))).toBe(false);
    expect(enHorario(B(10, 0, 24))).toBe(true); // sábado
    expect(enHorario(B(10, 0, 25))).toBe(false); // domingo
  });
  it("fecha de Bogotá: las 23:00 del 22 siguen siendo el 22", () => {
    expect(fechaBogota(B(23, 0))).toBe("2026-10-22");
  });
});

describe("decisión de envío", () => {
  it("programado en horario y sin topes: se guarda y se manda", () => {
    expect(decidir(base)).toEqual({ guardar: true, push: true, motivo: null });
  });
  it("tope de 3 por día para los programados", () => {
    const tres = [{ clave: "a", tipo: "x" }, { clave: "b", tipo: "x" }, { clave: "c", tipo: "x" }];
    expect(decidir({ ...base, enviadosHoy: tres }).motivo).toBe("tope");
    // Los inmediatos tienen prioridad: pasan aunque ya haya 3.
    expect(decidir({ ...base, tipo: "canje_estado", clave: "canje:1:aprobado", enviadosHoy: tres })).toMatchObject({ guardar: true, push: true });
  });
  it("sin duplicados de la misma clave el mismo día", () => {
    expect(decidir({ ...base, enviadosHoy: [{ clave: "tarea_lista", tipo: "tarea_lista" }] }).motivo).toBe("duplicado");
  });
  it("fuera de horario: el programado no sale; el inmediato queda en la campanita sin push", () => {
    expect(decidir({ ...base, ahora: B(20, 0) }).motivo).toBe("fuera_de_horario");
    expect(decidir({ ...base, tipo: "premio_semanal", clave: "premio:1", ahora: B(20, 0) })).toEqual({ guardar: true, push: false, motivo: "fuera_de_horario" });
  });
  it("silenciados y pausa", () => {
    expect(decidir({ ...base, prefs: { pausado: false, silenciados: ["tarea_lista"] } }).motivo).toBe("silenciado");
    expect(decidir({ ...base, prefs: { pausado: true, silenciados: [] } }).motivo).toBe("pausado");
    expect(decidir({ ...base, tipo: "canje_estado", clave: "c", prefs: { pausado: true, silenciados: [] } })).toEqual({ guardar: true, push: false, motivo: "silenciado" });
  });
});

describe("plantillas de Cemi", () => {
  const datos = { nombre: "Laura Gómez", puntos: 60, nivel: "Asesor senior", premio: "Gorra Ultracem", estado: "aprobado" as const, cantidad: 2, misiones: 4 };
  it("3 o más variaciones por tipo", () => {
    for (const t of TIPOS_NOTIFICACION) expect(PLANTILLAS[t].length).toBeGreaterThanOrEqual(3);
  });
  it("sin palabras de regaño ni comparaciones con compañeros", () => {
    for (const t of TIPOS_NOTIFICACION)
      for (const p of PLANTILLAS[t])
        for (const estado of ["aprobado", "rechazado", "entregado"] as const) {
          const m = p({ ...datos, estado });
          const texto = `${m.titulo} ${m.cuerpo}`.toLowerCase();
          for (const palabra of PALABRAS_PROHIBIDAS) expect(texto, `${t}: ${texto}`).not.toContain(palabra);
        }
  });
  it("el premio semanal solo dice «Quedaste 1.º en tu departamento»", () => {
    for (const p of PLANTILLAS.premio_semanal) {
      const m = p(datos);
      expect(`${m.titulo} ${m.cuerpo}`).toContain("1.º en tu departamento");
    }
  });
  it("la elección es estable por semilla y varía entre usuarios o días", () => {
    const a = elegirMensaje("racha_riesgo", datos, semilla("u1:2026-10-22"));
    expect(elegirMensaje("racha_riesgo", datos, semilla("u1:2026-10-22"))).toEqual(a);
    const vistas = new Set(["a", "b", "c", "d", "e", "f"].map((u) => elegirMensaje("racha_riesgo", datos, semilla(u)).titulo));
    expect(vistas.size).toBeGreaterThan(1);
  });
  it("cerca de subir: 100 puntos o menos", () => {
    expect(cercaDeNivel(100)).toBe(true);
    expect(cercaDeNivel(101)).toBe(false);
    expect(cercaDeNivel(null)).toBe(false);
    expect(cercaDeNivel(0)).toBe(false);
  });
});
