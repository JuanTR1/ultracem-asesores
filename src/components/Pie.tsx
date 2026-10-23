import { Cemi } from "@/components/Cemi";
import { PRODUCTO } from "@/lib/config";

/**
 * Pie de página con una banda de obra (D-53): fondo de cielo con parallax (background-attachment
 * fixed en escritorio) y Cemi trabajando con la llana mientras cambia de accesorio: gafas, corbatín
 * y trofeo, en ciclo. Todo decorativo; el texto legal sigue debajo.
 */
export function Pie() {
  return (
    <footer className="mx-auto w-full max-w-5xl px-4 pb-8 pt-4 text-[13px] text-texto-2">
      <div className="pie-banda" aria-hidden="true">
        <div className="pie-suelo" />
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
