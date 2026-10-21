#!/usr/bin/env node
/**
 * Semilla de datos de muestra · Ultracem | Asesores
 *
 * Genera datos coherentes con el PRD (REQUISITOS §3) de forma determinista
 * (semilla aleatoria fija) y los carga en Supabase con la service_role key.
 *
 * Uso:
 *   node scripts/seed.mjs --dry-run   -> genera y verifica las cifras SIN tocar Supabase
 *   node scripts/seed.mjs             -> crea usuarios de demo y carga (upsert) los datos
 *
 * Variables (en .env.local o en el entorno; nunca en git):
 *   NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SEED_DEMO_PASSWORD
 *
 * Es idempotente: los ids son deterministas y se hace upsert, así que correrla dos
 * veces no duplica filas.
 */
import { createHash } from "node:crypto";

const DRY_RUN = process.argv.includes("--dry-run");

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261020);
const between = (min, max) => min + rnd() * (max - min);
const pick = (list) => list[Math.floor(rnd() * list.length)];

/** UUID determinista (formato v5) a partir de una clave legible. */
function uid(key) {
  const h = createHash("sha1").update(`ultracem-asesores:${key}`).digest("hex");
  const v = ((parseInt(h[16], 16) & 0x3) | 0x8).toString(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${v}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
const r3 = (x) => Math.round(x * 1000) / 1000;
const r4 = (x) => Math.round(x * 10000) / 10000;
const sum = (arr, f = (x) => x) => arr.reduce((s, x) => s + f(x), 0);
const fmt = (n, d = 0) =>
  Number(n).toLocaleString("es-CO", { minimumFractionDigits: d, maximumFractionDigits: d });
const sinTildes = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// ---------------------------------------------------------------------------
// Parámetros del PRD
// ---------------------------------------------------------------------------
const MERCADO_TOTAL = 4653177; // t, DANE, ene–jul 2026
const VENTAS_TOTAL = 364322; // t, Ultracem, ene–jul 2026
const OBJETIVO_NACIONAL = 0.1;
const META_EQUIPO_PERIODO = 55000 * 7; // ≈ 385.000 t
const MESES = ["2026-01-01", "2026-02-01", "2026-03-01", "2026-04-01", "2026-05-01", "2026-06-01", "2026-07-01"];

// Zonas del PRD §03. peso = % del mercado del departamento; compra = 0 -> municipio sin compra.
// flag: 'caida' (último mes bajo) o 'baja' (participación baja). Ventas = participación de muestra × mercado.
const ZONAS = [
  { codigo: "BOL", nombre: "Bolívar", capital: "Cartagena", mercado: 420000, ventas: 63000, porConfirmar: false, munis: [
    ["Cartagena", 1, 72, "alto"], ["Turbaco", 1, 9, "medio"], ["Magangué", 1, 7, "medio", "caida"], ["María La Baja", 1, 4, "bajo", "baja"],
    ["Arjona", 0, 4, "alto"], ["El Carmen de Bolívar", 0, 2, "medio"], ["Mompox", 0, 1, "medio"], ["San Juan Nepomuceno", 0, 1, "bajo"]] },
  { codigo: "COR", nombre: "Córdoba", capital: "Montería", mercado: 300000, ventas: 57000, porConfirmar: false, munis: [
    ["Montería", 1, 55, "alto"], ["Cereté", 1, 12, "medio"], ["Lorica", 1, 10, "medio", "caida"], ["Planeta Rica", 1, 8, "medio", "baja"],
    ["Sahagún", 0, 8, "alto"], ["Montelíbano", 0, 5, "medio"], ["Tierralta", 0, 2, "bajo"]] },
  { codigo: "ATL", nombre: "Atlántico", capital: "Barranquilla", mercado: 520000, ventas: 104000, porConfirmar: true, munis: [
    ["Barranquilla", 1, 70, "alto"], ["Soledad", 1, 14, "alto"], ["Malambo", 1, 6, "medio", "caida"], ["Puerto Colombia", 1, 3, "medio", "baja"],
    ["Sabanalarga", 0, 4, "alto"], ["Galapa", 0, 2, "medio"], ["Baranoa", 0, 1, "medio"]] },
  { codigo: "MAG", nombre: "Magdalena", capital: "Santa Marta", mercado: 160000, ventas: 44800, porConfirmar: false, munis: [
    ["Santa Marta", 1, 68, "alto"], ["Ciénaga", 1, 12, "medio"], ["Fundación", 1, 7, "medio"], ["Plato", 1, 5, "bajo", "caida"],
    ["Zona Bananera", 0, 6, "alto"], ["El Banco", 0, 2, "medio"]] },
  { codigo: "CES", nombre: "Cesar", capital: "Valledupar", mercado: 150000, ventas: 37500, porConfirmar: false, munis: [
    ["Valledupar", 1, 70, "alto"], ["Aguachica", 1, 12, "medio"], ["Agustín Codazzi", 1, 7, "medio"], ["Curumaní", 1, 4, "bajo", "baja"],
    ["Bosconia", 0, 5, "medio"], ["La Jagua de Ibirico", 0, 2, "bajo"]] },
  { codigo: "SUC", nombre: "Sucre", capital: "Sincelejo", mercado: 110000, ventas: 27500, porConfirmar: false, munis: [
    ["Sincelejo", 1, 67, "alto"], ["Corozal", 1, 12, "medio"], ["Sampués", 1, 7, "medio"], ["Tolú", 1, 6, "medio", "caida"],
    ["San Onofre", 0, 5, "alto"], ["San Marcos", 0, 3, "medio"]] },
];
// Resto del país (suposición 2 de REQUISITOS): completa el mercado nacional con venta baja.
// Lo atienden cuentas nacionales (clientes sin asesor del equipo).
const OTROS = [
  { codigo: "ANT", nombre: "Antioquia", capital: "Medellín", mercado: 900000, ventas: 9000, munis: [["Medellín", 1, 70, "alto"], ["Rionegro", 1, 30, "medio"]] },
  { codigo: "BOG", nombre: "Bogotá D. C.", capital: "Bogotá", mercado: 1100000, ventas: 11000, munis: [["Bogotá", 1, 100, "alto"]] },
  { codigo: "VAL", nombre: "Valle del Cauca", capital: "Cali", mercado: 600000, ventas: 6522, munis: [["Cali", 1, 70, "alto"], ["Palmira", 1, 30, "medio"]] },
  { codigo: "SAN", nombre: "Santander", capital: "Bucaramanga", mercado: 393177, ventas: 4000, munis: [["Bucaramanga", 1, 70, "alto"], ["Floridablanca", 1, 30, "medio"]] },
];

// Asesores: [codigo, nombre, zona, peso relativo de meta, cumplimiento objetivo, activos, nuevos, recuperados]
// El número de asesores por zona es proporcional a su mercado (≈ 92.000 t por asesor), así las metas
// quedan parejas (±30 % de la media) y la participación objetivo de cada asesor es creíble (20–28 %).
// 7 por debajo del 100 % (§01): 3 en riesgo (80–99 %) y 4 críticos (< 80 %), concentrados donde la
// participación de la zona es más baja (Bolívar 15 %, Córdoba 19 %). Ver DECISIONES D-18.
const ASESORES = [
  ["A01", "Andrea Molina", "BOL", 1.0, 0.58, 36, 4, 8], ["A02", "Carlos Pérez", "BOL", 1.05, 0.56, 38, 3, 9],
  ["A03", "Diana Ríos", "BOL", 0.95, 0.82, 44, 6, 14], ["A04", "Felipe Navarro", "BOL", 1.0, 0.6, 33, 2, 7],
  ["A05", "Jorge Castillo", "COR", 1.05, 0.82, 46, 7, 15], ["A06", "Laura Gómez", "COR", 0.95, 1.02, 50, 9, 20],
  ["A07", "Miguel Torres", "COR", 1.0, 0.57, 31, 3, 6],
  ["A08", "Zulma Arias", "ATL", 0.95, 1.03, 50, 10, 19], ["A09", "Natalia Herrera", "ATL", 1.1, 1.04, 55, 12, 22],
  ["A10", "Óscar Ramírez", "ATL", 1.05, 0.83, 40, 5, 11], ["A11", "Paola Vargas", "ATL", 1.0, 1.01, 52, 10, 19],
  ["A12", "Ricardo Díaz", "ATL", 0.95, 1.02, 51, 11, 20], ["A13", "Sandra López", "ATL", 0.95, 1.01, 53, 8, 17],
  ["A14", "Tomás Rincón", "MAG", 1.05, 1.02, 48, 9, 16], ["A15", "Valentina Cruz", "MAG", 0.95, 1.01, 50, 10, 20],
  ["A16", "Wilson Peña", "CES", 0.95, 1.01, 51, 10, 18], ["A17", "Ximena Ortiz", "CES", 1.05, 1.02, 49, 9, 18],
  ["A18", "Yesid Mendoza", "SUC", 1.0, 1.01, 54, 11, 21],
].map(([codigo, nombre, zona, peso, cumpl, activos, nuevos, recuperados], i) => ({
  codigo, nombre, zona, peso, cumpl, activos, nuevos, recuperados, i,
}));

// Puntos iniciales (D-08). A02 queda en 190 para el paso 6 de la demo (190 -> 250 con «cliente nuevo»).
// A09 queda en nivel 5 (élite) para la mención del panel del administrador.
function puntosIniciales(a) {
  if (a.codigo === "A02") return 190;
  if (a.codigo === "A09") return 820;
  return Math.round((120 + ((a.i * 137) % 520)) / 10) * 10; // múltiplo de 10
}
const rachaInicial = (a) => (a.codigo === "A02" ? 2 : (a.i * 3) % 7);

const NIVELES = [
  { orden: 1, nombre: "Asesor en formación", puntos_min: 0, premio_simbolico: "Insignia de bienvenida" },
  { orden: 2, nombre: "Asesor junior", puntos_min: 200, premio_simbolico: "Insignia «Primeros pasos»" },
  { orden: 3, nombre: "Asesor consolidado", puntos_min: 400, premio_simbolico: "Insignia «Ritmo constante»" },
  { orden: 4, nombre: "Asesor senior", puntos_min: 600, premio_simbolico: "Insignia «Referente»" },
  { orden: 5, nombre: "Asesor élite", puntos_min: 800, premio_simbolico: "Insignia «Élite» y mención en el panel del administrador" },
];

const PARAMETROS = [
  ["participacion_objetivo_nacional", "0.10", "Participación objetivo del canal distribución (§01)"],
  ["periodo_inicio", "2026-01-01", "Primer mes del período de datos"],
  ["periodo_fin", "2026-07-01", "Último mes del período de datos (M)"],
  ["meta_equipo_mensual_t", "55000", "Meta mensual del equipo en toneladas (§03)"],
  ["mercado_total_t", String(MERCADO_TOTAL), "Referencia DANE; los cálculos usan la suma de municipios"],
  ["zona_horaria", "America/Bogota", "Zona horaria para la tarea del día"],
];

// ---------------------------------------------------------------------------
// 1) Departamentos y municipios
// ---------------------------------------------------------------------------
const departamentos = [];
const municipios = [];
function cargarDepto(d, zonaComercial) {
  const id = uid(`depto:${d.codigo}`);
  departamentos.push({
    id, codigo: d.codigo, nombre: d.nombre, capital: d.capital,
    participacion_objetivo: zonaComercial ? 0.25 : OBJETIVO_NACIONAL,
    participacion_por_confirmar: !!d.porConfirmar, zona_comercial: zonaComercial, es_muestra: true,
  });
  let acumulado = 0;
  d.munis.forEach(([nombre, compra, peso, pot, flag], k) => {
    const ultimo = k === d.munis.length - 1;
    const mercado = ultimo ? d.mercado - acumulado : Math.round((d.mercado * peso) / 100);
    acumulado += mercado;
    municipios.push({
      id: uid(`muni:${d.codigo}:${nombre}`), departamento_id: id, codigo: `${d.codigo}-${String(k + 1).padStart(2, "0")}`,
      nombre, es_capital: nombre === d.capital, mercado_t: mercado, potencial_constructivo: pot, es_muestra: true,
      _depto: d.codigo, _compra: !!compra, _flag: flag ?? null,
    });
  });
}
ZONAS.forEach((d) => cargarDepto(d, true));
OTROS.forEach((d) => cargarDepto(d, false));
const deptoPorCodigo = Object.fromEntries(departamentos.map((d) => [d.codigo, d]));

// ---------------------------------------------------------------------------
// 2) Metas: se calibran para que (a) la venta de cada zona sea la del PRD y
//    (b) la suma de metas sea ≈ 385.000 t (55.000 t/mes × 7). Ver DECISIONES D-18.
// ---------------------------------------------------------------------------
// En cada zona: meta_i = peso_i × k, con k tal que Σ cumplimiento_i × meta_i = venta de la zona.
const metaObjetivo = {};
for (const z of ZONAS) {
  const del = ASESORES.filter((a) => a.zona === z.codigo);
  const k = z.ventas / sum(del, (a) => a.peso * a.cumpl);
  del.forEach((a) => (metaObjetivo[a.codigo] = a.peso * k));
}

// ---------------------------------------------------------------------------
// 3) Territorio: municipios fuera de la capital completos a un asesor; la capital
//    se reparte en fracciones para que cada asesor tenga un mercado proporcional a su meta.
// ---------------------------------------------------------------------------
const asesoresRows = [];
const asesorMunicipios = [];
for (const z of ZONAS) {
  const del = ASESORES.filter((a) => a.zona === z.codigo);
  const metaZona = sum(del, (a) => metaObjetivo[a.codigo]);
  const objetivoMercado = Object.fromEntries(del.map((a) => [a.codigo, (z.mercado * metaObjetivo[a.codigo]) / metaZona]));
  const asignado = Object.fromEntries(del.map((a) => [a.codigo, 0]));
  const munisZona = municipios.filter((m) => m._depto === z.codigo);
  const capital = munisZona.find((m) => m.es_capital);
  const resto = munisZona.filter((m) => !m.es_capital).sort((x, y) => y.mercado_t - x.mercado_t);
  for (const m of resto) {
    const a = [...del].sort((x, y) => (objetivoMercado[y.codigo] - asignado[y.codigo]) - (objetivoMercado[x.codigo] - asignado[x.codigo]))[0];
    asignado[a.codigo] += m.mercado_t;
    asesorMunicipios.push({ asesor_id: uid(`asesor:${a.codigo}`), municipio_id: m.id, fraccion_mercado: 1, es_muestra: true, _a: a.codigo, _m: m });
  }
  let fracAcum = 0;
  del.forEach((a, k) => {
    const ultimo = k === del.length - 1;
    const frac = ultimo ? r4(1 - fracAcum) : r4((objetivoMercado[a.codigo] - asignado[a.codigo]) / capital.mercado_t);
    if (frac <= 0) throw new Error(`Fracción de capital no positiva para ${a.codigo}`);
    fracAcum = r4(fracAcum + frac);
    asignado[a.codigo] += frac * capital.mercado_t;
    asesorMunicipios.push({ asesor_id: uid(`asesor:${a.codigo}`), municipio_id: capital.id, fraccion_mercado: frac, es_muestra: true, _a: a.codigo, _m: capital });
  });
  for (const a of del) {
    const mercado = asignado[a.codigo];
    const part = r4(metaObjetivo[a.codigo] / mercado);
    a._mercado = mercado;
    a._part = part;
    a._meta = part * mercado; // lo que calculará la app: participación objetivo × mercado del asesor
    asesoresRows.push({
      id: uid(`asesor:${a.codigo}`), codigo: a.codigo, nombre: a.nombre, departamento_id: deptoPorCodigo[a.zona].id,
      participacion_objetivo: part, clientes_objetivo: 50, recuperados_objetivo: 20, nuevos_objetivo: 10,
      cobertura_objetivo: 0.8, es_muestra: true,
    });
  }
}

// Venta total de cada asesor en el período (cuadra exacto con la venta de su zona).
for (const z of ZONAS) {
  const del = ASESORES.filter((a) => a.zona === z.codigo);
  const bruto = del.map((a) => a.cumpl * metaObjetivo[a.codigo]);
  const escala = z.ventas / sum(bruto);
  let acum = 0;
  del.forEach((a, k) => {
    a._venta = k === del.length - 1 ? r3(z.ventas - acum) : r3(bruto[k] * escala);
    acum = r3(acum + a._venta);
  });
}

// ---------------------------------------------------------------------------
// 4) Clientes e historial mensual (ene–jul 2026)
// ---------------------------------------------------------------------------
const PRE = ["Ferretería", "Depósito", "Materiales", "Distribuidora", "Ferrecentro", "Construcentro", "Almacén"];
const SUF = ["El Progreso", "La Esquina", "San José", "El Constructor", "Don Pacho", "La 30", "Los Andes", "El Puerto", "La Bahía",
  "Santa Fe", "El Roble", "La Ceiba", "Mi Casa", "El Maestro", "Central", "Del Norte", "Del Caribe", "La Unión", "El Triunfo",
  "Buenavista", "La Nueva", "El Cacique", "Las Palmas", "Sol Caribe"];
const clientes = [];
const ventas = [];

function nombreUnico(usados) {
  for (let t = 0; t < 500; t++) {
    const n = `${pick(PRE)} ${pick(SUF)}`;
    if (!usados.has(n)) { usados.add(n); return n; }
  }
  const n = `${pick(PRE)} ${pick(SUF)} ${usados.size + 1}`;
  usados.add(n);
  return n;
}
function pickPeso(lista) {
  const total = sum(lista, (x) => x.peso);
  let x = rnd() * total;
  for (const it of lista) { x -= it.peso; if (x <= 0) return it; }
  return lista[0];
}
const telefono = () => (rnd() < 0.15 ? null : `300 000 ${String(Math.floor(rnd() * 10000)).padStart(4, "0")}`);
const direccion = () => (rnd() < 0.12 ? null : `Calle ${1 + Math.floor(rnd() * 90)} # ${1 + Math.floor(rnd() * 80)}-${10 + Math.floor(rnd() * 89)}`);
function fechaAntigua() {
  const y = 2019 + Math.floor(rnd() * 7); // 2019–2025
  const m = 1 + Math.floor(rnd() * 12);
  return `${y}-${String(m).padStart(2, "0")}-01`;
}

/** Escala el historial de un grupo de clientes para que sume exactamente `total` t. */
function escalarHistoriales(grupo, total) {
  const bruto = sum(grupo, (c) => sum(c._h));
  const k = total / bruto;
  grupo.forEach((c) => (c._h = c._h.map((v) => r3(v * k))));
  const dif = r3(total - sum(grupo, (c) => sum(c._h)));
  // Ajuste de redondeo sobre el mes más grande del cliente más grande.
  const mayor = grupo.reduce((a, b) => (sum(b._h) > sum(a._h) ? b : a));
  const idx = mayor._h.indexOf(Math.max(...mayor._h));
  mayor._h[idx] = r3(mayor._h[idx] + dif);
}

function emitir(c) {
  clientes.push({
    id: c.id, codigo: c.codigo, asesor_id: c.asesor_id, municipio_id: c.municipio_id, nombre: c.nombre, tipo: c.tipo,
    fecha_primera_compra: c.fecha_primera_compra ?? null, tamano_estimado_t: c.tamano_estimado_t ?? null,
    telefono: c.telefono ?? null, direccion: c.direccion ?? null, es_muestra: true,
  });
  (c._h ?? []).forEach((t, k) => {
    if (t > 0) {
      ventas.push({
        id: uid(`venta:${c.codigo}:${MESES[k]}`), cliente_id: c.id, periodo: MESES[k], toneladas: t,
        num_pedidos: Math.max(1, Math.round(t / between(8, 25))), es_muestra: true,
      });
    }
  });
}

for (const a of ASESORES) {
  const asesorId = uid(`asesor:${a.codigo}`);
  const asign = asesorMunicipios.filter((x) => x._a === a.codigo);
  const conCompra = asign.filter((x) => x._m._compra).map((x) => ({ m: x._m, peso: x._m.mercado_t * x.fraccion_mercado }));
  const sinCompra = asign.filter((x) => !x._m._compra).map((x) => x._m);
  const usados = new Set();
  const sesgo = a.cumpl - 1;
  const grupo = [];
  let n = 0;
  const nuevoCliente = (tipo, extra) => {
    n += 1;
    const codigo = `${a.codigo}-C${String(n).padStart(3, "0")}`;
    return { id: uid(`cliente:${codigo}`), codigo, asesor_id: asesorId, nombre: nombreUnico(usados), tipo, telefono: telefono(), direccion: direccion(), ...extra };
  };
  const regulares = a.activos - a.nuevos - a.recuperados;
  // Activos regulares: compran todo el período; el último mes define el color.
  for (let k = 0; k < regulares; k++) {
    const { m } = pickPeso(conCompra);
    const b = between(15, 125);
    const h = [0, 1, 2, 3, 4, 5].map(() => b * between(0.85, 1.15));
    const sinCompraJulio = rnd() < 0.06;
    const caida = m._flag === "caida" ? 0.55 : 1;
    const f = sinCompraJulio ? 0 : Math.max(0.4, (0.7 + rnd() * 0.65 + sesgo * 0.6) * caida);
    h.push(b * f);
    grupo.push(nuevoCliente("atendido", { municipio_id: m.id, fecha_primera_compra: fechaAntigua(), _h: h }));
  }
  // Nuevos: primera compra entre marzo y julio de 2026.
  for (let k = 0; k < a.nuevos; k++) {
    const { m } = pickPeso(conCompra);
    const inicio = 2 + Math.floor(rnd() * 5); // índice de mes 2..6
    const b = between(10, 70);
    const h = MESES.map((_, idx) => (idx < inicio ? 0 : b * between(0.8, 1.2)));
    grupo.push(nuevoCliente("atendido", { municipio_id: m.id, fecha_primera_compra: MESES[inicio], _h: h }));
  }
  // Recuperados: compraron en enero, 3 meses sin compra (feb–abr) y volvieron en mayo–julio.
  for (let k = 0; k < a.recuperados; k++) {
    const { m } = pickPeso(conCompra);
    const b = between(15, 90);
    const h = [b, 0, 0, 0, b * between(0.6, 1.0), b * between(0.7, 1.1), b * between(0.7, 1.3)];
    grupo.push(nuevoCliente("atendido", { municipio_id: m.id, fecha_primera_compra: fechaAntigua(), _h: h }));
  }
  // Por recuperar: compraron a inicio de año y no compran desde mayo.
  const nPorRecuperar = 5 + Math.floor(rnd() * 5);
  for (let k = 0; k < nPorRecuperar; k++) {
    const { m } = pickPeso(conCompra);
    const b = between(20, 100);
    const ultimo = 1 + Math.floor(rnd() * 3); // último mes con compra: feb, mar o abr
    const h = MESES.map((_, idx) => (idx <= ultimo ? b * between(0.8, 1.1) * (idx === ultimo ? 0.6 : 1) : 0));
    grupo.push(nuevoCliente("atendido", { municipio_id: m.id, fecha_primera_compra: fechaAntigua(), _h: h }));
  }
  escalarHistoriales(grupo, a._venta);
  grupo.forEach(emitir);
  // Potenciales: no atendidos, sin compras; primero en municipios sin compra. Uno sin dato de tamaño.
  for (let k = 0; k < 6; k++) {
    const m = k < 4 && sinCompra.length ? sinCompra[(k + a.i) % sinCompra.length] : pickPeso(conCompra).m;
    emitir(nuevoCliente("potencial", {
      municipio_id: m.id, tamano_estimado_t: k === 5 ? null : Math.round(between(30, 180)),
      telefono: k === 4 ? null : telefono(),
    }));
  }
}

// Cuentas nacionales del resto del país (sin asesor del equipo).
for (const d of OTROS) {
  const grupo = [];
  const munis = municipios.filter((m) => m._depto === d.codigo);
  let n = 0;
  for (const m of munis) {
    for (let k = 0; k < 3; k++) {
      n += 1;
      const codigo = `${d.codigo}-N${String(n).padStart(2, "0")}`;
      const b = between(50, 200);
      grupo.push({
        id: uid(`cliente:${codigo}`), codigo, asesor_id: null, municipio_id: m.id, nombre: `Cuenta nacional ${m.nombre} ${k + 1}`,
        tipo: "atendido", fecha_primera_compra: fechaAntigua(), telefono: null, direccion: null,
        _h: MESES.map(() => b * between(0.85, 1.15)),
      });
    }
  }
  escalarHistoriales(grupo, d.ventas);
  grupo.forEach(emitir);
}

// ---------------------------------------------------------------------------
// 5) Usuarios de demo, perfiles y puntos iniciales
// ---------------------------------------------------------------------------
const usuarios = [
  { email: "admin@ultracem.com", nombre: "Supervisor comercial", rol: "admin", asesor_id: null },
  ...ASESORES.map((a) => ({
    email: `${sinTildes(a.nombre).replace(/\s+/g, ".")}@ultracem.com`, nombre: a.nombre, rol: "asesor", asesor_id: uid(`asesor:${a.codigo}`),
  })),
];

function hoyBogota() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());
}
/** Días hábiles (lun–vie) anteriores a hoy, del más reciente al más antiguo. */
function diasHabilesPrevios(cantidad) {
  const out = [];
  const d = new Date(`${hoyBogota()}T12:00:00Z`);
  while (out.length < cantidad) {
    d.setUTCDate(d.getUTCDate() - 1);
    const dow = d.getUTCDay();
    if (dow >= 1 && dow <= 5) out.push(d.toISOString().slice(0, 10));
  }
  return out;
}
const puntosEventos = [];
for (const a of ASESORES) {
  let restante = puntosIniciales(a);
  const eventos = [];
  const tomar = (accion, puntos, max) => {
    let c = 0;
    while (restante >= puntos + 10 * (accion === "sugerencia_hecha" ? 0 : 1) && c < max) {
      eventos.push({ accion, puntos }); restante -= puntos; c++;
    }
  };
  tomar("nuevo", 50, 2);
  tomar("recuperado", 30, 2);
  tomar("subir_pedido", 20, 2);
  tomar("sugerencia_hecha", 10, 1000);
  if (restante !== 0) throw new Error(`Puntos sin repartir para ${a.codigo}`);
  // Las sugerencias hechas marcan los días de actividad: primero la racha (días seguidos hasta ayer),
  // luego un día hábil sin actividad y el resto más atrás.
  const racha = rachaInicial(a);
  const dias = diasHabilesPrevios(60);
  const sugerencias = eventos.filter((e) => e.accion === "sugerencia_hecha");
  const extras = eventos.filter((e) => e.accion !== "sugerencia_hecha");
  const fechas = [];
  for (let k = 0; k < sugerencias.length; k++) {
    if (k < racha) fechas.push(dias[k]);
    else fechas.push(dias[racha + 1 + Math.floor((k - racha) / 2)]);
  }
  sugerencias.forEach((e, k) => (e.fecha = fechas[k]));
  extras.forEach((e, k) => (e.fecha = fechas[Math.min(k, fechas.length - 1)] ?? dias[racha + 1]));
  [...sugerencias, ...extras].forEach((e, k) =>
    puntosEventos.push({
      id: uid(`puntos:${a.codigo}:${k}`), asesor_id: uid(`asesor:${a.codigo}`), fecha: e.fecha, accion: e.accion,
      puntos: e.puntos, tarea_item_id: null, es_muestra: true,
    }),
  );
}

