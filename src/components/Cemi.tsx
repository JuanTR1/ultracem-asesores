/**
 * Cemi, la mascota · variante B · logo (D-11, D-17, D-23; docs/diseno/propuesta-cemi/EVALUACION.md §6).
 * Bulto blanco, franja azul con el logo de Ultracem en blanco,
 * casco amarillo. 5 estados según el avance del día (REQUISITOS §4.7). Nunca está triste:
 * el estado más bajo es «descansando». Contorno blanco tipo calcomanía para que se lea sobre el azul.
 */
export type EstadoCemi = "descansando" | "atento" | "contento" | "feliz" | "cumplida";

export const CEMI_ESTADOS: Record<EstadoCemi, { nombre: string; mensaje: string }> = {
  descansando: { nombre: "Descansando", mensaje: "Vamos por la primera visita del día." },
  atento: { nombre: "Atento", mensaje: "Ya arrancamos. Sigue así." },
  contento: { nombre: "Contento", mensaje: "Buen ritmo. Tu meta está cerca." },
  feliz: { nombre: "Feliz", mensaje: "¡Vas volando! Falta muy poco." },
  cumplida: { nombre: "¡Meta cumplida!", mensaje: "¡Lo lograste! Cemi está de fiesta." },
};

const AZUL = "#0B4A94";
const TINTA = "#17202B";
const AMARILLO = "#FFC20E";
const AMARILLO_BORDE = "#E5A800";
const BLANCO = "#FFFFFF";
const MEJILLA = "#FF8C98";
const CUERPO = "M42,70 Q42,60 56,58 L144,58 Q158,60 158,70 L167,186 Q168,203 150,205 L50,205 Q32,203 33,186 Z";
const CASCO = "M50,64 Q50,16 100,16 Q150,16 150,64 Z";
/**
 * Logo de Ultracem vectorizado de public/logo-ultracem.png (coordenadas en píxeles del PNG, 414 × 148).
 * Provisional: cuando Ultracem entregue el logo oficial en SVG, reemplazar LOGO_ISOTIPO y LOGO_PALABRA (D-23).
 * Desde 96 px va el logo completo; por debajo, solo el isotipo (prop `marca` para forzarlo).
 */
export const LOGO_ISOTIPO =
  "M64.2,35.0 67.0,34.6 67.7,35.0 67.6,36.0 51.8,59.0 48.9,64.0 47.7,67.0 46.7,73.0 47.6,78.0 49.5,82.0 53.0,86.5 59.0,91.4 66.0,95.2 70.0,96.3 74.0,96.6 77.0,96.5 81.0,95.3 85.0,92.7 89.0,88.7 106.8,63.0 108.0,62.1 109.3,65.0 110.3,73.0 109.3,82.0 108.0,86.4 105.5,92.0 103.1,96.0 98.0,101.9 91.0,107.2 84.0,110.4 80.0,111.5 73.0,112.5 69.0,112.5 62.0,111.4 58.0,110.3 52.0,107.5 48.1,105.0 44.0,101.6 40.7,98.0 35.7,90.0 33.7,85.0 32.6,80.0 32.0,73.0 32.6,67.0 34.8,59.0 36.6,55.0 40.6,49.0 47.0,42.7 55.0,37.8 60.0,36.0ZM84.6,35.0 86.0,34.5 89.0,34.6 97.0,39.8 99.8,42.0 101.0,43.5 101.6,47.0 100.3,50.0 81.2,78.0 77.0,83.9 75.5,85.0 73.0,85.7 70.0,85.1 61.0,79.0 59.8,78.0 58.6,76.0 58.4,73.0 59.7,70.0 80.0,40.4 83.0,36.2Z";
