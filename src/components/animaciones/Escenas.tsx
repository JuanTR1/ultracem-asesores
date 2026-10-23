/**
 * Escenas SVG de las animaciones de obra (D-39). Sin estado: sirven en servidor y cliente.
 * Usan el Cemi real (src/components/Cemi.tsx) anidado con x/y; no se copian sus trazos.
 */
import type { CSSProperties } from "react";
import { Cemi } from "@/components/Cemi";

const AZ = "#0B4A94";
const AM = "#FFC20E";
const AMB = "#E5A800";
const TI = "#14213D";
const GRIS = "#6B7178";
const suelo = (y: number, alto = 20) => <rect x="0" y={y} width="300" height={alto} fill="var(--concreto-claro)" />;
const retraso = (s: number): CSSProperties => ({ animationDelay: `${s}s` });

/** Ícono de casco (navegación, podio, camino de niveles). */
export function CascoIcono({ ancho = 30, className }: { ancho?: number; className?: string }) {
  return (
    <svg width={ancho} height={(ancho * 70) / 120} viewBox="0 0 120 70" aria-hidden="true" className={className}>
      <path d="M10,56 Q10,4 60,4 Q110,4 110,56 Z" fill={AM} stroke={AMB} strokeWidth="6" strokeLinejoin="round" />
      <rect x="53" y="5" width="14" height="50" fill={AMB} />
      <rect x="2" y="52" width="116" height="14" rx="7" fill={AM} stroke={AMB} strokeWidth="5" />
    </svg>
  );
}

function Chispa({ x, y, d, s = 1 }: { x: number; y: number; d: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path className="an-chispa an-tb" style={retraso(d)} d="M0,-9 L2.2,-2.2 L9,0 L2.2,2.2 L0,9 L-2.2,2.2 L-9,0 L-2.2,-2.2Z" fill={AM} stroke="#fff" strokeWidth="1.5" />
    </g>
  );
}
function Bulto({ x, y, d }: { x: number; y: number; d: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="an-bulto" style={retraso(d)}>
        <rect width="60" height="28" rx="8" fill="#fff" stroke={AZ} strokeWidth="2.5" />
        <rect x="1.5" y="10" width="57" height="9" fill={AZ} />
      </g>
    </g>
  );
}
const rayos = (n: number, cx: number, cy: number, r: number, ancho: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n;
    const p = (t: number) => `${(cx + Math.cos(t) * r).toFixed(1)},${(cy + Math.sin(t) * r).toFixed(1)}`;
    return <path key={i} d={`M${cx},${cy} L${p(a - ancho)} L${p(a + ancho)}Z`} />;
  });

export const MENSAJE_NIVEL: Record<number, { idea: string; mensaje: string }> = {
  1: { idea: "el casco nuevo brilla", mensaje: "Ya tienes tu casco. ¡Arranca la obra!" },
  2: { idea: "Cemi sobre una pila de bultos", mensaje: "Tu primera pila de bultos. ¡Vas subiendo!" },
  3: { idea: "la grúa sube a Cemi", mensaje: "La grúa te sube un piso más." },
  4: { idea: "se levanta un edificio detrás de Cemi", mensaje: "Tu obra ya tiene cinco pisos." },
  5: { idea: "fuegos de polvo de cemento", mensaje: "Lo más alto de la obra. ¡Nivel élite!" },
};