// ---------------------------------------------------------------------------
// 6) Verificación (siempre se imprime)
// ---------------------------------------------------------------------------
function verificar() {
  const mercado = sum(municipios, (m) => m.mercado_t);
  const venta = r3(sum(ventas, (v) => v.toneladas));
  const part = venta / mercado;
  const oportunidad = OBJETIVO_NACIONAL * mercado - venta;
  console.log("== Verificación de la semilla ==");
  console.log(`Mercado total (municipios): ${fmt(mercado)} t  (esperado ${fmt(MERCADO_TOTAL)})`);
  console.log(`Ventas ene–jul: ${fmt(venta, 3)} t  (esperado ${fmt(VENTAS_TOTAL)})`);
  console.log(`Participación nacional: ${fmt(part * 100, 2)} %  · Oportunidad: ${fmt(oportunidad)} t  · Aporte por asesor: ${fmt(oportunidad / ASESORES.length)} t`);
  const metaTotal = sum(ASESORES, (a) => a._meta);
  const metaMedia = metaTotal / ASESORES.length;
  const desvMax = Math.max(...ASESORES.map((a) => Math.abs(a._meta / metaMedia - 1)));
  console.log(`Suma de metas de asesores: ${fmt(metaTotal)} t  (referencia 385.000 t = 55.000 t/mes × 7; ${fmt(metaTotal / 7)} t/mes)`);
  console.log(`Meta media ${fmt(metaMedia)} t · desviación máxima ${fmt(desvMax * 100, 1)} % (límite ±30 %)`);
  let bajo = 0, riesgo = 0, criticos = 0;
  for (const a of ASESORES) {
    const c = a._venta / a._meta;
    const estado = c >= 1 ? "Cumple" : c >= 0.8 ? "En riesgo" : "Crítico";
    if (c < 1) bajo++;
    if (c < 1 && c >= 0.8) riesgo++;
    if (c < 0.8) criticos++;
    const activos = clientes.filter((x) => x.asesor_id === uid(`asesor:${a.codigo}`) && x.tipo === "atendido").length;
    console.log(`  ${a.codigo} ${a.nombre.padEnd(16)} part.obj ${fmt(a._part * 100, 2).padStart(6)} % · mercado ${fmt(a._mercado).padStart(9)} t · meta ${fmt(a._meta).padStart(7)} t · venta ${fmt(a._venta).padStart(7)} t · ${fmt(c * 100, 1).padStart(5)} % ${estado} · atendidos ${activos}`);
  }
  console.log(`Asesores por debajo del 100 %: ${bajo} (${riesgo} en riesgo, ${criticos} críticos)`);
  for (const d of departamentos) {
    const ms = municipios.filter((m) => m.departamento_id === d.id);
    const mer = sum(ms, (m) => m.mercado_t);
    const ids = new Set(ms.map((m) => m.id));
    const cl = new Set(clientes.filter((c) => ids.has(c.municipio_id)).map((c) => c.id));
    const v = sum(ventas.filter((x) => cl.has(x.cliente_id)), (x) => x.toneladas);
    const cap = ms.find((m) => m.es_capital);
    console.log(`  ${d.nombre.padEnd(16)} mercado ${fmt(mer).padStart(9)} · venta ${fmt(v).padStart(7)} · part ${fmt((v / mer) * 100, 1)} % · capital ${fmt((cap.mercado_t / mer) * 100, 0)} %`);
  }
  const fraccionesMal = Object.entries(
    asesorMunicipios.reduce((acc, x) => ((acc[x.municipio_id] = r4((acc[x.municipio_id] ?? 0) + x.fraccion_mercado)), acc), {}),
  ).filter(([, f]) => f > 1.0001);
  console.log(`Clientes: ${clientes.length} (potenciales ${clientes.filter((c) => c.tipo === "potencial").length}, sin tamaño ${clientes.filter((c) => c.tipo === "potencial" && c.tamano_estimado_t == null).length}, sin teléfono ${clientes.filter((c) => !c.telefono).length})`);
  console.log(`Filas de ventas: ${ventas.length} · municipios: ${municipios.length} · asignaciones: ${asesorMunicipios.length} · eventos de puntos: ${puntosEventos.length}`);
  console.log(`Usuarios de demo: ${usuarios.length} (1 supervisor + ${usuarios.length - 1} asesores)`);
  const errores = [];
  if (mercado !== MERCADO_TOTAL) errores.push("mercado total");
  if (Math.abs(venta - VENTAS_TOTAL) > 0.001) errores.push("ventas totales");
  if (bajo !== 7 || riesgo !== 3 || criticos !== 4) errores.push("asesores bajo 100 % (deben ser 3 en riesgo y 4 críticos)");
  if (fraccionesMal.length) errores.push("fracciones de municipio > 1");
  if (Math.abs(metaTotal / META_EQUIPO_PERIODO - 1) > 0.01) errores.push("suma de metas (±1 % de 385.000 t)");
  if (desvMax > 0.3) errores.push("metas dispersas (> ±30 % de la media)");
  if (errores.length) { console.error(`ERROR en la semilla: ${errores.join(", ")}`); process.exit(1); }
  console.log("OK: las cifras cuadran con el PRD.");
}
verificar();