export const LOGO_PALABRA =
  "M258.3,67.0 265.0,67.0 266.5,68.0 280.1,100.0 280.2,101.0 279.0,101.5 271.0,101.4 270.0,100.7 267.7,96.0 265.0,95.5 255.0,95.9 252.0,101.4 244.0,101.5 242.6,101.0 242.6,100.0 255.8,69.0 257.0,67.3ZM291.1,67.0 298.0,66.5 303.0,67.7 308.0,70.8 309.9,73.0 310.0,74.0 304.0,78.8 303.0,78.9 300.0,76.6 297.0,75.6 294.0,75.6 291.2,77.0 288.7,80.0 287.8,83.0 287.8,86.0 288.8,89.0 290.0,90.7 292.0,92.3 295.0,93.3 299.0,92.7 303.0,89.8 304.0,89.7 306.0,91.0 310.1,94.0 310.2,95.0 309.5,96.0 307.0,98.6 304.0,100.5 298.0,102.2 292.0,102.1 287.0,100.3 284.0,98.4 280.0,93.7 277.7,87.0 277.7,82.0 278.7,78.0 280.8,74.0 283.4,71.0 287.0,68.5ZM124.5,68.0 125.0,67.5 127.0,67.3 132.0,67.3 133.7,68.0 134.0,86.0 134.5,89.0 136.0,91.8 139.0,93.3 142.0,93.2 144.0,92.2 145.2,91.0 146.0,89.0 146.5,68.0 148.0,67.3 154.0,67.3 156.0,67.8 156.3,76.0 156.3,87.0 155.9,90.0 154.4,95.0 152.4,98.0 149.0,100.4 144.0,102.0 139.0,102.3 134.0,101.5 131.0,100.3 128.0,98.1 125.9,95.0 124.7,92.0 124.3,87.0ZM159.9,68.0 161.0,67.4 167.0,67.3 169.3,68.0 169.6,92.0 171.0,93.0 180.0,93.2 180.7,95.0 180.5,101.0 178.0,101.5 162.0,101.5 160.0,101.0ZM177.9,68.0 180.0,67.3 189.0,67.3 206.0,67.3 207.8,68.0 208.1,73.0 207.8,75.0 206.0,75.7 199.0,75.8 198.0,76.5 197.7,90.0 197.4,101.0 196.0,101.5 191.0,101.5 188.3,101.0 188.0,99.0 187.9,77.0 187.0,75.9 179.0,75.7 178.0,75.2 177.6,74.0ZM209.8,68.0 212.0,67.3 231.0,67.5 236.0,69.8 238.4,72.0 240.1,76.0 240.1,82.0 238.3,86.0 234.1,90.0 240.6,100.0 240.8,101.0 240.0,101.4 237.0,101.5 231.0,101.4 230.0,101.0 224.0,92.2 222.0,91.3 219.7,92.0 219.5,100.0 219.0,101.3 212.0,101.5 209.9,101.0 209.5,73.0ZM313.5,68.0 315.0,67.3 332.0,67.3 339.0,67.3 340.8,68.0 341.0,74.0 340.7,75.0 340.0,75.4 325.0,75.5 323.4,76.0 323.0,77.0 323.1,79.0 324.0,80.3 337.0,80.4 339.0,81.0 339.3,84.0 339.0,87.3 337.0,88.0 326.0,88.0 324.0,88.2 323.2,89.0 323.1,92.0 324.0,93.1 339.0,93.3 341.0,93.8 341.3,97.0 341.0,101.0 340.0,101.5 332.0,101.5 315.0,101.5 313.6,101.0 313.3,95.0ZM344.6,68.0 346.0,67.3 353.0,67.3 355.0,67.8 361.4,78.0 362.0,78.8 363.0,79.1 369.6,69.0 371.0,67.5 379.0,67.3 380.8,68.0 381.0,100.0 380.0,101.4 372.0,101.3 371.3,100.0 371.3,96.0 371.0,84.4 369.7,85.0 363.0,94.7 362.0,94.6 361.5,94.0 355.0,84.5 354.2,85.0 354.0,86.0 354.0,100.0 353.7,101.0 352.0,101.5 348.0,101.5 346.0,101.5 344.7,101.0ZM220.0,75.8 219.5,78.0 219.5,82.0 220.0,83.2 227.0,83.4 229.0,82.6 230.2,81.0 230.4,80.0 230.2,78.0 229.0,76.6 226.0,75.6ZM261.0,80.3 258.8,85.0 258.4,87.0 259.0,87.8 262.0,88.0 264.0,87.5 264.2,86.0 262.1,81.0Z";
/** Logo completo centrado en la franja (116 de ancho) · isotipo solo (28 de alto). */
const POS_LOGO = "translate(31.4 137.6) scale(0.3324)";
const POS_ISOTIPO = "translate(74.5 135.6) scale(0.359)";
/** Grosor extra del contorno blanco (4,5 por lado). */
const HALO = 9;

type Pose = { izq: string; mi: [number, number]; der: string; md: [number, number] };
const POSES: Record<EstadoCemi, Pose> = {
  // brazos abajo
  descansando: { izq: "M36,124 Q18,140 20,158", mi: [20, 162], der: "M164,124 Q182,140 180,158", md: [180, 162] },
  // saluda con la mano derecha
  atento: { izq: "M36,124 Q18,140 20,158", mi: [20, 162], der: "M164,122 Q190,114 184,92", md: [184, 86] },
  // brazos a media altura
  contento: { izq: "M36,122 Q16,128 16,112", mi: [16, 106], der: "M164,122 Q184,128 184,112", md: [184, 106] },
  // brazos arriba
  feliz: { izq: "M36,118 Q16,110 16,90", mi: [16, 84], der: "M164,118 Q184,110 184,90", md: [184, 84] },
  // brazos en V, más altos
  cumplida: { izq: "M38,116 Q18,98 20,66", mi: [20, 60], der: "M162,116 Q182,98 180,66", md: [180, 60] },
};