/** Escena de subida de nivel: una obra distinta por cada uno de los 5 niveles (D-32). */
export function EscenaNivel({ orden }: { orden: number }) {
  const n = Math.min(5, Math.max(1, orden));
  let s: React.ReactNode;
  if (n === 1)
    s = (
      <>
        <g className="an-l1-rayos an-tb" fill={AM} opacity=".35">
          {rayos(12, 150, 108, 140, 0.12)}
        </g>
        {suelo(200)}
        <g className="an-l1-pop an-tb-b">
          <Cemi estado="contento" tamano={130} x={85} y={46} decorativo />
        </g>
        <clipPath id="an-l1-casco">
          <ellipse cx="150" cy="74" rx="32" ry="19" />
        </clipPath>
        <g clipPath="url(#an-l1-casco)">
          <path className="an-brillo" d="M60,52 L76,52 L66,96 L50,96Z" fill="#fff" opacity=".75" />
        </g>
        <Chispa x={105} y={52} d={1.0} />
        <Chispa x={200} y={44} d={1.15} s={0.8} />
        <Chispa x={214} y={96} d={1.3} s={0.6} />
      </>
    );
  else if (n === 2)
    s = (
      <>
        {suelo(200)}
        <Bulto x={88} y={172} d={0} />
        <Bulto x={152} y={172} d={0.15} />
        <Bulto x={120} y={144} d={0.3} />
        <g className="an-l2-cemi">
          <Cemi estado="feliz" tamano={84} x={108} y={52} decorativo marca={false} />
        </g>
        <ellipse className="an-l2-polvo an-tb" cx="122" cy="145" rx="10" ry="6" fill="#fff" />
        <ellipse className="an-l2-polvo an-tb" cx="178" cy="145" rx="10" ry="6" fill="#fff" />
        <g transform="translate(240 70)">
          <g className="an-chispa an-tb" style={retraso(1.3)}>
            <circle r="18" fill={AM} stroke="#fff" strokeWidth="3" />
            <text y="6" textAnchor="middle" fontWeight="800" fontSize="17" fill={TI}>
              +1
            </text>
          </g>
        </g>
      </>
    );
  else if (n === 3) {
    let zz = "";
    for (let y = 200; y > 34; y -= 16) zz += `M40,${y} L56,${y - 16} `;
    s = (
      <>
        {suelo(200)}
        <g stroke={AM} strokeWidth="3" fill="none">
          <rect x="40" y="34" width="16" height="166" />
          <path d={zz} />
          <rect x="20" y="22" width="250" height="10" />
          <path d="M48,4 L270,22 M48,4 L20,22 M48,4 L48,22" />
        </g>
        <rect x="18" y="32" width="20" height="16" fill={GRIS} />
        <rect x="196" y="32" width="16" height="6" rx="1" fill="#2B3440" />
        {/* El cable se acorta mientras la canasta sube 130 px: escala inicial (12 + 130) / 12. */}
        <rect className="an-l3-cable" style={{ ["--desde-cable" as string]: "11.8" }} x="203" y="38" width="2" height="12" fill="#2B3440" />
        <g className="an-l3-sube">
          <rect x="164" y="50" width="80" height="5" rx="2" fill="#2B3440" />
          <path d="M168,55 V128 M240,55 V128" stroke="#2B3440" strokeWidth="2" />
          <rect x="162" y="128" width="84" height="8" rx="2" fill={GRIS} />
          <Cemi estado="feliz" tamano={70} x={169} y={53} decorativo marca={false} />
        </g>
      </>
    );
  } else if (n === 4)
    s = (
      <>
        {suelo(200)}
        {Array.from({ length: 5 }, (_, i) => {
          const y = 170 - i * 30;
          return (
            <g key={i} className="an-piso an-tb-b" style={retraso(i * 0.22)}>
              <rect x="164" y={y} width="112" height="30" fill="var(--concreto-claro)" stroke={GRIS} strokeWidth="1.5" />
              {[0, 1, 2, 3].map((k) => (
                <rect key={k} x={176 + k * 24} y={y + 8} width="14" height="14" rx="2" fill={AM} />
              ))}
            </g>
          );
        })}
        <path d="M220,50 V14" stroke="#4B5563" strokeWidth="3" />
        <path className="an-l4-bandera" d="M221,15 L252,23 L221,31 Z" fill={AZ} />
        <g className="an-l4-cemi">
          <Cemi estado="feliz" tamano={128} x={18} y={54} decorativo />
        </g>
      </>
    );
  else {
    const COLS = ["#FFFFFF", "#D5D9DE", AM, "#9AA1A9"];
    const focos: [number, number, number][] = [
      [62, 52, 0.35],
      [240, 46, 0.7],
      [150, 26, 1.05],
      [210, 110, 1.3],
    ];
    s = (
      <>
        <rect width="300" height="220" fill={AZ} />
        <g className="an-l5-rayos an-tb" fill={AM} opacity=".22">
          {rayos(16, 150, 110, 170, 0.09)}
        </g>
        <g fill="#082F5C">
          <rect className="an-l5-torre an-tb-b" x="14" y="96" width="50" height="104" />
          <rect className="an-l5-torre an-tb-b" style={retraso(0.1)} x="236" y="70" width="52" height="130" />
          <rect className="an-l5-torre an-tb-b" style={retraso(0.2)} x="196" y="120" width="40" height="80" />
        </g>
        <rect x="0" y="200" width="300" height="20" fill="#073266" />
        {focos.flatMap(([cx, cy, d], f) =>
          Array.from({ length: 12 }, (_, k) => {
            const a = (k / 12) * Math.PI * 2 + f * 0.3;
            const r = 28 + ((k * 7 + f * 5) % 18);
            return (
              <circle
                key={`${f}-${k}`}
                className="an-particula"
                cx={cx}
                cy={cy}
                r={2 + ((k + f) % 3)}
                fill={COLS[k % 4]}
                style={{ ["--dx" as string]: `${(Math.cos(a) * r).toFixed(1)}px`, ["--dy" as string]: `${(Math.sin(a) * r + 6).toFixed(1)}px`, animationDelay: `${d}s` }}
              />
            );
          }),
        )}
        <g className="an-l5-cemi">
          <Cemi estado="cumplida" tamano={120} x={90} y={44} decorativo />
        </g>
        <g className="an-l5-cinta">
          <path d="M78,184 L222,184 L214,196 L222,208 L78,208 L86,196 Z" fill={AM} stroke="#fff" strokeWidth="2" />
          <text x="150" y="202" textAnchor="middle" fontWeight="800" fontSize="16" fill={TI} letterSpacing="1.5">
            NIVEL ÉLITE
          </text>
        </g>
      </>
    );
  }
  return (
    <svg viewBox="0 0 300 220" role="img" aria-label={`Cemi celebra: ${MENSAJE_NIVEL[n].idea}`}>
      {s}
    </svg>
  );
}

