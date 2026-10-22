#!/usr/bin/env node
/**
 * Genera src/lib/geo/colombia.ts (paths SVG ya proyectados) desde Natural Earth Admin 1 – States,
 * Provinces 1:10m (dominio público). No se guarda la descarga en el repo (D-42).
 *
 * Pasos (el .zip de ~15 MB va a una carpeta temporal FUERA del repo y se borra al terminar):
 *   1) Descargar SOLO del sitio oficial:
 *      https://naciscdn.org/naturalearth/10m/cultural/ne_10m_admin_1_states_provinces.zip
 *   2) Descomprimir y simplificar con mapshaper (devDependency):
 *      npx mapshaper -i <tmp>/ne_10m_admin_1_states_provinces.shp \
 *        -filter "adm0_a3 == 'COL' && name != ''" -filter-fields iso_3166_2,name \
 *        -simplify 12% weighted keep-shapes -o <tmp>/col.json format=geojson precision=0.001
 *   3) node scripts/geo/generar-colombia.mjs <tmp>/col.json
 */
import { readFileSync, writeFileSync } from "node:fs";

const entrada = process.argv[2];
if (!entrada) {
  console.error("Uso: node scripts/geo/generar-colombia.mjs <col.json>");
  process.exit(1);
}
const geo = JSON.parse(readFileSync(entrada, "utf8"));

// Códigos de la app (departamentos.codigo en la semilla) para los del Caribe; el resto, el sufijo ISO.
const CODIGO = { "CO-ATL": "ATL", "CO-BOL": "BOL", "CO-COR": "COR", "CO-MAG": "MAG", "CO-CES": "CES", "CO-SUC": "SUC" };
const codigoDe = (iso, nombre) => (nombre === "Bogota" ? "DC" : CODIGO[iso] ?? iso.replace("CO-", ""));
const NOMBRE = { Bogota: "Bogotá D.C.", "San Andrés y Providencia": "San Andrés y Providencia" };

// Proyección equirectangular con corrección por coseno de la latitud media (Colombia está cerca del ecuador).
const LAT0 = 4.5;
const K = Math.cos((LAT0 * Math.PI) / 180);
const ESCALA = 40; // px por grado
const LON_MIN = -79.2;
const LAT_MAX = 12.6;
const proyectar = ([lon, lat]) => [(lon - LON_MIN) * K * ESCALA, (LAT_MAX - lat) * ESCALA];

// San Andrés y Providencia va en un recuadro pequeño arriba a la izquierda.
const SAP = { lonMin: -81.75, latMax: 13.4, escala: 70, x: 8, y: 8 };
const proyectarSAP = ([lon, lat]) => [SAP.x + (lon - SAP.lonMin) * K * SAP.escala, SAP.y + (SAP.latMax - lat) * SAP.escala];

const r = (n) => Math.round(n * 10) / 10;
function anillo(coords, proy) {
  const pts = coords.map(proy);
  return "M" + pts.map(([x, y]) => `${r(x)},${r(y)}`).join("L") + "Z";
}
function pathDe(geom, proy) {
  const polys = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
  return polys.map((poly) => poly.map((a) => anillo(a, proy)).join("")).join("");
}
function centroide(geom, proy) {
  // Centroide del anillo exterior más grande (para la etiqueta).
  const polys = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
  let mejor = null;
  let area = -1;
  for (const p of polys) {
    const pts = p[0].map(proy);
    let a = 0, cx = 0, cy = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      const f = x0 * y1 - x1 * y0;
      a += f;
      cx += (x0 + x1) * f;
      cy += (y0 + y1) * f;
    }
    if (Math.abs(a) > area) {
      area = Math.abs(a);
      mejor = [r(cx / (3 * a)), r(cy / (3 * a))];
    }
  }
  return mejor;
}

const deptos = geo.features.map((f) => {
  const { iso_3166_2: iso, name } = f.properties;
  const esSAP = iso === "CO-SAP";
  const proy = esSAP ? proyectarSAP : proyectar;
  return { codigo: codigoDe(iso, name), nombre: NOMBRE[name] ?? name, d: pathDe(f.geometry, proy), centro: centroide(f.geometry, proy), recuadro: esSAP };
});
deptos.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

const [ancho, alto] = proyectar([-66.8, -4.3]).map((n) => Math.ceil(n));
const caribe = (() => {
  const [x0, y0] = proyectar([-77.6, 12.5]);
  const [x1, y1] = proyectar([-71.9, 7.2]);
  return [r(x0), r(y0), r(x1 - x0), r(y1 - y0)];
})();

const ts = `/**
 * Departamentos de Colombia en SVG (D-42). GENERADO por scripts/geo/generar-colombia.mjs desde
 * Natural Earth Admin 1 – States, Provinces 1:10m (dominio público). Mapa: Natural Earth.
 * No editar a mano. Proyección equirectangular (40 px/°, corrección cos 4,5°). San Andrés y
 * Providencia va en un recuadro arriba a la izquierda.
 */
export type DeptoGeo = { codigo: string; nombre: string; d: string; centro: [number, number]; recuadro: boolean };

export const VISTA_PAIS = [0, 0, ${ancho}, ${alto}] as const;
/** Vista inicial enfocada en el Caribe (x, y, ancho, alto). */
export const VISTA_CARIBE = [${caribe.join(", ")}] as const;
/** Recuadro de San Andrés y Providencia. */
export const RECUADRO_SAP = { x: 2, y: 2, ancho: 64, alto: 90 } as const;

export const DEPARTAMENTOS: DeptoGeo[] = ${JSON.stringify(deptos)};
`;
writeFileSync(new URL("../../src/lib/geo/colombia.ts", import.meta.url), ts);
console.log(`colombia.ts: ${deptos.length} departamentos, ${(ts.length / 1024).toFixed(1)} KB, vista ${ancho}×${alto}, caribe ${caribe.join(",")}`);