const ANIMACION = `@keyframes cemi-salto{0%,100%{transform:translateY(0)}25%{transform:translateY(-14px)}50%{transform:translateY(0)}70%{transform:translateY(-6px)}85%{transform:translateY(0)}}@keyframes cemi-confeti{0%{opacity:0;transform:translateY(-10px)}30%{opacity:1}100%{opacity:1;transform:translateY(0)}}.cemi-salta{animation:cemi-salto 1.2s ease-out 1}.cemi-confeti{animation:cemi-confeti 1.2s ease-out 1}@media (prefers-reduced-motion:reduce){.cemi-salta,.cemi-confeti{animation:none}}`;

function Halo({ p }: { p: Pose }) {
  return (
    <g fill={BLANCO} stroke={BLANCO} strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx="72" cy="208" rx="21.5" ry="12.5" />
      <ellipse cx="128" cy="208" rx="21.5" ry="12.5" />
      <path d={CUERPO} strokeWidth={5 + HALO} />
      <path d={p.izq} fill="none" strokeWidth={8 + HALO} />
      <path d={p.der} fill="none" strokeWidth={8 + HALO} />
      <circle cx={p.mi[0]} cy={p.mi[1]} r="8" strokeWidth={3.5 + HALO} />
      <circle cx={p.md[0]} cy={p.md[1]} r="8" strokeWidth={3.5 + HALO} />
      <path d={CASCO} strokeWidth={3.5 + HALO} />
      <rect x="38" y="58" width="124" height="13" rx="6.5" strokeWidth={3.5 + HALO} />
    </g>
  );
}

function Brazos({ p }: { p: Pose }) {
  return (
    <>
      <g fill="none" stroke={AZUL} strokeWidth="8" strokeLinecap="round">
        <path d={p.izq} />
        <path d={p.der} />
      </g>
      <g fill={BLANCO} stroke={AZUL} strokeWidth="3.5">
        <circle cx={p.mi[0]} cy={p.mi[1]} r="8" />
        <circle cx={p.md[0]} cy={p.md[1]} r="8" />
      </g>
    </>
  );
}

function Cara({ estado }: { estado: EstadoCemi }) {
  const linea = { fill: "none", stroke: TINTA, strokeWidth: 5, strokeLinecap: "round" as const };
  const mejillas = (
    <>
      <ellipse cx="60" cy="119" rx="9" ry="6.5" fill={MEJILLA} fillOpacity="0.6" />
      <ellipse cx="140" cy="119" rx="9" ry="6.5" fill={MEJILLA} fillOpacity="0.6" />
    </>
  );
  const ojos = (r: number) => (
    <>
      <circle cx="77" cy="100" r={r} fill={TINTA} />
      <circle cx="123" cy="100" r={r} fill={TINTA} />
      <circle cx="80" cy="96.5" r="2.8" fill={BLANCO} />
      <circle cx="126" cy="96.5" r="2.8" fill={BLANCO} />
    </>
  );
  const ojosFelices = (
    <>
      <path d="M67,104 Q77,90 87,104" {...linea} />
      <path d="M113,104 Q123,90 133,104" {...linea} />
    </>
  );
  switch (estado) {
    case "descansando":
      return (
        <>
          <path d="M67,101 Q77,110 87,101" {...linea} />
          <path d="M113,101 Q123,110 133,101" {...linea} />
          <path d="M93,126 Q100,131 107,126" {...linea} />
        </>
      );
    case "atento":
      return (
        <>
          {ojos(8)}
          <path d="M87,122 Q100,132 113,122" {...linea} />
        </>
      );
    case "contento":
      return (
        <>
          {mejillas}
          {ojos(8.5)}
          <path d="M80,118 Q100,144 120,118" {...linea} />
        </>
      );
    case "feliz":
      return (
        <>
          {mejillas}
          {ojosFelices}
          <path d="M78,117 Q100,154 122,117 Z" fill={TINTA} stroke={TINTA} strokeWidth="4" strokeLinejoin="round" />
          <path d="M89,134 Q100,127 111,134 Q100,147 89,134 Z" fill="#FF6B7A" />
        </>
      );
    case "cumplida":
      return (
        <>
          {mejillas}
          {ojosFelices}
          <path d="M74,115 Q100,162 126,115 Z" fill={TINTA} stroke={TINTA} strokeWidth="4" strokeLinejoin="round" />
          <path d="M87,137 Q100,128 113,137 Q100,152 87,137 Z" fill="#FF6B7A" />
        </>
      );
  }
}