if (DRY_RUN) process.exit(0);

// ---------------------------------------------------------------------------
// 7) Carga en Supabase
// ---------------------------------------------------------------------------
try { process.loadEnvFile(".env.local"); } catch { /* opcional */ }
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const PASSWORD = process.env.SEED_DEMO_PASSWORD;
if (!URL || !SERVICE) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY (en .env.local o en el entorno).");
  process.exit(1);
}
if (!PASSWORD || PASSWORD.length < 8) {
  console.error("Falta SEED_DEMO_PASSWORD (mínimo 8 caracteres): es la contraseña común de los usuarios de demo.");
  process.exit(1);
}

const { createClient } = await import("@supabase/supabase-js");
const db = createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
const limpiar = (rows) => rows.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => !k.startsWith("_"))));

async function upsert(tabla, rows, onConflict) {
  const data = limpiar(rows);
  for (let i = 0; i < data.length; i += 500) {
    const { error } = await db.from(tabla).upsert(data.slice(i, i + 500), { onConflict });
    if (error) throw new Error(`${tabla}: ${error.message}`);
  }
  console.log(`  ${tabla}: ${data.length} filas`);
}

console.log("== Cargando en Supabase ==");
await upsert("parametros", PARAMETROS.map(([clave, valor, descripcion]) => ({ clave, valor, descripcion })), "clave");
await upsert("niveles", NIVELES, "orden");
await upsert("departamentos", departamentos, "id");
await upsert("municipios", municipios, "id");
await upsert("asesores", asesoresRows, "id");
await upsert("asesor_municipios", asesorMunicipios, "asesor_id,municipio_id");
await upsert("clientes", clientes, "id");
await upsert("ventas", ventas, "cliente_id,periodo");

