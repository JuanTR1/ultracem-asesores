/**
 * Pruebas de QA para B4–B6 (bordes de puntos, niveles, racha, Cemi, reglas de la tarea y
 * validación de la IA). Complementan gamificacion.test.ts y tarea.test.ts.
 */
import { describe, expect, it } from "vitest";
import * as semilla from "../../scripts/semilla/generar.mjs";
import { calcularResumen, mesesDelPeriodo, type DatosBase } from "./calculos/agregados";
import { BONO_POR_MISION, esTipoMision, estadoCemi, eventosMision, nivelDe, PUNTOS, racha, totalPuntos } from "./calculos/gamificacion";
import { contextoClientes } from "./tarea/contexto";
import { elegirCandidatos, validarRespuestaIA } from "./tarea/ia";
import { candidatosPorTipo, razonMunicipioSinCompra, razonNuevo, sugerirPorReglas, type ClienteContexto } from "./tarea/reglas";

const NIVELES = [
  { orden: 1, nombre: "Asesor en formación", puntos_min: 0, premio_simbolico: "Insignia de bienvenida" },
  { orden: 2, nombre: "Asesor junior", puntos_min: 200, premio_simbolico: "Insignia «Primeros pasos»" },
  { orden: 3, nombre: "Asesor consolidado", puntos_min: 400, premio_simbolico: "Insignia «Ritmo constante»" },
  { orden: 4, nombre: "Asesor senior", puntos_min: 600, premio_simbolico: "Insignia «Referente»" },
  { orden: 5, nombre: "Asesor élite", puntos_min: 800, premio_simbolico: "Insignia «Élite»" },
];

describe("QA · puntos D-08 → D-37 (recuperado vale 50; el bono lo decide el tipo de misión)", () => {
  it("valores exactos por acción", () => {
    expect(PUNTOS).toEqual({ sugerencia_hecha: 10, recuperado: 50, nuevo: 50, subir_pedido: 20, municipio_nuevo: 40 });
  });
  it.each([
    ["recuperar", 60],
    ["nuevo", 60],
    ["municipio_sin_compra", 50],
    ["subir_pedido", 30],
  ] as const)("misión %s suma %s", (tipo, total) => {
    expect(totalPuntos(eventosMision(tipo))).toBe(total);
  });
  it("cada tipo de misión da exactamente un bono, el de su tipo", () => {
    expect(BONO_POR_MISION).toEqual({ recuperar: "recuperado", nuevo: "nuevo", municipio_sin_compra: "municipio_nuevo", subir_pedido: "subir_pedido" });
  });
  it("rechaza tipos no permitidos (resultados, mayúsculas, vacío, números, prototipo)", () => {
    for (const x of ["recuperado", "sugerencia_hecha", "NUEVO", " nuevo", "", "50", 50, null, undefined, {}, "nuevo;drop", "__proto__", "constructor"]) {
      expect(esTipoMision(x)).toBe(false);
    }
    expect((["recuperar", "nuevo", "municipio_sin_compra", "subir_pedido"] as const).every(esTipoMision)).toBe(true);
  });
});

describe("QA · bordes de niveles", () => {
  it.each([
    [0, "Asesor en formación", 200],
    [199, "Asesor en formación", 1],
    [200, "Asesor junior", 200],
    [399, "Asesor junior", 1],
    [400, "Asesor consolidado", 200],
    [600, "Asesor senior", 200],
    [799, "Asesor senior", 1],
    [800, "Asesor élite", null],
    [5000, "Asesor élite", null],
  ] as const)("%s puntos → %s (faltan %s)", (p, nombre, faltan) => {
    const n = nivelDe(p, NIVELES)!;
    expect(n.actual.nombre).toBe(nombre);
    expect(n.faltan).toBe(faltan);
    expect(n.avance).toBeGreaterThanOrEqual(0);
    expect(n.avance).toBeLessThanOrEqual(1);
  });
  it("sin niveles en la BD → null (la UI no se rompe)", () => {
    expect(nivelDe(100, [])).toBeNull();
  });
  it("niveles desordenados se ordenan por puntos_min", () => {
    expect(nivelDe(250, [...NIVELES].reverse())!.actual.nombre).toBe("Asesor junior");
  });
});

