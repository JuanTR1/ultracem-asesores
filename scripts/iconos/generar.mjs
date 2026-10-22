#!/usr/bin/env node
/**
 * Íconos de la app instalable (D-45): Cemi real (src/components/Cemi.tsx) sobre el azul de marca.
 * Transpila Cemi.tsx con TypeScript, lo renderiza a SVG con react-dom/server y lo rasteriza con
 * sharp a public/iconos/*.png. Uso: node scripts/iconos/generar.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import os from "node:os";
import path from "node:path";

const RAIZ = new URL("../../", import.meta.url);
const require = createRequire(new URL("package.json", RAIZ));
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const sharp = require("sharp");

const fuente = readFileSync(new URL("src/components/Cemi.tsx", RAIZ), "utf8");
const js = ts.transpileModule(fuente, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
const tmp = path.join(os.tmpdir(), `cemi-icono-${Date.now()}.mjs`);
// Las importaciones de react se resuelven desde el proyecto.
writeFileSync(tmp, js.replaceAll('"react/jsx-runtime"', JSON.stringify(pathToFileURL(require.resolve("react/jsx-runtime")).href)));
const { Cemi } = await import(pathToFileURL(tmp).href);

const cemi = renderToStaticMarkup(React.createElement(Cemi, { estado: "contento", tamano: 200, decorativo: true, marca: true }));
const interior = cemi.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
/** Fondo azul; Cemi ocupa el centro. `margen` deja zona segura para íconos «maskable». */
const icono = (margen) => {
  const s = 1 - margen * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#0B4A94"/><g transform="translate(${256 - 200 * s * 1.1} ${256 - 230 * s * 1.1 + 6}) scale(${s * 2.2})">${interior}</g></svg>`;
};

const dir = new URL("public/iconos/", RAIZ);
mkdirSync(dir, { recursive: true });
const salidas = [
  ["icono-192.png", 192, 0.08],
  ["icono-512.png", 512, 0.08],
  ["icono-maskable-512.png", 512, 0.16],
  ["apple-touch-icon.png", 180, 0.08],
  ["badge-96.png", 96, 0.06],
];
for (const [nombre, tam, margen] of salidas) {
  await sharp(Buffer.from(icono(margen))).resize(tam, tam).png().toFile(new URL(nombre, dir).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
  console.log(`public/iconos/${nombre}`);
}
