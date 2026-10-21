/**
 * Cemi, la mascota (D-11, D-17). Dibujo tomado del diseño «Ultracem Asesores»:
 * bulto blanco, franja azul con «ULTRACEM», casco amarillo. 5 estados según el avance
 * del día (REQUISITOS §4.7). Nunca está triste: el estado más bajo es «descansando».
 */
export type EstadoCemi = "descansando" | "atento" | "contento" | "feliz" | "cumplida";

export const CEMI_ESTADOS: Record<EstadoCemi, { nombre: string; mensaje: string }> = {
  descansando: { nombre: "Descansando", mensaje: "Buenos días. Vamos por la primera consulta." },
  atento: { nombre: "Atento", mensaje: "Ya arrancamos. Sigue así." },
  contento: { nombre: "Contento", mensaje: "Buen ritmo. Tu meta está cerca." },
  feliz: { nombre: "Feliz", mensaje: "¡Vas volando! Falta muy poco." },
  cumplida: { nombre: "¡Meta cumplida!", mensaje: "¡Lo lograste! Cemi está de fiesta." },
};

const AZUL = "#0B4A94";
const TINTA = "#17202B";
const AMARILLO = "#FFC20E";
const AMARILLO_BORDE = "#E5A800";
const CUERPO = "M42,70 Q42,60 56,58 L144,58 Q158,60 158,70 L167,186 Q168,203 150,205 L50,205 Q32,203 33,186 Z";

function Brazos({ estado }: { estado: EstadoCemi }) {
  // abajo (descansando, atento) · a media altura (contento) · arriba (feliz, cumplida)
  const pos =
    estado === "contento"
      ? { izq: "M36,122 Q14,128 12,108", der: "M164,122 Q186,128 188,108", mi: [12, 106], md: [188, 106] }
      : estado === "feliz" || estado === "cumplida"
        ? { izq: "M36,118 Q14,108 10,82", der: "M164,118 Q186,108 190,82", mi: [10, 80], md: [190, 80] }
        : { izq: "M36,124 Q18,140 20,160", der: "M164,124 Q182,140 180,160", mi: [20, 162], md: [180, 162] };
  return (
    <>
      <path d={pos.izq} fill="none" stroke={AZUL} strokeWidth="8" strokeLinecap="round" />
      <circle cx={pos.mi[0]} cy={pos.mi[1]} r="8" fill="#FFFFFF" stroke={AZUL} strokeWidth="3" />
      <path d={pos.der} fill="none" stroke={AZUL} strokeWidth="8" strokeLinecap="round" />
      <circle cx={pos.md[0]} cy={pos.md[1]} r="8" fill="#FFFFFF" stroke={AZUL} strokeWidth="3" />
    </>
  );
}

function Cara({ estado }: { estado: EstadoCemi }) {
  const mejillas = (
    <>
      <circle cx="62" cy="118" r="8" fill="#FF9AA2" fillOpacity="0.65" />
      <circle cx="138" cy="118" r="8" fill="#FF9AA2" fillOpacity="0.65" />
    </>
  );
  const linea = { fill: "none", stroke: TINTA, strokeLinecap: "round" as const };
  switch (estado) {
    case "descansando":
      return (
        <>
          <path d="M68,102 Q77,110 86,102" {...linea} strokeWidth="4" />
          <path d="M114,102 Q123,110 132,102" {...linea} strokeWidth="4" />
          <path d="M92,128 L108,128" {...linea} strokeWidth="4" />
        </>
      );
    case "atento":
    case "contento": {
      const r = estado === "atento" ? 7 : 8;
      return (
        <>
          {estado === "contento" && mejillas}
          <circle cx="77" cy="100" r={r} fill={TINTA} />
          <circle cx="123" cy="100" r={r} fill={TINTA} />
          <circle cx="79.5" cy="97" r="2.4" fill="#FFFFFF" />
          <circle cx="125.5" cy="97" r="2.4" fill="#FFFFFF" />
          {estado === "atento" ? (
            <path d="M88,124 Q100,131 112,124" {...linea} strokeWidth="4" />
          ) : (
            <path d="M82,120 Q100,142 118,120" {...linea} strokeWidth="4.5" />
          )}
        </>
      );
    }
    default:
      return (
        <>
          {mejillas}
          <path d="M68,104 Q77,92 86,104" {...linea} strokeWidth="4.5" />
          <path d="M114,104 Q123,92 132,104" {...linea} strokeWidth="4.5" />
          <path d="M78,118 Q100,154 122,118 Z" fill={TINTA} stroke={TINTA} strokeWidth="3" strokeLinejoin="round" />
          <path d="M90,134 Q100,128 110,134 Q100,146 90,134 Z" fill="#FF6B7A" />
        </>
      );
  }
}

