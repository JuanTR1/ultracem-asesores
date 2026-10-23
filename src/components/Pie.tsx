import { CamionMixer } from "@/components/animaciones/Escenas";
import { Cemi } from "@/components/Cemi";
import { PRODUCTO } from "@/lib/config";

/**
 * Pie de página con una banda de obra (D-53): fondo de cielo con parallax (background-attachment
 * fixed en escritorio), grúa que sube y baja un bulto, pila de bultos, cono, camión mixer que cruza
 * la obra y Cemi trabajando con la llana mientras cambia de accesorio: gafas, corbatín y trofeo.
 * Todo decorativo; el texto legal sigue debajo.
 */
export function Pie() {
  return (
    <footer className="mx-auto w-full max-w-5xl px-4 pb-8 pt-4 text-[13px] text-texto-2">
      <div className="pie-banda" aria-hidden="true">
        {/* Grúa al fondo, a la derecha: el gancho baja y sube con un bulto */}
        <svg className="pie-grua" viewBox="0 0 160 150" width="160" height="150">
          <g stroke="#E5A800" strokeWidth="2" fill="none">
            <path d="M128 150V22M136 150V22M128 30l8 8M136 30l-8 8M128 46l8 8M136 46l-8 8M128 62l8 8M136 62l-8 8M128 78l8 8M136 78l-8 8M128 94l8 8M136 94l-8 8M128 110l8 8M136 110l-8 8M128 126l8 8M136 126l-8 8" />
            <path d="M2 22h154M2 30h154M10 22l8 8M26 22l8 8M42 22l8 8M58 22l8 8M74 22l8 8M90 22l8 8M106 22l8 8M122 22l8 8M140 22l8 8" />
          </g>
          <rect x="138" y="24" width="20" height="12" rx="2" fill="#0B4A94" />
          <rect x="124" y="14" width="18" height="10" rx="2" fill="#FFC20E" stroke="#E5A800" strokeWidth="2" />
          <g className="pie-gancho">
            <path d="M40 30V78" stroke="#17202B" strokeWidth="1.8" />
            <path d="M40 78v6q0 6-5 6" fill="none" stroke="#17202B" strokeWidth="2.5" strokeLinecap="round" />
            <g transform="translate(26 92)">
              <rect width="28" height="22" rx="4" fill="#E9EDF2" stroke="#8B95A5" strokeWidth="1.5" />
              <rect y="8" width="28" height="7" fill="#0B4A94" />
              <path d="M4 19h20" stroke="#8B95A5" strokeWidth="1.2" />
            </g>
          </g>
        </svg>

        {/* Pila de bultos a la izquierda */}
        <svg className="pie-bultos" viewBox="0 0 90 60" width="90" height="60">
          {[
            [2, 36],
            [32, 36],
            [62, 36],
            [17, 15],
            [47, 15],
          ].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <rect width="28" height="22" rx="4" fill="#E9EDF2" stroke="#8B95A5" strokeWidth="1.5" />
              <rect y="8" width="28" height="7" fill="#0B4A94" />
              <path d="M4 19h20" stroke="#8B95A5" strokeWidth="1.2" />
            </g>
          ))}
        </svg>

        {/* Cono junto a Cemi */}
        <svg className="pie-cono" viewBox="0 0 30 30" width="30" height="30">
          <path d="M9 28l5-24h2l5 24z" fill="#F29D0B" />
          <path d="M11.5 16h7M10.5 21h9" stroke="#fff" strokeWidth="2.5" />
          <rect x="4" y="26" width="22" height="4" rx="1.5" fill="#17202B" />
        </svg>

        <div className="pie-suelo" />

        {/* Camión mixer que cruza la obra por detrás de Cemi */}
        <div className="pie-camion an-camion moviendo">
          <CamionMixer />
        </div>

        <div className="pie-cemi">
          <Cemi estado="contento" tamano={84} decorativo />
          <svg className="pie-traje" viewBox="0 0 200 230" width="84" height="97">
            {/* Gafas de sol */}
            <g className="pie-gafas">
              <rect x="58" y="92" width="34" height="22" rx="8" fill="#17202B" />
              <rect x="108" y="92" width="34" height="22" rx="8" fill="#17202B" />
              <path d="M92 101h16M58 101h-8M142 101h8" stroke="#17202B" strokeWidth="4" strokeLinecap="round" />
              <path d="M66 98h12M116 98h12" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
            </g>
            {/* Corbatín */}
            <g className="pie-corbatin">
              <path d="M100 150l-24-12v24zM100 150l24-12v24z" fill="#FFC20E" stroke="#E5A800" strokeWidth="2" strokeLinejoin="round" />
              <circle cx="100" cy="150" r="5" fill="#0B4A94" />
            </g>
            {/* Trofeo en la mano */}
            <g className="pie-trofeo">
              <path d="M150 128h26v12a13 13 0 0 1-26 0z" fill="#FFC20E" stroke="#E5A800" strokeWidth="2" />
              <path d="M150 132h-7a7 7 0 0 0 7 11M176 132h7a7 7 0 0 1-7 11" fill="none" stroke="#E5A800" strokeWidth="2" />
              <rect x="158" y="152" width="10" height="8" fill="#E5A800" />
              <rect x="152" y="160" width="22" height="5" rx="1.5" fill="#0B4A94" />
            </g>
          </svg>
          {/* Llana: sube y baja como si alisara el concreto */}
          <svg className="pie-llana" viewBox="0 0 40 24" width="40" height="24">
            <rect x="2" y="12" width="30" height="7" rx="2" fill="#C9CFD8" stroke="#8B95A5" strokeWidth="1.5" />
            <rect x="15" y="4" width="6" height="9" rx="2" fill="#0B4A94" />
            <rect x="12" y="2" width="12" height="5" rx="2" fill="#FFC20E" />
          </svg>
        </div>
      </div>
      <p className="mt-3">
        {PRODUCTO.nombre} · <span className="tabular-nums">v{PRODUCTO.version}</span> · Copiloto comercial para el canal
        distribución. Nombre y mascota son propuestas sujetas a aprobación de Ultracem.
      </p>
    </footer>
  );
}
