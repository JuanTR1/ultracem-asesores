/**
 * Galería interna de ilustraciones de premios (B14, D-34). SVG propios en la paleta de la app
 * (azul #0B4A94, amarillo #FFC20E, tinta #17202B) con Cemi donde encaja. Sin logos de terceros:
 * los bonos de aliados usan íconos genéricos y el porcentaje como texto.
 * Sirve en servidor y cliente (sin estado). Las claves se validan en el servidor al guardar un premio.
 */
import type { ReactNode } from "react";

const A = "#0B4A94";
const A2 = "#1F6BC4";
const Y = "#FFC20E";
const T = "#17202B";
const W = "#FFFFFF";
const G = "#C9D3DF";
const FONDO_AZUL = "#E6EEF8";
const FONDO_AMARILLO = "#FFF4CC";
const st = { stroke: T, strokeWidth: 2.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

function MiniCemi({ x, y, s = 1, children }: { x: number; y: number; s?: number; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-22,-4 Q-22,-10 -14,-10 L14,-10 Q22,-10 22,-4 L25,30 Q25,36 18,36 L-18,36 Q-25,36 -25,30Z" fill={W} {...st} />
      <rect x="-24" y="16" width="48" height="10" fill={A} />
      <path d="M-18,-8 Q-18,-31 0,-31 Q18,-31 18,-8Z" fill={Y} {...st} />
      <circle cx="-7" cy="4" r="2.6" fill={T} />
      <circle cx="7" cy="4" r="2.6" fill={T} />
      <path d="M-5,10 Q0,14 5,10" fill="none" {...st} strokeWidth={2} />
      {children}
    </g>
  );
}
function Etiqueta({ x, y, texto }: { x: number; y: number; texto: string }) {
  const w = texto.length * 11 + 16;
  return (
    <g>
      <rect x={x} y={y} width={w} height="26" rx="13" fill={Y} {...st} strokeWidth={2} />
      <text x={x + w / 2} y={y + 18} textAnchor="middle" fontSize="16" fontWeight="800" fill={T} fontFamily="system-ui, sans-serif">
        {texto}
      </text>
    </g>
  );
}
const Fondo = ({ c }: { c: string }) => <rect width="160" height="120" fill={c} />;

type Ilus = { nombre: string; fondo: string; dibujo: ReactNode };

export const ILUSTRACIONES: Record<string, Ilus> = {
  llavero: {
    nombre: "Llavero",
    fondo: FONDO_AZUL,
    dibujo: (
      <>
        <circle cx="62" cy="34" r="13" fill="none" stroke={G} strokeWidth="5" />
        <path d="M70,44 L78,54" stroke={G} strokeWidth="4" />
        <rect x="70" y="50" width="34" height="56" rx="12" transform="rotate(-28 87 78)" fill={A} {...st} />
        <circle cx="84" cy="70" r="7" fill={Y} {...st} strokeWidth={2} />
        <path d="M86,88 l10,-5" stroke={W} strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  "stickers-cemi": {
    nombre: "Stickers de Cemi",
    fondo: FONDO_AMARILLO,
    dibujo: (
      <>
        <rect x="20" y="22" width="62" height="70" rx="10" transform="rotate(-8 51 57)" fill={W} {...st} />
        <MiniCemi x={51} y={58} s={0.9} />
        <rect x="88" y="34" width="50" height="50" rx="10" transform="rotate(10 113 59)" fill={A} {...st} />
        <path d="M113,44 l5,10 11,1.5 -8,7.5 2,11 -10,-5.5 -10,5.5 2,-11 -8,-7.5 11,-1.5z" fill={Y} />
        <circle cx="126" cy="96" r="11" fill={Y} {...st} />
        <circle cx="126" cy="96" r="4" fill={A} />
      </>
    ),
  },
  libreta: {
    nombre: "Libreta y bolígrafo",
    fondo: FONDO_AZUL,
    dibujo: (
      <>
        <rect x="40" y="16" width="64" height="88" rx="6" fill={A} {...st} />
        <rect x="40" y="60" width="64" height="12" fill={Y} />
        {[26, 38, 50, 80, 92].map((y) => (
          <circle key={y} cx="40" cy={y} r="3.5" fill={W} {...st} strokeWidth={1.5} />
        ))}
        <rect x="104" y="20" width="10" height="78" rx="4" transform="rotate(18 109 59)" fill={Y} {...st} />
        <path d="M117,93 l-3,10 -5,-8z" transform="rotate(18 109 59)" fill={T} />
      </>
    ),
  },
  "soporte-celular": {
    nombre: "Soporte de celular",
    fondo: FONDO_AMARILLO,
    dibujo: (
      <>
        <path d="M44,40 h-8 v40 h8 M116,40 h8 v40 h-8" fill="none" stroke={G} strokeWidth="6" strokeLinecap="round" />
        <path d="M80,92 v18 M66,110 h28" stroke={G} strokeWidth="6" strokeLinecap="round" />
        <rect x="46" y="14" width="68" height="84" rx="10" fill={T} />
        <rect x="51" y="20" width="58" height="72" rx="5" fill={FONDO_AZUL} />
        <path d="M58,80 Q70,60 80,62 T102,30" fill="none" stroke={A} strokeWidth="4" strokeLinecap="round" strokeDasharray="1 8" />
        <circle cx="102" cy="30" r="6" fill={Y} {...st} strokeWidth={2} />
      </>
    ),
  },
  "accesorio-cemi": {
    nombre: "Accesorio de Cemi",
    fondo: FONDO_AZUL,
    dibujo: (
      <>
        <MiniCemi x={74} y={60} s={1.25}>
          <rect x="-15" y="0" width="12" height="8" rx="3" fill={T} />
          <rect x="3" y="0" width="12" height="8" rx="3" fill={T} />
          <path d="M-3,3 h6" stroke={T} strokeWidth="2" />
          <path d="M-24,14 Q0,22 24,14 L24,20 Q0,28 -24,20Z" fill={Y} {...st} strokeWidth={2} />
        </MiniCemi>
        <path d="M121,26 h22 v10 a11,11 0 0 1 -22,0z" fill={Y} {...st} strokeWidth={2} />
        <path d="M121,30 h-5 a5,5 0 0 0 5,8 M143,30 h5 a5,5 0 0 1 -5,8" fill="none" {...st} strokeWidth={2} />
        <path d="M132,47 v6" {...st} strokeWidth={3} />
        <rect x="123" y="53" width="18" height="6" rx="2" fill={A} {...st} strokeWidth={2} />
      </>
    ),
  },
  gorra: {
    nombre: "Gorra",
    fondo: FONDO_AMARILLO,
    dibujo: (
      <>
        <path d="M34,78 Q34,30 80,30 Q122,30 124,74 Z" fill={A} {...st} />
        <path d="M30,78 Q80,66 140,82 Q120,96 70,92 Q36,90 30,78Z" fill={A2} {...st} />
        <circle cx="80" cy="30" r="5" fill={Y} {...st} strokeWidth={2} />
        <path d="M62,48 v10 a8,8 0 0 0 16,0 v-10" fill="none" stroke={Y} strokeWidth="5" strokeLinecap="round" />
      </>
    ),
  },
  mug: {
    nombre: "Mug o termo",
    fondo: FONDO_AZUL,
    dibujo: (
      <>
        <path d="M58,22 q-6,8 0,14 M74,18 q-6,8 0,14 M90,22 q-6,8 0,14" fill="none" stroke={G} strokeWidth="4" strokeLinecap="round" />
        <path d="M108,56 h10 a14,14 0 0 1 0,28 h-10" fill="none" {...st} strokeWidth={6} />
        <rect x="42" y="42" width="68" height="64" rx="10" fill={A} {...st} />
        <rect x="42" y="64" width="68" height="12" fill={Y} />
      </>
    ),
  },
  sombrilla: {
    nombre: "Sombrilla",
    fondo: FONDO_AMARILLO,
    dibujo: (
      <>
        <path d="M24,62 Q80,-6 136,62 Z" fill={A} {...st} />
        <path d="M52,62 Q80,0 108,62 Z" fill={Y} {...st} strokeWidth={2} />
        <path d="M80,10 v84 a10,10 0 0 1 -20,0" fill="none" {...st} strokeWidth={4} />
      </>
    ),
  },
  camiseta: {
    nombre: "Camiseta",
    fondo: FONDO_AZUL,
    dibujo: (
      <>
        <path d="M58,18 L36,28 L24,52 L42,60 L48,48 L48,106 L112,106 L112,48 L118,60 L136,52 L124,28 L102,18 Q80,32 58,18Z" fill={A} {...st} />
        <path d="M66,20 L80,40 L94,20" fill={Y} {...st} strokeWidth={2} />
        <circle cx="80" cy="50" r="2.5" fill={W} />
        <circle cx="80" cy="60" r="2.5" fill={W} />
      </>
    ),
  },
  chaleco: {
    nombre: "Chaleco reflectivo",
    fondo: FONDO_AZUL,
    dibujo: (
      <>
        <path d="M52,16 L40,30 L40,108 L76,108 L76,44 L62,16Z M108,16 L120,30 L120,108 L84,108 L84,44 L98,16Z" fill={Y} {...st} />
        <path d="M40,74 h36 M84,74 h36 M40,90 h36 M84,90 h36" stroke={G} strokeWidth="7" />
      </>
    ),
  },
  "kit-pop": {
    nombre: "Kit de muestras y POP",
    fondo: FONDO_AMARILLO,
    dibujo: (
      <>
        <rect x="24" y="56" width="80" height="50" rx="4" fill={A} {...st} />
        <path d="M24,56 l12,-14 h80 l-12,14z" fill={A2} {...st} />
        <rect x="38" y="30" width="22" height="32" rx="4" fill={W} {...st} strokeWidth={2} />
        <rect x="38" y="44" width="22" height="6" fill={A} />
        <rect x="64" y="34" width="22" height="28" rx="4" fill={W} {...st} strokeWidth={2} />
        <rect x="64" y="46" width="22" height="6" fill={A} />
        <path d="M118,22 v84" {...st} strokeWidth={3} />
        <path d="M118,24 h26 l-6,11 6,11 h-26z" fill={Y} {...st} strokeWidth={2} />
      </>
    ),
  },
  "power-bank": {
    nombre: "Power bank",
    fondo: FONDO_AZUL,
    dibujo: (
      <>
        <rect x="40" y="20" width="80" height="84" rx="14" fill={A} {...st} />
        {[0, 1, 2].map((i) => (
          <rect key={i} x={56} y={70 - i * 16} width="48" height="11" rx="3" fill={i < 2 ? Y : A2} />
        ))}
        <path d="M84,26 l-12,16 h9 l-6,14 14,-18 h-9z" fill={W} />
      </>
    ),
  },
  tula: {
    nombre: "Tula",
    fondo: FONDO_AMARILLO,
    dibujo: (
      <>
        <path d="M44,30 L116,30 L110,106 L50,106Z" fill={A} {...st} />
        <path d="M44,30 L80,10 L116,30" fill="none" stroke={Y} strokeWidth="4" strokeLinecap="round" />
        <path d="M50,40 h60" stroke={Y} strokeWidth="5" />
        <circle cx="80" cy="72" r="12" fill="none" stroke={W} strokeWidth="4" />
      </>
    ),
  },
  donacion: {
    nombre: "Donación",
    fondo: FONDO_AMARILLO,
    dibujo: (
      <>
        <path d="M80,74 C50,52 52,26 70,26 C76,26 80,32 80,36 C80,32 84,26 90,26 C108,26 110,52 80,74Z" fill={Y} {...st} />
        <path d="M22,84 Q46,76 66,90 L96,92 Q104,94 98,100 L70,100" fill="none" stroke={A} strokeWidth="7" strokeLinecap="round" />
        <path d="M22,98 Q50,112 80,110 Q110,108 138,88" fill="none" stroke={A} strokeWidth="7" strokeLinecap="round" />
      </>
    ),
  },
  "cemento-obra": {
    nombre: "Cemento para obra comunitaria",
    fondo: FONDO_AZUL,
    dibujo: (
      <>
        <path d="M92,58 L120,36 L148,58 V104 H92Z" fill={W} {...st} />
        <rect x="112" y="78" width="16" height="26" fill={Y} {...st} strokeWidth={2} />
        {[
          [14, 74],
          [50, 74],
          [32, 48],
        ].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <rect x={x} y={y} width="38" height="30" rx="6" fill={W} {...st} />
            <rect x={x} y={y + 12} width="38" height="8" fill={A} />
          </g>
        ))}
      </>
    ),
  },
  "peluche-cemi": {
    nombre: "Peluche de Cemi",
    fondo: FONDO_AMARILLO,
    dibujo: (
      <>
        <MiniCemi x={80} y={62} s={1.45}>
          <path d="M-20,-2 Q0,2 20,-2" fill="none" stroke={G} strokeWidth="1.5" strokeDasharray="3 3" />
          <circle cx="-12" cy="9" r="3" fill="#FF8C98" />
          <circle cx="12" cy="9" r="3" fill="#FF8C98" />
        </MiniCemi>
        <path d="M132,26 C124,18 116,26 124,34 L132,42 L140,34 C148,26 140,18 132,26Z" fill="#E5533D" {...st} strokeWidth={2} />
      </>
    ),
  },
  morral: {
    nombre: "Morral para laptop",
    fondo: FONDO_AZUL,
    dibujo: (
      <>
        <path d="M64,24 a16,14 0 0 1 32,0" fill="none" {...st} strokeWidth={5} />
        <rect x="40" y="24" width="80" height="84" rx="18" fill={A} {...st} />
        <rect x="52" y="62" width="56" height="34" rx="8" fill={A2} {...st} strokeWidth={2} />
        <path d="M56,72 h48" stroke={Y} strokeWidth="4" strokeLinecap="round" />
      </>
    ),
  },
  chaqueta: {
    nombre: "Chaqueta rompevientos",
    fondo: FONDO_AMARILLO,
    dibujo: (
      <>
        <path d="M60,16 Q80,6 100,16 L126,30 L138,96 L120,100 L114,60 L114,108 L46,108 L46,60 L40,100 L22,96 L34,30Z" fill={A} {...st} />
        <path d="M66,16 Q80,30 94,16" fill={A2} {...st} strokeWidth={2} />
        <path d="M80,28 V108" stroke={Y} strokeWidth="4" />
        <path d="M58,76 h14 M88,76 h14" stroke={W} strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  "visita-planta": {
    nombre: "Visita a la planta",
    fondo: FONDO_AZUL,
    dibujo: (
      <>
        <circle cx="132" cy="26" r="12" fill={Y} />
        <rect x="26" y="34" width="14" height="44" fill={G} {...st} strokeWidth={2} />
        <path d="M18,104 V64 L46,52 V64 L74,52 V64 L102,52 V104Z" fill={A} {...st} />
        <rect x="108" y="52" width="26" height="52" rx="12" fill={W} {...st} />
        <path d="M30,30 q6,-8 0,-14" fill="none" stroke={G} strokeWidth="4" strokeLinecap="round" />
        <MiniCemi x={74} y={86} s={0.55} />
      </>
    ),
  },
  "bono-lavado": {
    nombre: "Bono lavado",
    fondo: FONDO_AZUL,
    dibujo: (
      <>
        <path d="M20,86 V70 Q22,60 34,58 L48,42 H96 L112,58 Q130,60 134,70 V86Z" fill={A} {...st} />
        <path d="M54,48 H76 V58 H46Z M82,48 H94 L104,58 H82Z" fill={FONDO_AZUL} />
        <circle cx="46" cy="88" r="10" fill={T} />
        <circle cx="110" cy="88" r="10" fill={T} />
        {[
          [36, 28, 6],
          [58, 22, 4],
          [120, 34, 7],
        ].map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} fill={W} stroke={A2} strokeWidth="2" />
        ))}
        <Etiqueta x={100} y={6} texto="20%" />
      </>
    ),
  },
  "bono-cine": {
    nombre: "Bono cine",
    fondo: FONDO_AMARILLO,
    dibujo: (
      <>
        <rect x="22" y="30" width="78" height="46" rx="6" transform="rotate(-10 61 53)" fill={A} {...st} />
        <rect x="52" y="48" width="84" height="48" rx="6" fill={Y} {...st} />
        <path d="M70,48 v48" stroke={T} strokeWidth="2" strokeDasharray="4 4" />
        <text x="104" y="80" textAnchor="middle" fontSize="22" fontWeight="800" fill={T} fontFamily="system-ui, sans-serif">
          2x1
        </text>
      </>
    ),
  },
  "bono-restaurante": {
    nombre: "Bono restaurante",
    fondo: FONDO_AZUL,
    dibujo: (
      <>
        <circle cx="72" cy="66" r="34" fill={W} {...st} />
        <circle cx="72" cy="66" r="22" fill="none" stroke={G} strokeWidth="3" />
        <path d="M24,40 v20 a6,6 0 0 0 12,0 v-20 M30,60 v44" fill="none" stroke={A} strokeWidth="4" strokeLinecap="round" />
        <path d="M118,40 q12,14 0,34 v30" fill="none" stroke={A} strokeWidth="5" strokeLinecap="round" />
        <Etiqueta x={96} y={8} texto="20%" />
      </>
    ),
  },
  "bono-mercado": {
    nombre: "Bono mercado",
    fondo: FONDO_AMARILLO,
    dibujo: (
      <>
        <path d="M18,32 H32 L44,84 H112 L124,46 H38" fill="none" stroke={A} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="52" y="52" width="16" height="22" rx="3" fill={Y} {...st} strokeWidth={2} />
        <rect x="74" y="56" width="22" height="18" rx="3" fill={A2} {...st} strokeWidth={2} />
        <circle cx="52" cy="100" r="8" fill={T} />
        <circle cx="104" cy="100" r="8" fill={T} />
        <Etiqueta x={96} y={8} texto="10%" />
      </>
    ),
  },
  "bono-ropa": {
    nombre: "Bono ropa o deportes",
    fondo: FONDO_AZUL,
    dibujo: (
      <>
        <path d="M22,90 Q24,70 40,68 L60,62 Q66,74 82,76 L118,84 Q132,88 132,100 H22Z" fill={A} {...st} />
        <path d="M22,100 H132" stroke={W} strokeWidth="6" />
        <path d="M62,70 l6,8 M70,66 l6,8" stroke={Y} strokeWidth="3" strokeLinecap="round" />
        <Etiqueta x={96} y={12} texto="20%" />
      </>
    ),
  },
  "bono-futbol": {
    nombre: "Bono fútbol",
    fondo: FONDO_AMARILLO,
    dibujo: (
      <>
        <circle cx="62" cy="66" r="34" fill={W} {...st} />
        <path d="M62,52 l13,9 -5,15 h-16 l-5,-15z" fill={T} />
        <path d="M62,52 V33 M75,61 l18,-6 M70,76 l11,16 M54,76 l-11,16 M49,61 l-18,-6" stroke={T} strokeWidth="2.5" />
        <Etiqueta x={96} y={16} texto="15%" />
      </>
    ),
  },
  "bono-tecnologia": {
    nombre: "Bono tecnología",
    fondo: FONDO_AZUL,
    dibujo: (
      <>
        <rect x="22" y="34" width="92" height="60" rx="6" fill={T} />
        <rect x="28" y="40" width="80" height="48" rx="3" fill={A2} />
        <path d="M12,100 H124 L116,108 H20Z" fill={G} {...st} strokeWidth={2} />
        <path d="M50,64 l12,10 24,-22" fill="none" stroke={Y} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <Etiqueta x={98} y={8} texto="20%" />
      </>
    ),
  },
  regalo: {
    nombre: "Regalo",
    fondo: FONDO_AMARILLO,
    dibujo: (
      <>
        <rect x="38" y="50" width="84" height="56" rx="6" fill={A} {...st} />
        <rect x="32" y="36" width="96" height="20" rx="5" fill={A2} {...st} />
        <path d="M80,36 V106" stroke={Y} strokeWidth="10" />
        <path d="M80,36 q-26,-24 -26,-4 q0,6 26,4 q26,2 26,-4 q0,-20 -26,4z" fill={Y} {...st} strokeWidth={2} />
      </>
    ),
  },
};

export const CLAVES_ILUSTRACION = Object.keys(ILUSTRACIONES);

/** Ilustración de un premio (o el regalo genérico si la clave no existe). Decorativa por defecto. */
export function IlustracionPremio({ clave, className, titulo }: { clave: string | null; className?: string; titulo?: string }) {
  const il = ILUSTRACIONES[clave ?? ""] ?? ILUSTRACIONES.regalo;
  return (
    <svg viewBox="0 0 160 120" className={className} role={titulo ? "img" : undefined} aria-label={titulo} aria-hidden={titulo ? undefined : true} preserveAspectRatio="xMidYMid slice">
      <Fondo c={il.fondo} />
      {il.dibujo}
    </svg>
  );
}
