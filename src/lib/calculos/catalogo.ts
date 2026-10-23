/**
 * Catálogo de puntos y canjes (B14, D-32 a D-35). Funciones puras: sin BD ni reloj implícito.
 * - Nivel por puntos ACUMULADOS (nunca bajan). Saldo canjeable = acumulados − canjes no rechazados.
 * - Límite por asesor: cantidad por periodo calendario de Bogotá (mes, trimestre, semestre, año o total).
 * - Cupo de equipo: canjes no rechazados del premio en el mes calendario.
 * La base de datos repite estas reglas dentro de canjear_premio() (atómico, con bloqueo);
 * aquí se usan para pintar el estado de cada tarjeta y para validar formularios.
 */

export const TIPOS_PREMIO = ["merch", "experiencia", "descuento", "donacion"] as const;
export type TipoPremio = (typeof TIPOS_PREMIO)[number];
export const PERIODOS = ["mes", "trimestre", "semestre", "anio", "total"] as const;
export type Periodo = (typeof PERIODOS)[number];
export const ESTADOS_CANJE = ["en_revision", "aprobado", "entregado", "rechazado"] as const;
export type EstadoCanje = (typeof ESTADOS_CANJE)[number];

/**
 * Premios del catálogo inicial que tienen un icono generado en `public/premios/<clave>.webp` (D-52).
 * Se usa cuando el supervisor no ha subido una foto propia; un premio nuevo sin foto sigue con la
 * ilustración SVG de la galería.
 */
export const CLAVES_CON_ICONO = new Set([
  "llavero", "stickers-cemi", "libreta", "soporte-celular", "accesorio-cemi", "gorra", "mug", "sombrilla", "camiseta",
  "chaleco", "kit-pop", "power-bank", "tula", "donacion", "cemento-obra", "peluche-cemi", "morral", "chaqueta",
  "visita-planta", "bono-lavado", "bono-cine", "bono-restaurante", "bono-mercado", "bono-ropa", "bono-futbol", "bono-tecnologia",
]);
/** Ruta pública del icono generado, o null si el premio no tiene uno. */
export const iconoLocalPremio = (clave: string | null | undefined) => (clave && CLAVES_CON_ICONO.has(clave) ? `/premios/${clave}.webp` : null);

export const NOMBRE_TIPO: Record<TipoPremio, string> = { merch: "Artículo", experiencia: "Experiencia", descuento: "Bono de descuento", donacion: "Donación" };
export const NOMBRE_ESTADO_CANJE: Record<EstadoCanje, string> = { en_revision: "En revisión", aprobado: "Confirmado", entregado: "Entregado", rechazado: "Rechazado" };

/** «1 al mes», «2 al mes», «1 por trimestre», «1 en total». */
export function textoLimite(cantidad: number, periodo: Periodo): string {
  if (periodo === "total") return `${cantidad} en total`;
  const p = { mes: "al mes", trimestre: "por trimestre", semestre: "por semestre", anio: "al año" }[periodo];
  return `${cantidad} ${p}`;
}

export type PremioCatalogo = {
  id: string;
  clave: string | null;
  nombre: string;
  descripcion: string;
  tipo: TipoPremio;
  puntos: number;
  nivel_min: number;
  limite_cantidad: number;
  limite_periodo: Periodo;
  cupo_equipo_mes: number | null;
  ilustracion: string | null;
  imagen_path: string | null;
  aliado_por_confirmar: boolean;
  estado: "activo" | "pausado" | "eliminado";
  orden: number;
};
export type CanjeBase = { premio_id: string; puntos: number; estado: EstadoCanje; creado_en: string };

// ---------- Saldo ----------
export const puntosComprometidos = (canjes: readonly { puntos: number; estado: EstadoCanje }[]) =>
  canjes.filter((c) => c.estado !== "rechazado").reduce((s, c) => s + Number(c.puntos || 0), 0);

/** Saldo canjeable: nunca negativo en pantalla (si un ajuste lo dejara así, se muestra 0). */
export const saldoCanjeable = (acumulados: number, canjes: readonly { puntos: number; estado: EstadoCanje }[]) =>
  Math.max(0, acumulados - puntosComprometidos(canjes));

// ---------- Periodos (Bogotá, UTC−5 todo el año) ----------
const DESFASE_MS = 5 * 3600_000;

