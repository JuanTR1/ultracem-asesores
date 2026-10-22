import { describe, expect, it } from "vitest";
import {
  errorPermisoAdmin,
  evaluarCanje,
  inicioPeriodo,
  saldoCanjeable,
  siguienteEstado,
  textoLimite,
  usadosAsesor,
  usadosEquipoMes,
  validarImagen,
  validarMotivoRechazo,
  validarPremio,
  type CanjeBase,
} from "./catalogo";
import { nivelDe } from "./gamificacion";

const NIVELES = [0, 1000, 3000, 6000, 10000].map((p, i) => ({ orden: i + 1, nombre: `N${i + 1}`, puntos_min: p, premio_simbolico: "" }));
const AHORA = new Date("2026-10-22T15:00:00Z"); // jueves 22-oct-2026, 10:00 en Bogotá
const canje = (premio_id: string, creado_en: string, estado: CanjeBase["estado"] = "en_revision", puntos = 400): CanjeBase => ({ premio_id, creado_en, estado, puntos });

describe("saldo canjeable (D-33)", () => {
  it("acumulados − canjes no rechazados; un rechazo devuelve el saldo", () => {
    const c = [canje("g", "2026-10-01T15:00:00Z", "entregado"), canje("m", "2026-10-02T15:00:00Z", "en_revision", 500), canje("x", "2026-10-03T15:00:00Z", "rechazado", 900)];
    expect(saldoCanjeable(2980, c)).toBe(2080);
    c[1].estado = "rechazado";
    expect(saldoCanjeable(2980, c)).toBe(2580);
  });
  it("canjear no baja el nivel: el nivel usa los acumulados", () => {
    const acumulados = 3100;
    const saldo = saldoCanjeable(acumulados, [canje("g", "2026-10-01T15:00:00Z", "aprobado", 1400)]);
    expect(saldo).toBe(1700);
    expect(nivelDe(acumulados, NIVELES)!.actual.orden).toBe(3); // sigue en consolidado
  });
  it("nunca muestra saldo negativo", () => expect(saldoCanjeable(100, [canje("g", "2026-10-01T15:00:00Z", "aprobado", 400)])).toBe(0));
});

describe("límites por periodo en hora de Bogotá", () => {
  it("inicio de mes, trimestre, semestre, año y total", () => {
    expect(inicioPeriodo("mes", AHORA)!.toISOString()).toBe("2026-10-01T05:00:00.000Z");
    expect(inicioPeriodo("trimestre", AHORA)!.toISOString()).toBe("2026-10-01T05:00:00.000Z");
    expect(inicioPeriodo("semestre", AHORA)!.toISOString()).toBe("2026-07-01T05:00:00.000Z");
    expect(inicioPeriodo("anio", AHORA)!.toISOString()).toBe("2026-01-01T05:00:00.000Z");
    expect(inicioPeriodo("trimestre", new Date("2026-05-10T12:00:00Z"))!.toISOString()).toBe("2026-04-01T05:00:00.000Z");
    expect(inicioPeriodo("total", AHORA)).toBeNull();
  });
  it("el 1 de noviembre a las 23:00 de Bogotá del 31-oct todavía es octubre", () => {
    expect(inicioPeriodo("mes", new Date("2026-11-01T04:00:00Z"))!.toISOString()).toBe("2026-10-01T05:00:00.000Z");
  });
  it("cuenta solo los canjes del periodo y no los rechazados", () => {
    const gorra = { id: "g", limite_periodo: "mes" as const };
    const c = [
      canje("g", "2026-09-30T20:00:00Z"), // septiembre en Bogotá
      canje("g", "2026-10-01T06:00:00Z"),
      canje("g", "2026-10-05T15:00:00Z", "rechazado"),
      canje("m", "2026-10-05T15:00:00Z"),
    ];
    expect(usadosAsesor(gorra, c, AHORA)).toBe(1);
    expect(usadosAsesor({ id: "g", limite_periodo: "total" }, c, AHORA)).toBe(2);
    expect(usadosEquipoMes("g", c, AHORA)).toBe(1);
  });
  it("textos de límite", () => {
    expect(textoLimite(2, "mes")).toBe("2 al mes");
    expect(textoLimite(1, "trimestre")).toBe("1 por trimestre");
    expect(textoLimite(1, "total")).toBe("1 en total");
  });
});