export const VARIANTE_MISION = [
  { nombre: "Ladrillo a ladrillo", titulo: "¡Misión cumplida!", mensaje: "Un ladrillo más en tu obra del día." },
  { nombre: "La llana que alisa", titulo: "Trabajo bien terminado", mensaje: "Quedó parejito. Así se hace." },
  { nombre: "Nivel de burbuja", titulo: "¡Todo en su sitio!", mensaje: "Misión hecha y bien nivelada." },
  { nombre: "Sello de calidad", titulo: "Sello de calidad", mensaje: "Misión hecha con calidad de obra." },
] as const;

/** Escena de misión completada (4 variantes). */
export function EscenaMision({ variante }: { variante: number }) {
  const v = Math.min(3, Math.max(0, variante));
  let s: React.ReactNode;
  if (v === 0) {
    const B = [
      [40, 78],
      [86, 78],
      [132, 78],
      [63, 58],
      [109, 58],
      [86, 38],
    ];
    s = (
      <>
        <rect x="24" y="96" width="170" height="6" rx="3" fill="var(--concreto-claro)" />
        {B.map(([x, y], i) => (
          <g key={i} className="an-ladrillo" style={retraso(i * 0.11)}>
            <rect x={x} y={y} width="44" height="18" rx="2" fill="#C2603A" stroke="#9E4A2B" strokeWidth="1.5" />
          </g>
        ))}
        <g className="an-check an-tb">
          <circle cx="208" cy="50" r="20" fill={AZ} />
          <path className="an-draw" d="M198,50 L205,57 L218,43" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </>
    );
  } else if (v === 1) {
    let bumps = "M20,48";
    for (let x = 20; x < 220; x += 16) bumps += ` Q${x + 8},${40 + (x % 3) * 2} ${x + 16},48`;
    s = (
      <>
        <path d={`${bumps} L220,90 L20,90 Z`} fill="#7E858D" />
        <rect className="an-alisa" x="20" y="44" width="200" height="46" rx="3" fill="#C3C8CE" />
        <path className="an-draw" d="M106,67 L115,76 L134,56" fill="none" stroke={AZ} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <g className="an-llana">
          <rect x="2" y="36" width="40" height="8" rx="2" fill="#9AA1A9" stroke="#4B5563" strokeWidth="1.5" />
          <path d="M22,36 V24" stroke="#4B5563" strokeWidth="3" />
          <rect x="10" y="14" width="24" height="11" rx="5.5" fill="#C2603A" />
        </g>
      </>
    );
  } else if (v === 2)
    s = (
      <>
        <g className="an-nivel an-tb">
          <rect x="30" y="50" width="180" height="30" rx="6" fill={AM} stroke={AMB} strokeWidth="2" />
          <rect x="92" y="55" width="56" height="20" rx="10" fill="#DDF3E2" stroke="#2E9E4F" strokeWidth="1.5" />
          <path d="M111,55 V75 M129,55 V75" stroke="#1B6B34" strokeWidth="1.5" />
          <circle className="an-burbuja" cx="120" cy="65" r="7" fill="#fff" stroke="#2E9E4F" strokeWidth="1.5" />
        </g>
        <g className="an-check an-tb">
          <circle cx="120" cy="24" r="15" fill={AZ} />
          <path className="an-draw" d="M112,24 L118,30 L128,19" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </>
    );
  else
    s = (
      <>
        <path d="M80,34 Q78,24 90,24 L150,24 Q162,24 160,34 L168,98 Q168,106 158,106 L82,106 Q72,106 72,98 Z" fill="#fff" stroke={AZ} strokeWidth="2.5" />
        <polygon points="73,82 167,82 168,96 72,96" fill={AZ} />
        <g className="an-marca an-tb">
          <g transform="rotate(-8 120 54)">
            <rect x="86" y="40" width="68" height="28" rx="4" fill="none" stroke={AZ} strokeWidth="3" />
            <text x="120" y="60" textAnchor="middle" fontWeight="800" fontSize="18" fill={AZ} letterSpacing="1">
              HECHO ✓
            </text>
          </g>
        </g>
        <g className="an-sello">
          <rect x="112" y="-4" width="16" height="22" rx="6" fill="#C2603A" />
          <rect x="92" y="18" width="56" height="12" rx="3" fill={AZ} />
        </g>
      </>
    );
  return (
    <svg viewBox="0 0 240 112" role="img" aria-label={VARIANTE_MISION[v].nombre}>
      {s}
    </svg>
  );
}