// Usuarios de Auth (idempotente: si existe, se actualiza la contraseña).
// IMPORTANTE: @ultracem.com es el dominio real del cliente. Solo se usan auth.admin.createUser con
// email_confirm: true (el correo queda confirmado y Supabase NO envía confirmación) y
// auth.admin.updateUserById (no envía correos). Nunca usar inviteUserByEmail, generateLink,
// resetPasswordForEmail ni signUp aquí: esos sí envían correos.
const existentes = new Map();
for (let page = 1; page < 20; page++) {
  const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
  if (error) throw new Error(`auth.listUsers: ${error.message}`);
  data.users.forEach((u) => existentes.set(u.email, u.id));
  if (data.users.length < 200) break;
}
const perfiles = [];
for (const u of usuarios) {
  let id = existentes.get(u.email);
  if (id) {
    const { error } = await db.auth.admin.updateUserById(id, { password: PASSWORD, user_metadata: { nombre: u.nombre } });
    if (error) throw new Error(`auth.updateUser ${u.email}: ${error.message}`);
  } else {
    const { data, error } = await db.auth.admin.createUser({ email: u.email, password: PASSWORD, email_confirm: true, user_metadata: { nombre: u.nombre } });
    if (error) throw new Error(`auth.createUser ${u.email}: ${error.message}`);
    id = data.user.id;
  }
  perfiles.push({ id, nombre: u.nombre, email: u.email, rol: u.rol, asesor_id: u.asesor_id });
}
console.log(`  auth.users: ${perfiles.length} usuarios de demo`);
await upsert("perfiles", perfiles, "id");
await upsert("puntos_eventos", puntosEventos, "id");
console.log("Listo. Usuarios: admin@ultracem.com y nombre.apellido@ultracem.com (contraseña: SEED_DEMO_PASSWORD).");
