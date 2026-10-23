/** Modo atajos (D-50): plantillas sin IA sobre las mismas herramientas (simuladas aquí). */
import { describe, expect, it, vi } from "vitest";
import { atajosDe, esAtajoDe, responderAtajo } from "./atajos";
import { instruccionesSistema } from "./prompt";

const datos: Record<string, unknown> = {
  mi_avance: { periodo: "ene–jul", ventas: "1.250 t", meta: "2.000 t", avance: "62,5 %", faltan: "750 t", clientes: { activos: 30, objetivo: 40, por_recuperar: 5 } },
  mis_puntos_y_nivel: { nivel: "Asesor junior", puntos_acumulados: "2.980", saldo_para_canjear: "2.830", faltan_para_siguiente: "20", siguiente_nivel: "Asesor consolidado", racha_dias: 3, misiones_hoy: { hechas: 1, total: 5 } },
  mi_tarea_de_hoy: {
    misiones: [
      { item_id: "i1", cliente: "Ferretería A", mision: "Recuperar cliente", estado: "pendiente", puntos: "+60 pts" },
      { item_id: "i2", cliente: "Depósito B", mision: "Subir pedido", estado: "completada", puntos: "+30 pts" },
    ],
  },
  premios: { saldo_para_canjear: "2.830", premios: [{ premio_id: "p1", nombre: "Gorra Ultracem", puntos: "400" }] },
  proponer_completar_mision: { tarjeta: "mostrada" },
  proponer_canje: { tarjeta: "mostrada" },
};
const ejecutar = vi.fn(async (nombre: string) => datos[nombre] ?? { error: "no existe" });

describe("atajos", () => {
  it("cada rol tiene sus atajos y no puede usar los del otro", () => {
    expect(atajosDe("asesor").map((a) => a.id)).toContain("como_voy");
    expect(esAtajoDe("asesor", "resumen_equipo")).toBe(false);
    expect(esAtajoDe("admin", "resumen_equipo")).toBe(true);
    expect(esAtajoDe("admin", "borrar_todo")).toBe(false);
  });
  it("«¿Cómo voy?» usa las cifras de la herramienta", async () => {
    const t = await responderAtajo("como_voy", ejecutar);
    expect(t).toContain("1.250 t");
    expect(t).toContain("62,5 %");
    expect(t).toContain("Te faltan 750 t");
  });
  it("«Mi tarea» prepara tarjeta solo para las misiones pendientes", async () => {
    ejecutar.mockClear();
    const t = await responderAtajo("mi_tarea", ejecutar);
    expect(t).toContain("Ferretería A");
    expect(ejecutar).toHaveBeenCalledWith("proponer_completar_mision", { item_id: "i1" });
    expect(ejecutar).not.toHaveBeenCalledWith("proponer_completar_mision", { item_id: "i2" });
  });
  it("«¿Qué puedo canjear?» prepara tarjetas de premios disponibles", async () => {
    ejecutar.mockClear();
    const t = await responderAtajo("que_canjear", ejecutar);
    expect(t).toContain("Gorra Ultracem");
    expect(ejecutar).toHaveBeenCalledWith("proponer_canje", { premio: "p1" });
  });
  it("un error de la herramienta se convierte en mensaje para el usuario", async () => {
    await expect(responderAtajo("resumen_equipo", ejecutar)).rejects.toThrow("usuario:no existe");
  });
});

describe("instrucciones de sistema", () => {
  it("al asesor le prohíbe comparar con compañeros; al supervisor le explica el gráfico", () => {
    const a = instruccionesSistema({ rol: "asesor", nombre: "Carlos Pérez", hoy: "2026-10-23" });
    expect(a).toContain("Hablas con Carlos");
    expect(a).toMatch(/No compares con compañeros/);
    const s = instruccionesSistema({ rol: "admin", nombre: "Supervisor comercial", hoy: "2026-10-23" });
    expect(s).toMatch(/la app ya muestra el gráfico/);
  });
});