/** Camión mixer de la barra de avance (las clases de movimiento las pone el cliente). */
export function CamionMixer({ cabina = AZ }: { cabina?: string }) {
  return (
    <svg viewBox="0 0 84 50" width="84" height="50" aria-hidden="true">
      <g className="an-vierte">
        <rect x="0" y="38" width="3" height="5" fill="#868D95" />
        <g fill="#868D95">
          <circle className="an-gota" cx="1.5" cy="44" r="1.8" />
          <circle className="an-gota" cx="1.5" cy="44" r="1.4" />
        </g>
      </g>
      <path d="M12,30 L2,39" stroke={GRIS} strokeWidth="4" strokeLinecap="round" />
      <g transform="rotate(-10 36 22)">
        <clipPath id="an-tambor">
          <ellipse cx="36" cy="22" rx="24" ry="13" />
        </clipPath>
        <ellipse cx="36" cy="22" rx="24" ry="13" fill={AM} stroke={AMB} strokeWidth="2" />
        <g clipPath="url(#an-tambor)">
          <g className="an-franjas" stroke={AZ} strokeWidth="4" opacity=".85">
            {Array.from({ length: 11 }, (_, i) => (
              <path key={i} d={`M${(i - 4) * 12},2 l12,42`} />
            ))}
          </g>
        </g>
        <ellipse cx="13" cy="22" rx="3" ry="9" fill={AMB} />
      </g>
      <rect x="8" y="33" width="74" height="5" rx="2" fill="#2B3440" />
      <path d="M58,33 L58,13 Q58,9 62,9 L73,9 L82,21 L82,33 Z" fill={cabina} />
      <path d="M63,13 L72,13 L77,21 L63,21Z" fill="#CFE3F7" />
      {[20, 46, 72].map((x) => (
        <g key={x} className="an-rueda">
          <circle cx={x} cy="42" r="7" fill="#1F2630" />
          <circle cx={x} cy="42" r="2.6" fill="#D5D9DE" />
          <path d={`M${x},36 V39`} stroke="#D5D9DE" strokeWidth="1.6" />
        </g>
      ))}
    </svg>
  );
}