describe("QA · racha D-09 (2026-10-20 es martes)", () => {
  // Semana: lun 12 · mar 13 · mié 14 · jue 15 · vie 16 · sáb 17 · dom 18 · lun 19 · mar 20
  it("hoy martes sin actividad, lunes con actividad → 1 (hoy no rompe)", () => {
    expect(racha(["2026-10-19"], "2026-10-20")).toBe(1);
  });
  it("semana completa lun–vie + lun + hoy → 7", () => {
    expect(racha(["2026-10-12", "2026-10-13", "2026-10-14", "2026-10-15", "2026-10-16", "2026-10-19", "2026-10-20"], "2026-10-20")).toBe(7);
  });
  it("un miércoles sin actividad rompe la racha", () => {
    expect(racha(["2026-10-12", "2026-10-13", "2026-10-15", "2026-10-16", "2026-10-19"], "2026-10-20")).toBe(3);
  });
  it("domingo no cuenta ni rompe (actividad del domingo se ignora)", () => {
    expect(racha(["2026-10-16", "2026-10-18", "2026-10-19"], "2026-10-20")).toBe(2);
  });
  it("hoy sábado sin actividad: no rompe la racha de la semana", () => {
    expect(racha(["2026-10-15", "2026-10-16"], "2026-10-17")).toBe(2);
  });
  it("hoy domingo, con viernes y sábado → 2", () => {
    expect(racha(["2026-10-16", "2026-10-17"], "2026-10-18")).toBe(2);
  });
  it("fechas repetidas (varias sugerencias el mismo día) cuentan una vez", () => {
    expect(racha(["2026-10-19", "2026-10-19", "2026-10-19"], "2026-10-20")).toBe(1);
  });
});

describe("QA · Cemi §4.7, bordes", () => {
  it.each([
    [1, 1, "cumplida"],
    [2, 5, "contento"], // 40 %
    [3, 4, "contento"], // 75 %
    [4, 5, "feliz"], // 80 %
    [1, 3, "atento"], // 33 %
    [1, 2, "contento"], // 50 %
    [6, 5, "cumplida"],
    [0, 3, "descansando"],
    [-1, 5, "descansando"],
  ] as const)("%s de %s → %s", (h, t, e) => {
    expect(estadoCemi(h, t)).toBe(e);
  });
});

// ---------- Reglas de la tarea con la semilla ----------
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
const ctxDe = (codigo: string) => {
  const a = r.asesores.find((x) => x.codigo === codigo)!;
  return contextoClientes(r.clientes.filter((c) => c.asesor_id === a.id), r.municipios);
};

describe("QA · tarea por reglas con los 18 asesores de la semilla", () => {
  it("cada sugerencia de «recuperar» cita un promedio mayor que 0 (no dice «unas 0 t»)", () => {
    for (const a of r.asesores) {
      for (const it of sugerirPorReglas(ctxDe(a.codigo), meses).items) {
        expect(it.razon).not.toMatch(/unas 0 t/);
      }
    }
  });
  it("las razones no mencionan rankings, compañeros ni regaños", () => {
    for (const a of r.asesores) {
      const t = sugerirPorReglas(ctxDe(a.codigo), meses);
      for (const txt of [...t.items.map((i) => i.razon), t.mensajeAnimo, t.mensajeRecordatorio]) {
        expect(txt).not.toMatch(/ranking|puesto|compañer|no cumpliste|atrasad|fallaste/i);
      }
    }
  });
  it("las cifras de cada razón salen de los datos del cliente", () => {
    for (const a of r.asesores) {
      const ctx = ctxDe(a.codigo);
      const cand = elegirCandidatos(candidatosPorTipo(ctx));
      const t = sugerirPorReglas(ctx, meses);
      // Si las reglas pasan la misma validación que se exige a la IA, no inventan cifras.
      const comoIA = { items: t.items.filter((i) => cand.some((c) => c.id === i.cliente_id)), mensaje_animo: "Hoy hay clientes para visitar.", mensaje_recordatorio: "Tu siguiente cliente te espera." };
      if (comoIA.items.length) expect(validarRespuestaIA(comoIA, cand)).not.toBeNull();
    }
  });
  it("max = 1 devuelve una sola sugerencia y es de «recuperar» si hay por recuperar", () => {
    const ctx = ctxDe("A05");
    const t = sugerirPorReglas(ctx, meses, 1);
    expect(t.items).toHaveLength(1);
    if (ctx.some((c) => c.estado === "por_recuperar")) expect(t.items[0].tipo_accion).toBe("recuperar");
  });
  it("cliente sin tamaño en municipio sin compra: lo dice y no pone cifra", () => {
    const c: ClienteContexto = {
      id: "x", nombre: "Ferretería Prueba", municipio: "Mompox", municipioConCompra: false, tipo: "potencial", estado: "potencial",
      color: null, historial: [0, 0, 0, 0, 0, 0, 0], ultimoMesT: 0, base3MesesT: 0, tamanoEstimadoT: null,
    };
    expect(razonMunicipioSinCompra(c)).toMatch(/no tenemos dato/i);
    expect(razonMunicipioSinCompra(c)).not.toMatch(/\d\s*t\b/);
    expect(razonNuevo({ ...c, municipioConCompra: true })).toMatch(/no tenemos dato/i);
  });
});
