import { describe, expect, it } from "vitest";
import { MS_MAXIMO, MS_POR_TROZO, partir, retardos } from "./vertido";

const texto = (ts: ReturnType<typeof partir>) => ts.map((t) => t.texto).join("");

describe("partir", () => {
  it("separa palabras, cifras con unidad y saltos, sin perder ningún carácter", () => {
    const t = "Llevas 14.544 t de 25.976 t (56,0 %).\n• Faltan 11.432 t.";
    const ts = partir(t);
    expect(texto(ts)).toBe(t);
    expect(ts.filter((x) => x.tipo === "cifra").map((x) => x.texto.trimEnd())).toEqual(["14.544 t", "25.976 t", "56,0 %", "11.432 t"]);
    expect(ts.filter((x) => x.tipo === "salto")).toHaveLength(1);
  });
  it("los puntos de miles no se confunden con el punto final", () => {
    const ts = partir("Tienes 3.100 pts. Bien.");
    expect(ts.filter((x) => x.tipo === "cifra").map((x) => x.texto)).toEqual(["3.100 pts"]);
    expect(texto(ts)).toBe("Tienes 3.100 pts. Bien.");
  });
  it("conteos del 0 al 10 sin unidad no son chips; con unidad sí", () => {
    expect(partir("Te doy 3 ideas").filter((x) => x.tipo === "cifra")).toEqual([]);
    expect(partir("Racha: 3 días").filter((x) => x.tipo === "cifra").map((x) => x.texto)).toEqual(["3 días"]);
    expect(partir("Vas 38 clientes").filter((x) => x.tipo === "cifra").map((x) => x.texto)).toEqual(["38 "]);
  });
  it("texto vacío y solo saltos", () => {
    expect(partir("")).toEqual([]);
    expect(texto(partir("a\n\nb"))).toBe("a\n\nb");
  });
});

describe("retardos", () => {
  it("70 ms por trozo en textos cortos y nunca más de 3 s en total", () => {
    expect(retardos(3)).toEqual([0, 70, 140]);
    const largos = retardos(200);
    expect(largos[1]).toBeLessThan(MS_POR_TROZO);
    expect(largos[199]).toBeLessThanOrEqual(MS_MAXIMO);
    expect(retardos(0)).toEqual([]);
  });
});
