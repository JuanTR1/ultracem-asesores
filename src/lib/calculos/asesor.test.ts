import { describe, expect, it } from "vitest";
import { calcularAsesor, estadoAsesor, pedidoPromedioNecesario } from "./asesor";

describe("estado del asesor (CA-2.5)", () => {
  it.each([
    [1, "cumple"],
    [1.2, "cumple"],
    [0.99, "en_riesgo"],
    [0.8, "en_riesgo"],
    [0.799, "critico"],
    [0, "critico"],
  ])("cumplimiento %s → %s", (c, e) => {
    expect(estadoAsesor(c)).toBe(e);
  });
  it("sin meta → sin dato", () => {
    expect(estadoAsesor(null)).toBe("sin_dato");
  });
});

describe("metas y brechas (§4.3)", () => {
  it("ejemplo del PRD: meta 4.000 t y 50 clientes → pedido necesario 80 t", () => {
    expect(pedidoPromedioNecesario(4000, 50)).toBe(80);
  });

  const base = {
    mercadoT: 16000, // meta = 25 % × 16.000 = 4.000 t
    participacionObjetivo: 0.25,
    ventasT: 3000,
    clientesActivos: 40,
    clientesObjetivo: 50,
    municipiosAsignados: 5,
    municipiosConCompra: 4,
  };

  it("meta, cumplimiento, brechas y faltantes por los dos caminos", () => {
    const r = calcularAsesor(base);
    expect(r.metaT).toBe(4000);
    expect(r.cumplimiento).toBe(0.75);
    expect(r.estado).toBe("critico");
    expect(r.brechaT).toBe(1000);
    expect(r.brechaClientes).toBe(10);
    expect(r.pedidoPromedio).toBe(75);
    expect(r.pedidoPromedioNecesario).toBe(80);
    // Con el pedido promedio actual (75 t): ceil(4.000 / 75) = 54 clientes → faltan 14
    expect(r.clientesFaltantes).toBe(14);
    // Con los 40 clientes actuales: 4.000 / 40 = 100 t → 25 t más por cliente
    expect(r.pedidoPromedioFaltante).toBe(25);
    expect(r.cobertura).toBe(0.8);
  });

  it("al bajar la participación objetivo, la meta baja y el cumplimiento sube (recálculo de A5)", () => {
    const antes = calcularAsesor(base);
    const despues = calcularAsesor({ ...base, participacionObjetivo: 0.2 });
    expect(despues.metaT).toBeLessThan(antes.metaT);
    expect(despues.cumplimiento!).toBeGreaterThan(antes.cumplimiento!);
    expect(despues.estado).toBe("en_riesgo"); // 3.000 / 3.200 = 93,75 %
  });

  it("si ya cumple, no hay brechas negativas", () => {
    const r = calcularAsesor({ ...base, ventasT: 5000, clientesActivos: 55 });
    expect(r.estado).toBe("cumple");
    expect(r.brechaT).toBe(0);
    expect(r.brechaClientes).toBe(0);
    expect(r.clientesFaltantes).toBe(0);
    expect(r.pedidoPromedioFaltante).toBe(0);
  });

  it("sin clientes activos: no inventa pedido promedio", () => {
    const r = calcularAsesor({ ...base, ventasT: 0, clientesActivos: 0, municipiosAsignados: 0 });
    expect(r.pedidoPromedio).toBe(0);
    expect(r.clientesFaltantes).toBeNull();
    expect(r.pedidoPromedioFaltante).toBeNull();
    expect(r.cobertura).toBeNull();
  });
});