export function Cemi({
  estado = "contento",
  tamano = 120,
  className,
  decorativo = false,
}: {
  estado?: EstadoCemi;
  /** Ancho en px (manual: 120 tarjeta principal, 64 mensajes, 32 avisos). */
  tamano?: number;
  className?: string;
  /** true si el texto de al lado ya dice el estado (se oculta a lectores de pantalla). */
  decorativo?: boolean;
}) {
  const cumplida = estado === "cumplida";
  const a11y = decorativo
    ? { "aria-hidden": true as const }
    : { role: "img" as const, "aria-label": `Cemi ${CEMI_ESTADOS[estado].nombre.toLowerCase()}` };
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 230"
      width={tamano}
      height={Math.round((tamano * 230) / 200)}
      className={className}
      {...a11y}
    >
      <ellipse cx="100" cy="222" rx={cumplida ? 46 : 58} ry="5" fill={TINTA} fillOpacity="0.12" />
      <g transform={cumplida ? "translate(0,-8)" : undefined}>
        <g transform={estado === "descansando" ? "rotate(-6 100 120)" : undefined}>
          <ellipse cx="72" cy="208" rx="17" ry="8" fill={TINTA} />
          <ellipse cx="128" cy="208" rx="17" ry="8" fill={TINTA} />
          <path d={CUERPO} fill="#FFFFFF" />
          <polygon points="34.5,148 165.5,148 167,178 33,178" fill={AZUL} />
          <text
            x="100"
            y="170"
            textAnchor="middle"
            fontFamily="'Barlow Condensed', 'Barlow', Arial, sans-serif"
            fontWeight="700"
            fontSize="21"
            letterSpacing="1.5"
            fill="#FFFFFF"
          >
            ULTRACEM
          </text>
          <path d={CUERPO} fill="none" stroke={AZUL} strokeWidth="4.5" strokeLinejoin="round" />
          <path d="M42,70 L56,58 L60,74 Z" fill="#E8F0FA" />
          <path d="M158,70 L144,58 L140,74 Z" fill="#E8F0FA" />
          <Brazos estado={estado} />
          <Cara estado={estado} />
          <path d="M50,64 Q50,16 100,16 Q150,16 150,64 Z" fill={AMARILLO} stroke={AMARILLO_BORDE} strokeWidth="3" strokeLinejoin="round" />
          <rect x="93" y="16" width="14" height="46" fill={AMARILLO_BORDE} />
          <rect x="38" y="58" width="124" height="13" rx="6.5" fill={AMARILLO} stroke={AMARILLO_BORDE} strokeWidth="3" />
        </g>
        {estado === "descansando" && (
          <>
            <text x="150" y="52" fontFamily="Barlow, Arial, sans-serif" fontWeight="700" fontSize="22" fill={AZUL}>
              z
            </text>
            <text x="164" y="34" fontFamily="Barlow, Arial, sans-serif" fontWeight="700" fontSize="16" fill={AZUL}>
              z
            </text>
          </>
        )}
        {cumplida && (
          <>
            <rect x="24" y="40" width="9" height="5" rx="1.5" fill={AMARILLO} />
            <rect x="176" y="34" width="9" height="5" rx="1.5" fill={AZUL} transform="rotate(30 180 36)" />
            <rect x="14" y="64" width="9" height="5" rx="1.5" fill={AZUL} transform="rotate(45 18 66)" />
            <rect x="186" y="62" width="9" height="5" rx="1.5" fill={AMARILLO} transform="rotate(20 190 64)" />
            <rect x="46" y="14" width="9" height="5" rx="1.5" fill={AMARILLO} transform="rotate(60 50 16)" />
            <rect x="154" y="12" width="9" height="5" rx="1.5" fill={AZUL} transform="rotate(10 158 14)" />
            <path d="M100,2 L103,9 L110,10 L104,15 L106,22 L100,18 L94,22 L96,15 L90,10 L97,9 Z" fill={AMARILLO} transform="translate(0,-2)" />
          </>
        )}
      </g>
    </svg>
  );
}
