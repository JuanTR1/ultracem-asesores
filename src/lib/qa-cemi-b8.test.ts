/**
 * QA B8 · Cemi variante B (D-23). Render estático del componente: aria-label por estado,
 * logo completo vs. isotipo según tamaño, festejo solo en «cumplida», una sola iteración de 1,2 s
 * y apagado con prefers-reduced-motion. También la escalera de estados con 5 sugerencias.
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Cemi, CEMI_ESTADOS, type EstadoCemi } from "@/components/Cemi";
import { estadoCemi } from "@/lib/calculos/gamificacion";

const render = (props: Record<string, unknown>) => renderToStaticMarkup(createElement(Cemi, props));
const ESTADOS: EstadoCemi[] = ["descansando", "atento", "contento", "feliz", "cumplida"];
// El logo completo empieza con el isotipo y añade la palabra (primer anillo de la palabra empieza en M258.3).
const PALABRA = "M258.3,67.0";
const ISOTIPO = "M64.2,35.0";

describe("QA B8 · Cemi variante B", () => {
  it.each(ESTADOS)("aria-label correcto y role=img en «%s»", (estado) => {
    const html = render({ estado });
    expect(html).toContain('role="img"');
    expect(html).toContain(`aria-label="Cemi ${CEMI_ESTADOS[estado].nombre.toLowerCase()}"`);
  });

  it("decorativo: aria-hidden y sin role/aria-label", () => {
    const html = render({ estado: "feliz", decorativo: true });
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain("aria-label");
    expect(html).not.toContain('role="img"');
  });

  it("bordes de tamaño: 95 px solo isotipo, 96 px logo completo", () => {
    for (const t of [32, 48, 64, 72, 80, 95]) {
      const html = render({ estado: "atento", tamano: t });
      expect(html, `tamano ${t}`).toContain(ISOTIPO);
      expect(html, `tamano ${t}`).not.toContain(PALABRA);
    }
    for (const t of [96, 112, 120, 136, 150]) {
      expect(render({ estado: "atento", tamano: t }), `tamano ${t}`).toContain(PALABRA);
    }
  });

  it("prop marca fuerza o quita el logo completo", () => {
    expect(render({ tamano: 64, marca: true })).toContain(PALABRA);
    expect(render({ tamano: 150, marca: false })).not.toContain(PALABRA);
  });

  it("alto proporcional 230/200", () => {
    expect(render({ tamano: 120 })).toContain('height="138"');
    expect(render({ tamano: 64 })).toContain('height="74"');
  });

  it("festejo solo en «cumplida»: 1,2 s, 1 iteración, apagado con reduced-motion", () => {
    for (const e of ESTADOS.filter((x) => x !== "cumplida")) {
      const html = render({ estado: e });
      expect(html, e).not.toContain("<style>");
      expect(html, e).not.toContain("cemi-salta");
      expect(html, e).not.toContain("cemi-confeti");
    }
    const html = render({ estado: "cumplida" });
    expect(html).toContain("animation:cemi-salto 1.2s ease-out 1}");
    expect(html).toContain("animation:cemi-confeti 1.2s ease-out 1}");
    expect(html).toMatch(/@media \(prefers-reduced-motion:reduce\)\{\.cemi-salta,\.cemi-confeti\{animation:none\}\}/);
    expect(html).not.toContain("infinite");
  });

  it("sin ids, <image>, filtros ni clipPath (no hay ids repetidos con varios Cemi)", () => {
    for (const e of ESTADOS) {
      const html = render({ estado: e, tamano: 136, marca: true });
      expect(html).not.toMatch(/\sid="/);
      expect(html).not.toMatch(/<image|<filter|clipPath/);
    }
  });

  it("escalera con 5 sugerencias: 0→descansando, 1→atento, 2–3→contento, 4→feliz, 5→cumplida", () => {
    expect([0, 1, 2, 3, 4, 5].map((h) => estadoCemi(h, 5))).toEqual([
      "descansando",
      "atento",
      "contento",
      "contento",
      "feliz",
      "cumplida",
    ]);
  });
});