/** #11 Vacío: Cemi entra empujando una carretilla vacía. */
export function EscenaVacio() {
  return (
    <svg viewBox="0 0 220 160" width="200" height="146" aria-hidden="true">
      <rect x="0" y="152" width="220" height="8" rx="4" fill="var(--concreto-claro)" />
      <g className="an-carretilla">
        <Cemi estado="contento" tamano={92} x={18} y={40} decorativo marca={false} />
        <g transform="translate(108 112)">
          <path d="M0,0 L66,0 L56,26 L10,26 Z" fill={AZ} stroke="#073266" strokeWidth="2" />
          <path d="M-26,-2 L4,8" stroke={GRIS} strokeWidth="4" strokeLinecap="round" />
          <path d="M30,26 L44,34 M30,26 L22,40" stroke={GRIS} strokeWidth="3" />
          <g className="an-rueda">
            <circle cx="48" cy="40" r="10" fill="#1F2630" />
            <circle cx="48" cy="40" r="3.5" fill="#D5D9DE" />
            <path d="M48,31 V35" stroke="#D5D9DE" strokeWidth="2" />
          </g>
        </g>
      </g>
    </svg>
  );
}

/** #11 Error: cae un cono de obra junto a Cemi (nunca triste). */
export function EscenaError() {
  return (
    <svg viewBox="0 0 220 160" width="200" height="146" aria-hidden="true">
      <rect x="0" y="152" width="220" height="8" rx="4" fill="var(--concreto-claro)" />
      <Cemi estado="atento" tamano={90} x={40} y={48} decorativo marca={false} />
      <g transform="translate(150 96)">
        <g className="an-cono">
          <path d="M20,0 L32,52 L8,52 Z" fill="#F28B1E" />
          <path d="M14,22 L26,22 L28,32 L12,32 Z" fill="#fff" />
          <rect x="0" y="52" width="40" height="7" rx="2" fill="#F28B1E" />
        </g>
      </g>
    </svg>
  );
}

/** #3 Cinta de inauguración: se corta la cinta y aparece Cemi de fiesta. */
export function EscenaCinta() {
  return (
    <svg viewBox="0 0 300 170" className="block h-auto w-full" role="img" aria-label="Cemi corta la cinta: meta cumplida">
      <g className="an-c3-sube">
        <Cemi estado="cumplida" tamano={100} x={100} y={20} decorativo />
      </g>
      {suelo(150)}
      <rect x="26" y="56" width="10" height="94" rx="2" fill={GRIS} />
      <rect x="264" y="56" width="10" height="94" rx="2" fill={GRIS} />
      <g className="an-cinta-i">
        <path d="M34,62 L150,72 L150,86 L34,76Z" fill={AM} stroke={AMB} strokeWidth="1.5" />
        <text x="92" y="78" transform="rotate(5 92 78)" textAnchor="middle" fontWeight="800" fontSize="11" fill={TI}>
          META
        </text>
      </g>
      <g className="an-cinta-d">
        <path d="M266,62 L150,72 L150,86 L266,76Z" fill={AM} stroke={AMB} strokeWidth="1.5" />
        <text x="208" y="78" transform="rotate(-5 208 78)" textAnchor="middle" fontWeight="800" fontSize="11" fill={TI}>
          CUMPLIDA
        </text>
      </g>
      <g className="an-tijeras">
        <path d="M150,50 L146,80" stroke="#4B5563" strokeWidth="4" strokeLinecap="round" />
        <circle cx="155" cy="40" r="7" fill="none" stroke="#C2603A" strokeWidth="3" />
        <path d="M150,50 L154,80" stroke={GRIS} strokeWidth="4" strokeLinecap="round" />
        <circle cx="145" cy="40" r="7" fill="none" stroke="#C2603A" strokeWidth="3" />
      </g>
    </svg>
  );
}

function MuroMini({ guardando }: { guardando: boolean }) {
  return (
    <svg className={guardando ? "an-muro-guardado" : undefined} width="40" height="22" viewBox="0 0 40 22" aria-hidden="true">
      {[1, 11, 21].map((x) => (
        <rect key={x} x={x} y="12" width="9" height="8" rx="1" fill="#C2603A" />
      ))}
      <rect x="31" y="12" width="8" height="8" rx="1" fill="#C2603A" />
      {[6, 16, 26].map((x) => (
        <rect key={x} x={x} y="3" width="9" height="8" rx="1" fill="#C2603A" />
      ))}
    </svg>
  );
}

