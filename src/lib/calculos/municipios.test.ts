import { describe, expect, it } from "vitest";
import { alertaConcentracion, hayCaidaVolumen, motivoPrioridad, ordenarPorPrioridad } from "./municipios";

describe("prioridad de municipios (§4.8)", () => {
  it("caída de volumen: último mes < 80 % del promedio de los 3 anteriores", () => {
    expect(hayCaidaVolumen([10, 10, 10, 10, 10, 10, 7.9])).toBe(true);
    expect(hayCaidaVolumen([10, 10, 10, 10, 10, 10, 8])).toBe(false);
    expect(hayCaidaVolumen([0, 0, 0, 0, 0, 0, 0])).toBe(false);
  });

  it("orden: sin compra → caída → participación baja → potencial alto; empate por oportunidad", () => {
    const lista = [
      { id: "resto", conCompra: true, caida: false, semaforo: "verde" as const, potencial: "medio" as const, oportunidadT: 999 },
      { id: "alto", conCompra: true, caida: false, semaforo: "amarillo" as const, potencial: "alto" as const, oportunidadT: 10 },
      { id: "baja", conCompra: true, caida: false, semaforo: "rojo" as const, potencial: "bajo" as const, oportunidadT: 50 },
      { id: "caida", conCompra: true, caida: true, semaforo: "verde" as const, potencial: "bajo" as const, oportunidadT: 5 },
      { id: "sin-compra-chico", conCompra: false, caida: false, semaforo: "rojo" as const, potencial: "bajo" as const, oportunidadT: 100 },
      { id: "sin-compra-grande", conCompra: false, caida: false, semaforo: "rojo" as const, potencial: "alto" as const, oportunidadT: 900 },
    ];
    expect(ordenarPorPrioridad(lista).map((m) => m.id)).toEqual([
      "sin-compra-grande",
      "sin-compra-chico",
      "caida",
      "baja",
      "alto",
      "resto",
    ]);
    expect(motivoPrioridad(lista[2])).toBe("baja_participacion");
  });

  it("mismo motivo y misma oportunidad: primero el potencial constructivo más alto (D6 de QA)", () => {
    const base = { conCompra: false, caida: false, semaforo: "rojo" as const, oportunidadT: 1050 };
    const lista = [
      { id: "bajo", ...base, potencial: "bajo" as const },
      { id: "medio", ...base, potencial: "medio" as const },
      { id: "alto-chico", ...base, potencial: "alto" as const, oportunidadT: 10 },
    ];
    expect(ordenarPorPrioridad(lista).map((m) => m.id)).toEqual(["alto-chico", "medio", "bajo"]);
  });

  it("alerta de concentración si la capital pesa más del 65 %", () => {
    expect(alertaConcentracion(302400, 420000)).toBe(true); // Cartagena 72 %
    expect(alertaConcentracion(165000, 300000)).toBe(false); // Montería 55 %
    expect(alertaConcentracion(65, 100)).toBe(false); // justo 65 % no alerta
  });
});
