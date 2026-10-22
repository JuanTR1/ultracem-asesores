"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export const ITEMS_SUPERVISOR = [
  { href: "/supervisor", etiqueta: "Panel del equipo", corta: "Equipo", icono: "equipo" },
  { href: "/supervisor/zonas", etiqueta: "Zonas", corta: "Zonas", icono: "mapa" },
  { href: "/supervisor/metas", etiqueta: "Metas", corta: "Metas", icono: "meta" },
  { href: "/supervisor/ranking", etiqueta: "Ranking", corta: "Ranking", icono: "trofeo" },
  { href: "/supervisor/premios", etiqueta: "Premios y canjes", corta: "Premios", icono: "regalo" },
] as const;

function Icono({ nombre }: { nombre: (typeof ITEMS_SUPERVISOR)[number]["icono"] }) {
  const p = { width: 24, height: 24, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (nombre === "equipo")
    return (
      <svg {...p}>
        <circle cx="9" cy="8" r="3.5" />
        <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
        <path d="M16 5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5" />
      </svg>
    );
  if (nombre === "mapa")
    return (
      <svg {...p}>
        <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
        <circle cx="12" cy="10" r="2.5" />
      </svg>
    );
  if (nombre === "regalo")
    return (
      <svg {...p}>
        <rect x="3" y="9" width="18" height="12" rx="1.5" />
        <path d="M2 9h20M12 9v12" />
        <path d="M12 9c-2.5-4-6.5-4-6.5-1.5S10 9 12 9c2 0 6.5 0 6.5-1.5S14.5 5 12 9z" />
      </svg>
    );
  if (nombre === "trofeo")
    return (
      <svg {...p}>
        <path d="M8 4h8v5a4 4 0 0 1-8 0z" />
        <path d="M8 6H4v1a3 3 0 0 0 4 3M16 6h4v1a3 3 0 0 1-4 3" />
        <path d="M12 13v4M9 21h6M10 17h4v4" />
      </svg>
    );
  return (
    <svg {...p}>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="0.5" />
    </svg>
  );
}

/** Navegación del supervisor: lateral en escritorio, pestañas en móvil (diseño «Panel del equipo»). */
export function NavSupervisor({ variante }: { variante: "lateral" | "pestanas" }) {
  const ruta = usePathname();
  const activo = (href: string) => (href === "/supervisor" ? ruta === href : ruta.startsWith(href));
  const barra = useRef<HTMLElement>(null);
  // Móvil: la pestaña activa siempre a la vista (D3 de QA_B11), aunque la barra se desplace.
  useEffect(() => {
    barra.current?.querySelector<HTMLElement>("[aria-current=page]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [ruta]);
  if (variante === "pestanas") {
    return (
      <nav ref={barra} aria-label="Secciones del supervisor" className="flex gap-1.5 overflow-x-auto px-4 pb-3">
        {ITEMS_SUPERVISOR.map((it) => (
          <Link
            key={it.href}
            href={it.href}
            aria-current={activo(it.href) ? "page" : undefined}
            className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3 text-[14px] font-semibold no-underline ${
              activo(it.href) ? "border-azul bg-azul text-white hover:text-white" : "border-borde bg-superficie text-tinta hover:text-tinta"
            }`}
          >
            {it.corta}
          </Link>
        ))}
      </nav>
    );
  }
  return (
    <nav aria-label="Secciones del supervisor" className="flex flex-col gap-1">
      {ITEMS_SUPERVISOR.map((it) => (
        <Link
          key={it.href}
          href={it.href}
          aria-current={activo(it.href) ? "page" : undefined}
          className={`flex min-h-11 items-center gap-3 rounded-control px-3 text-base no-underline ${
            activo(it.href) ? "bg-azul-100 font-bold text-azul" : "font-semibold text-tinta hover:bg-fondo hover:text-tinta"
          }`}
        >
          <Icono nombre={it.icono} />
          {it.etiqueta}
        </Link>
      ))}
    </nav>
  );
}