/**
 * #12 Racha como el muro de la semana (D-49): 5 casillas de lunes a viernes; cada día con actividad
 * pone su ladrillo y el de hoy cae. El sábado con actividad suma un ladrillo dorado de bonus encima.
 * Las semanas completas seguidas van arriba en miniatura (máx. 3) con «×N». `muro` viene de
 * muroSemana() y `dias` es el número de la racha (D-09).
 */
export function MuroRacha({ muro, dias, hoy }: { muro: { dias: { letra: string; fecha: string; ladrillo: boolean; futuro: boolean }[]; bonus: boolean; muros: number; nuevo: boolean; texto: string }; dias: number; hoy: string }) {
  const ultimo = [...muro.dias].reverse().find((d) => d.ladrillo);
  const x = (i: number) => 18 + i * 42;
  return (
    <div className="flex flex-col items-center gap-1.5 text-center">
      {muro.muros > 0 && (
        <div className="flex items-center gap-1 rounded-full bg-amarillo-100 px-2.5 py-1 font-titulo text-[17px] font-bold text-azul" aria-label={`${muro.muros} ${muro.muros === 1 ? "semana completa" : "semanas completas"} seguidas`}>
          {Array.from({ length: Math.min(muro.muros, 3) }, (_, k) => (
            <MuroMini key={k} guardando={muro.nuevo && k === Math.min(muro.muros, 3) - 1} />
          ))}
          <b aria-hidden="true">×{muro.muros}</b>
        </div>
      )}
      <svg viewBox="0 0 240 122" width="240" height="122" className="h-auto max-w-full" role="img" aria-label={`Esta semana: ${muro.dias.map((d) => `${d.letra} ${d.ladrillo ? "con ladrillo" : "sin ladrillo"}`).join(", ")}${muro.bonus ? ", y bonus de sábado" : ""}`}>
        <rect x="12" y="94" width="216" height="6" rx="3" fill="var(--concreto-claro)" />
        {muro.dias.map((d, i) =>
          d.ladrillo ? (
            <g key={d.fecha} className={d.fecha === hoy ? "an-ladrillo-nuevo" : undefined}>
              <rect x={x(i)} y="68" width="38" height="24" rx="2" fill="#C2603A" stroke="#9E4A2B" strokeWidth="1.5" />
            </g>
          ) : (
            <rect key={d.fecha} x={x(i) + 1} y="69" width="36" height="22" rx="2" fill="none" stroke="#9AA1A9" strokeWidth="1.5" strokeDasharray="4 3" opacity={d.futuro ? 0.6 : 1} />
          ),
        )}
        {muro.bonus && (
          <g className="an-ladrillo-nuevo">
            <rect x="99" y="42" width="42" height="24" rx="2" fill="#FFC20E" stroke="#B8860B" strokeWidth="1.5" />
            <path d="M120,48 l2.2,4.6 5,0.6 -3.7,3.4 1,5 -4.5,-2.5 -4.5,2.5 1,-5 -3.7,-3.4 5,-0.6z" fill="#FFF6D6" />
          </g>
        )}
        {/* La llama va sobre el último ladrillo (el dorado si hay bonus de sábado). */}
        {(ultimo || muro.bonus) && (
          <g transform={muro.bonus ? "translate(120 40)" : `translate(${x(muro.dias.indexOf(ultimo!)) + 19} 66)`}>
            <path className="an-llama" d="M0,0 C-11,-3 -11,-15 -4,-23 C-4,-16 0,-15 1.5,-19 C3,-24 0,-28 3,-34 C10,-26 12,-14 10,-6 C8,-1 4,0 0,0Z" fill="#F29D0B" stroke="#FFC20E" strokeWidth="1.5" />
          </g>
        )}
        {muro.dias.map((d, i) => (
          <text key={`l-${d.fecha}`} x={x(i) + 19} y="116" textAnchor="middle" fontSize="12" fontWeight={d.fecha === hoy ? 800 : 600} fill={d.fecha === hoy ? "var(--tinta)" : "var(--texto-2)"}>
            {d.letra}
          </text>
        ))}
      </svg>
      <p className="font-titulo text-[24px] font-bold text-azul">
        Racha: {dias} {dias === 1 ? "día" : "días"}
      </p>
      <p className="font-semibold text-texto-2">{muro.texto}</p>
    </div>
  );
}