/** Instante de inicio del periodo que contiene `ahora` (o null si el límite es «total»). */
export function inicioPeriodo(periodo: Periodo, ahora: Date): Date | null {
  if (periodo === "total") return null;
  const b = new Date(ahora.getTime() - DESFASE_MS); // reloj de Bogotá leído como UTC
  const y = b.getUTCFullYear();
  const m = b.getUTCMonth();
  const mes = periodo === "mes" ? m : periodo === "trimestre" ? m - (m % 3) : periodo === "semestre" ? (m < 6 ? 0 : 6) : 0;
  return new Date(Date.UTC(y, mes, 1) + DESFASE_MS);
}

const enPeriodo = (c: CanjeBase, periodo: Periodo, ahora: Date) => {
  const ini = inicioPeriodo(periodo, ahora);
  return c.estado !== "rechazado" && (!ini || Date.parse(c.creado_en) >= ini.getTime());
};
export const usadosAsesor = (premio: Pick<PremioCatalogo, "id" | "limite_periodo">, canjesAsesor: readonly CanjeBase[], ahora: Date) =>
  canjesAsesor.filter((c) => c.premio_id === premio.id && enPeriodo(c, premio.limite_periodo, ahora)).length;
export const usadosEquipoMes = (premioId: string, canjesEquipo: readonly CanjeBase[], ahora: Date) =>
  canjesEquipo.filter((c) => c.premio_id === premioId && enPeriodo(c, "mes", ahora)).length;

// ---------- Estado de una tarjeta ----------
export type MotivoBloqueo = "pausado" | "nivel" | "limite" | "agotado" | "saldo";
export type EstadoTarjeta = { disponible: boolean; motivo: MotivoBloqueo | null; faltanPuntos: number; usados: number };

/**
 * Orden de las razones (la primera que aplique): pausado → nivel → límite del asesor → cupo del
 * equipo → saldo. El mismo orden que usa canjear_premio() en la base de datos.
 */
export function evaluarCanje(p: {
  premio: Pick<PremioCatalogo, "estado" | "nivel_min" | "puntos" | "limite_cantidad" | "cupo_equipo_mes">;
  nivelOrden: number;
  saldo: number;
  usadosAsesor: number;
  usadosEquipo: number;
}): EstadoTarjeta {
  const faltanPuntos = Math.max(0, p.premio.puntos - p.saldo);
  const r = (motivo: MotivoBloqueo | null): EstadoTarjeta => ({ disponible: motivo === null, motivo, faltanPuntos, usados: p.usadosAsesor });
  if (p.premio.estado !== "activo") return r("pausado");
  if (p.nivelOrden < p.premio.nivel_min) return r("nivel");
  if (p.usadosAsesor >= p.premio.limite_cantidad) return r("limite");
  if (p.premio.cupo_equipo_mes !== null && p.usadosEquipo >= p.premio.cupo_equipo_mes) return r("agotado");
  if (p.saldo < p.premio.puntos) return r("saldo");
  return r(null);
}

// ---------- Flujo de un canje ----------
/**
 * Canje directo (D-48): el canje queda confirmado al instante; el supervisor solo marca la entrega.
 * «en revisión» queda para canjes antiguos (antes de la migración 0006) y también se puede entregar.
 */
export type AccionCanje = "entregar";
const TRANSICIONES: Record<AccionCanje, { desde: EstadoCanje[]; hacia: EstadoCanje }> = {
  entregar: { desde: ["aprobado", "en_revision"], hacia: "entregado" },
};
/** Estado siguiente o null si la acción no aplica (un entregado o rechazado ya no cambia). */
export function siguienteEstado(actual: EstadoCanje, accion: AccionCanje): EstadoCanje | null {
  const t = TRANSICIONES[accion];
  return t && t.desde.includes(actual) ? t.hacia : null;
}
export const estadosDesde = (accion: AccionCanje) => TRANSICIONES[accion].desde;

/** Solo el supervisor gestiona el catálogo y los canjes. */
export const errorPermisoAdmin = (rol: string | null | undefined) => (rol === "admin" ? null : "Solo el supervisor puede gestionar premios y canjes.");

export function validarMotivoRechazo(x: unknown): { motivo: string } | { error: string } {
  const m = typeof x === "string" ? x.trim() : "";
  if (m.length < 3) return { error: "Escribe el motivo del rechazo (mínimo 3 caracteres)." };
  if (m.length > 300) return { error: "El motivo admite hasta 300 caracteres." };
  return { motivo: m };
}