describe("estado de una tarjeta (nivel, límite, cupo, saldo)", () => {
  const premio = { estado: "activo" as const, nivel_min: 4, puntos: 1000, limite_cantidad: 1, cupo_equipo_mes: 4 };
  const base = { premio, nivelOrden: 4, saldo: 1500, usadosAsesor: 0, usadosEquipo: 0 };
  it("disponible cuando todo cuadra", () => expect(evaluarCanje(base)).toMatchObject({ disponible: true, motivo: null }));
  it("bloqueado por nivel antes que por saldo", () => expect(evaluarCanje({ ...base, nivelOrden: 3, saldo: 0 }).motivo).toBe("nivel"));
  it("límite del asesor alcanzado", () => expect(evaluarCanje({ ...base, usadosAsesor: 1 }).motivo).toBe("limite"));
  it("cupo del equipo agotado", () => expect(evaluarCanje({ ...base, usadosEquipo: 4 }).motivo).toBe("agotado"));
  it("sin cupo de equipo no se agota", () => expect(evaluarCanje({ ...base, premio: { ...premio, cupo_equipo_mes: null }, usadosEquipo: 99 }).disponible).toBe(true));
  it("saldo insuficiente dice cuánto falta", () => expect(evaluarCanje({ ...base, saldo: 980 })).toMatchObject({ motivo: "saldo", faltanPuntos: 20 }));
  it("pausado", () => expect(evaluarCanje({ ...base, premio: { ...premio, estado: "pausado" } }).motivo).toBe("pausado"));
});

describe("flujo del canje y permisos", () => {
  it("en revisión → aprobado → entregado; rechazar desde revisión o aprobado", () => {
    expect(siguienteEstado("en_revision", "aprobar")).toBe("aprobado");
    expect(siguienteEstado("aprobado", "entregar")).toBe("entregado");
    expect(siguienteEstado("en_revision", "entregar")).toBeNull();
    expect(siguienteEstado("aprobado", "rechazar")).toBe("rechazado");
    expect(siguienteEstado("entregado", "rechazar")).toBeNull();
    expect(siguienteEstado("rechazado", "aprobar")).toBeNull();
  });
  it("solo el admin gestiona", () => {
    expect(errorPermisoAdmin("admin")).toBeNull();
    expect(errorPermisoAdmin("asesor")).toMatch(/Solo el supervisor/);
    expect(errorPermisoAdmin(null)).toMatch(/Solo el supervisor/);
  });
  it("el rechazo exige motivo", () => {
    expect(validarMotivoRechazo("  ")).toHaveProperty("error");
    expect(validarMotivoRechazo("Sin stock este mes")).toEqual({ motivo: "Sin stock este mes" });
  });
});

describe("validación del formulario de premio", () => {
  const ok = { nombre: "Gorra Ultracem", descripcion: "", tipo: "merch", puntos: "400", nivel_min: "2", limite_cantidad: "1", limite_periodo: "mes", cupo_equipo_mes: "", ilustracion: "gorra" };
  it("acepta datos válidos (cupo vacío = sin cupo; «1.000» con punto de miles)", () => {
    const r = validarPremio({ ...ok, puntos: "1.000" }, ["gorra"]);
    expect(r).toHaveProperty("datos");
    if ("datos" in r) expect(r.datos).toMatchObject({ puntos: 1000, cupo_equipo_mes: null, ilustracion: "gorra" });
  });
  it("rechaza puntos negativos o decimales, nivel fuera de rango y periodo inválido", () => {
    const r = validarPremio({ ...ok, puntos: "-5", nivel_min: "7", limite_periodo: "semana", limite_cantidad: "1,5", ilustracion: "logo-ajeno" }, ["gorra"]);
    expect("errores" in r && Object.keys(r.errores).sort()).toEqual(["ilustracion", "limite_cantidad", "limite_periodo", "nivel_min", "puntos"]);
  });
});

describe("imagen subida", () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  it("acepta PNG real de hasta 2 MB", () => expect(validarImagen("image/png", 500_000, png)).toEqual({ ext: "png" }));
  it("rechaza más de 2 MB, otro tipo o un archivo disfrazado", () => {
    expect(validarImagen("image/png", 2 * 1024 * 1024 + 1, png)).toHaveProperty("error");
    expect(validarImagen("image/gif", 1000, png)).toHaveProperty("error");
    expect(validarImagen("image/jpeg", 1000, png)).toHaveProperty("error");
  });
});