function Confeti() {
  return (
    <g className="cemi-confeti" stroke={BLANCO} strokeWidth="2" paintOrder="stroke">
      <rect x="22" y="22" width="12" height="6" rx="2" fill={AMARILLO} transform="rotate(-20 28 25)" />
      <rect x="168" y="20" width="12" height="6" rx="2" fill={AZUL} transform="rotate(30 174 23)" />
      <rect x="6" y="104" width="12" height="6" rx="2" fill={AZUL} transform="rotate(45 12 107)" />
      <rect x="182" y="104" width="12" height="6" rx="2" fill={AMARILLO} transform="rotate(-25 188 107)" />
      <rect x="40" y="2" width="12" height="6" rx="2" fill={AZUL} transform="rotate(60 46 5)" />
      <rect x="148" y="2" width="12" height="6" rx="2" fill={AMARILLO} transform="rotate(-10 154 5)" />
      <circle cx="34" cy="138" r="4" fill={AMARILLO} />
      <circle cx="168" cy="140" r="4" fill={AZUL} />
    </g>
  );
}

const ZETAS = "M150,38 H162 L150,52 H162 M168,18 H176 L168,28 H176";

export function Cemi({
  estado = "contento",
  tamano = 120,
  className,
  decorativo = false,
  marca,
  x,
  y,
}: {
  estado?: EstadoCemi;
  /** Ancho en px (manual: 120 tarjeta principal, 64 mensajes, 32 avisos). */
  tamano?: number;
  className?: string;
  /** true si el texto de al lado ya dice el estado (se oculta a lectores de pantalla). */
  decorativo?: boolean;
  /** Logo completo en la franja. Por defecto desde 96 px; por debajo, solo el isotipo. */
  marca?: boolean;
  /** Posición cuando Cemi va anidado dentro de otro SVG (escenas de carga, D-38). */
  x?: number;
  y?: number;
}) {
  const cumplida = estado === "cumplida";
  const conMarca = marca ?? tamano >= 96;
  const p = POSES[estado];
  const a11y = decorativo
    ? { "aria-hidden": true as const }
    : { role: "img" as const, "aria-label": `Cemi ${CEMI_ESTADOS[estado].nombre.toLowerCase()}` };
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 230"
      width={tamano}
      height={Math.round((tamano * 230) / 200)}
      x={x}
      y={y}
      overflow={x !== undefined ? "visible" : undefined}
      className={className}
      {...a11y}
    >
      {cumplida && <style>{ANIMACION}</style>}
      <ellipse cx="100" cy="222" rx={cumplida ? 40 : 58} ry="5" fill={TINTA} fillOpacity="0.14" />
      {cumplida && <Confeti />}
      <g transform={cumplida ? "translate(0,-10)" : undefined}>
        <g className={cumplida ? "cemi-salta" : undefined}>
          <g transform={estado === "descansando" ? "rotate(-6 100 120)" : undefined}>
            <Halo p={p} />
            <ellipse cx="72" cy="208" rx="17" ry="8" fill={TINTA} />
            <ellipse cx="128" cy="208" rx="17" ry="8" fill={TINTA} />
            <path d={CUERPO} fill={BLANCO} />
            <polygon points="35,144 165,144 167,180 33,180" fill={AZUL} />
            {conMarca ? (
              <path d={LOGO_ISOTIPO + LOGO_PALABRA} fill={BLANCO} fillRule="evenodd" transform={POS_LOGO} />
            ) : (
              <path d={LOGO_ISOTIPO} fill={BLANCO} fillRule="evenodd" transform={POS_ISOTIPO} />
            )}
            <path d={CUERPO} fill="none" stroke={AZUL} strokeWidth="5" strokeLinejoin="round" />
            <path d="M42,70 L56,58 L60,74 Z" fill="#E8F0FA" />
            <path d="M158,70 L144,58 L140,74 Z" fill="#E8F0FA" />
            <Brazos p={p} />
            <Cara estado={estado} />
            <path d={CASCO} fill={AMARILLO} stroke={AMARILLO_BORDE} strokeWidth="3.5" strokeLinejoin="round" />
            <rect x="93" y="17" width="14" height="44" fill={AMARILLO_BORDE} />
            <rect x="38" y="58" width="124" height="13" rx="6.5" fill={AMARILLO} stroke={AMARILLO_BORDE} strokeWidth="3.5" />
            {cumplida && (
              <path
                d="M100,25 L104,34.5 L114,35.3 L106.4,41.8 L108.8,51.6 L100,46.3 L91.2,51.6 L93.6,41.8 L86,35.3 L96,34.5 Z"
                fill={BLANCO}
                stroke={AMARILLO_BORDE}
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
            )}
          </g>
          {estado === "descansando" && (
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d={ZETAS} stroke={BLANCO} strokeWidth="9" />
              <path d={ZETAS} stroke={AZUL} strokeWidth="3.5" />
            </g>
          )}
        </g>
      </g>
    </svg>
  );
}