// ---------- Formulario de premio ----------
export type DatosPremio = Omit<PremioCatalogo, "id" | "clave" | "imagen_path" | "estado" | "orden" | "aliado_por_confirmar"> & { aliado_por_confirmar: boolean };
export type ErroresPremio = Partial<Record<keyof DatosPremio | "imagen", string>>;

const entero = (x: unknown) => {
  const s = typeof x === "string" ? x.trim().replace(/\./g, "") : typeof x === "number" ? String(x) : "";
  return /^\d+$/.test(s) ? Number(s) : NaN;
};

export function validarPremio(f: Record<string, unknown>, ilustraciones: readonly string[]): { datos: DatosPremio } | { errores: ErroresPremio } {
  const e: ErroresPremio = {};
  const nombre = typeof f.nombre === "string" ? f.nombre.trim() : "";
  const descripcion = typeof f.descripcion === "string" ? f.descripcion.trim() : "";
  const tipo = f.tipo as TipoPremio;
  const puntos = entero(f.puntos);
  const nivel = entero(f.nivel_min);
  const cantidad = entero(f.limite_cantidad);
  const periodo = f.limite_periodo as Periodo;
  const cupoTxt = typeof f.cupo_equipo_mes === "string" ? f.cupo_equipo_mes.trim() : "";
  const cupo = cupoTxt === "" ? null : entero(cupoTxt);
  const ilu = typeof f.ilustracion === "string" && f.ilustracion !== "" ? f.ilustracion : null;

  if (nombre.length < 2 || nombre.length > 120) e.nombre = "El nombre debe tener entre 2 y 120 caracteres.";
  if (descripcion.length > 400) e.descripcion = "La descripción admite hasta 400 caracteres.";
  if (!TIPOS_PREMIO.includes(tipo)) e.tipo = "Elige un tipo.";
  if (!(puntos >= 1 && puntos <= 100000)) e.puntos = "Los puntos deben ser un número entero entre 1 y 100.000.";
  if (!(nivel >= 1 && nivel <= 5)) e.nivel_min = "Elige un nivel entre 1 y 5.";
  if (!(cantidad >= 1 && cantidad <= 99)) e.limite_cantidad = "La cantidad debe ser un entero entre 1 y 99.";
  if (!PERIODOS.includes(periodo)) e.limite_periodo = "Elige un periodo.";
  if (cupo !== null && !(cupo >= 1 && cupo <= 10000)) e.cupo_equipo_mes = "El cupo debe ser un entero entre 1 y 10.000, o vacío si no tiene cupo.";
  if (ilu !== null && !ilustraciones.includes(ilu)) e.ilustracion = "Elige una ilustración de la galería.";
  if (Object.keys(e).length) return { errores: e };
  return {
    datos: {
      nombre,
      descripcion,
      tipo,
      puntos,
      nivel_min: nivel,
      limite_cantidad: cantidad,
      limite_periodo: periodo,
      cupo_equipo_mes: cupo,
      ilustracion: ilu,
      aliado_por_confirmar: f.aliado_por_confirmar === "on" || f.aliado_por_confirmar === true,
    },
  };
}

// ---------- Imagen subida ----------
export const IMAGEN_MAX_BYTES = 2 * 1024 * 1024;
export const IMAGEN_TIPOS = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

/** Valida tipo declarado, tamaño y la firma real del archivo (los primeros bytes). */
export function validarImagen(tipo: string, tamano: number, cabecera: Uint8Array): { ext: string } | { error: string } {
  if (!(tipo in IMAGEN_TIPOS)) return { error: "La imagen debe ser JPG, PNG o WEBP." };
  if (!(tamano > 0)) return { error: "El archivo está vacío." };
  if (tamano > IMAGEN_MAX_BYTES) return { error: "La imagen pesa más de 2 MB." };
  const b = cabecera;
  const esJpg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const esPng = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  const esWebp = b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50;
  const ok = (tipo === "image/jpeg" && esJpg) || (tipo === "image/png" && esPng) || (tipo === "image/webp" && esWebp);
  if (!ok) return { error: "El archivo no parece una imagen JPG, PNG o WEBP válida." };
  return { ext: IMAGEN_TIPOS[tipo as keyof typeof IMAGEN_TIPOS] };
}
